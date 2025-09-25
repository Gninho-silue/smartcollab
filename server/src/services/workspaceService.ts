import { pgPool, redisClient } from '../config/database';
import { buildPaginatedResponse, PaginatedResponse, PaginationParams } from '../utils/pagination';
import {
  CreateWorkspaceData,
  UpdateWorkspaceData,
  Workspace,
  WorkspaceFilter,
  WorkspaceMember,
} from '../types/workspace';

class WorkspaceService {
  // Create a new workspace
  async createWorkspace(data: CreateWorkspaceData): Promise<Workspace> {
    const client = await pgPool.connect();

    try {
      // Start transaction
      await client.query('BEGIN');

      // Create workspace
      const workspaceResult = await client.query(
        `INSERT INTO workspaces (name, description, owner_id, settings)
                 VALUES ($1, $2, $3, $4) RETURNING *`,
        [
          data.name,
          data.description || '',
          data.owner_id,
          JSON.stringify({
            aiInsightsEnabled: true,
            notificationsEnabled: true,
            focusModeEnabled: true,
            collaborationEnabled: true,
            maxMembers: 50,
            privacy: 'invite_only',
            ...data.settings,
          }),
        ]
      );

      const workspace = workspaceResult.rows[0];

      // Add owner as member with all permissions
      await client.query(
        `INSERT INTO workspace_members (workspace_id, user_id, role, permissions)
                 VALUES ($1, $2, $3, $4)`,
        [
          workspace.id,
          data.owner_id,
          'owner',
          JSON.stringify({
            canEdit: true,
            canInvite: true,
            canDelete: true,
            canManageSettings: true,
          }),
        ]
      );

      // Commit transaction
      await client.query('COMMIT');

      // Cache workspace
      await this.cacheWorkspace(workspace);

      return workspace;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Get workspace by ID
  async getWorkspaceById(workspaceId: string): Promise<Workspace | null> {
    // Try cache first
    const cached = await redisClient.get(`workspace:${workspaceId}`);
    if (cached) {
      return JSON.parse(cached as string);
    }

    const client = await pgPool.connect();

    try {
      const result = await client.query('SELECT * FROM workspaces WHERE id = $1', [workspaceId]);

      if (result.rows.length === 0) {
        return null;
      }

      const workspace = result.rows[0];
      await this.cacheWorkspace(workspace);

      return workspace;
    } finally {
      client.release();
    }
  }

  // Get user workspaces
  async getUserWorkspaces(userId: string): Promise<Workspace[]> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        `SELECT w.*,
                        wm.role,
                        wm.permissions,
                        COALESCE(member_counts.count, 0) as members_count
                 FROM workspaces w
                          JOIN workspace_members wm ON w.id = wm.workspace_id
                          LEFT JOIN (SELECT workspace_id, COUNT(*) as count
                                     FROM workspace_members
                                     GROUP BY workspace_id) member_counts ON w.id = member_counts.workspace_id
                 WHERE wm.user_id = $1
                 ORDER BY w.updated_at DESC`,
        [userId]
      );

      return result.rows.map(row => ({
        ...row,
        members_count: parseInt(row.members_count) || 0,
      }));
    } finally {
      client.release();
    }
  }

  // Get user workspaces with pagination
  async getUserWorkspacesPaginated(
    userId: string,
    paginationParams: PaginationParams,
    filter?: WorkspaceFilter
  ): Promise<PaginatedResponse<Workspace>> {
    const client = await pgPool.connect();

    try {
      // Query to count total
      let countQuery = `
                SELECT COUNT(*) as total
                FROM workspaces w
                         JOIN workspace_members wm ON w.id = wm.workspace_id
                WHERE wm.user_id = $1
            `;

      // Main query for data
      let query = `
                SELECT w.*,
                       wm.role,
                       wm.permissions,
                       COALESCE(member_counts.count, 0) as members_count
                FROM workspaces w
                         JOIN workspace_members wm ON w.id = wm.workspace_id
                         LEFT JOIN (SELECT workspace_id, COUNT(*) as count
                                    FROM workspace_members
                                    GROUP BY workspace_id) member_counts ON w.id = member_counts.workspace_id
                WHERE wm.user_id = $1
            `;

      const values: any[] = [userId];
      const countValues: any[] = [userId];
      let paramCount = 2;

      // Apply filters
      const filterConditions = this.buildWorkspaceFilterConditions(filter, paramCount);
      if (filterConditions.conditions) {
        query += filterConditions.conditions;
        countQuery += filterConditions.conditions;
        values.push(...filterConditions.values);
        countValues.push(...filterConditions.values);
        paramCount += filterConditions.values.length;
      }

      // Add sorting and pagination to main query
      query += ` ORDER BY w.updated_at DESC
        LIMIT $${paramCount} OFFSET $${paramCount + 1}`;

      values.push(paginationParams.limit, paginationParams.offset);

      // Execute both queries in parallel
      const [countResult, dataResult] = await Promise.all([
        client.query(countQuery, countValues),
        client.query(query, values),
      ]);

      const total = parseInt(countResult.rows[0].total);

      const workspaces = dataResult.rows.map(row => ({
        ...row,
        members_count: parseInt(row.members_count) || 0,
      }));

      return buildPaginatedResponse(workspaces, total, paginationParams);
    } finally {
      client.release();
    }
  }

  // Update workspace
  async updateWorkspace(
    workspaceId: string,
    userId: string,
    updates: UpdateWorkspaceData
  ): Promise<Workspace> {
    // Check permissions
    const member = await this.getWorkspaceMember(workspaceId, userId);
    if (!member || !member.permissions.canManageSettings) {
      throw new Error('Insufficient permissions to update workspace');
    }

    const client = await pgPool.connect();

    try {
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      for (const [field, value] of Object.entries(updates)) {
        if (value !== undefined) {
          updateFields.push(`${field} = $${paramCount}`);
          values.push(value);
          paramCount++;
        }
      }

      if (updateFields.length === 0) {
        throw new Error('No fields to update');
      }

      updateFields.push(`updated_at = NOW()`);
      values.push(workspaceId);

      const result = await client.query(
        `UPDATE workspaces
                 SET ${updateFields.join(', ')}
                 WHERE id = $${paramCount} RETURNING *`,
        values
      );

      const workspace = result.rows[0];
      await this.cacheWorkspace(workspace);

      return workspace;
    } finally {
      client.release();
    }
  }

  // Delete workspace
  async deleteWorkspace(workspaceId: string, userId: string): Promise<void> {
    // Check that user is owner
    const member = await this.getWorkspaceMember(workspaceId, userId);
    if (!member || member.role !== 'owner') {
      throw new Error('Only workspace owner can delete workspace');
    }

    const client = await pgPool.connect();

    try {
      await client.query('BEGIN');

      // Delete all members
      await client.query('DELETE FROM workspace_members WHERE workspace_id = $1', [workspaceId]);

      // Delete workspace
      await client.query('DELETE FROM workspaces WHERE id = $1', [workspaceId]);

      await client.query('COMMIT');

      // Remove from cache
      await redisClient.del(`workspace:${workspaceId}`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Member management
  async addMember(
    workspaceId: string,
    userId: string,
    invitedBy: string,
    role: string = 'member'
  ): Promise<void> {
    // Check invitation permissions
    const inviter = await this.getWorkspaceMember(workspaceId, invitedBy);
    if (!inviter || !inviter.permissions.canInvite) {
      throw new Error('Insufficient permissions to invite members');
    }

    const client = await pgPool.connect();

    try {
      await client.query(
        `INSERT INTO workspace_members (workspace_id, user_id, role, permissions)
                 VALUES ($1, $2, $3, $4)`,
        [workspaceId, userId, role, JSON.stringify(this.getDefaultPermissions(role))]
      );
    } finally {
      client.release();
    }
  }

  async removeMember(workspaceId: string, userId: string, removedBy: string): Promise<void> {
    // Check permissions
    const remover = await this.getWorkspaceMember(workspaceId, removedBy);
    const member = await this.getWorkspaceMember(workspaceId, userId);

    if (!remover || !member) {
      throw new Error('Member not found');
    }

    // Only admins/owners can remove members
    if (!remover.permissions.canManageSettings && remover.role !== 'owner') {
      throw new Error('Insufficient permissions to remove members');
    }

    // An owner cannot remove themselves
    if (member.role === 'owner') {
      throw new Error('Cannot remove workspace owner');
    }

    const client = await pgPool.connect();

    try {
      await client.query('DELETE FROM workspace_members WHERE workspace_id = $1 AND user_id = $2', [
        workspaceId,
        userId,
      ]);
    } finally {
      client.release();
    }
  }

  async updateMemberRole(
    workspaceId: string,
    userId: string,
    newRole: string,
    updatedBy: string
  ): Promise<void> {
    // Check permissions
    const updater = await this.getWorkspaceMember(workspaceId, updatedBy);
    if (!updater || !updater.permissions.canManageSettings) {
      throw new Error('Insufficient permissions to update member roles');
    }

    const client = await pgPool.connect();

    try {
      await client.query(
        `UPDATE workspace_members
                 SET role        = $1,
                     permissions = $2
                 WHERE workspace_id = $3
                   AND user_id = $4`,
        [newRole, JSON.stringify(this.getDefaultPermissions(newRole)), workspaceId, userId]
      );
    } finally {
      client.release();
    }
  }

  // Get workspace member
  async getWorkspaceMember(workspaceId: string, userId: string): Promise<WorkspaceMember | null> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        'SELECT * FROM workspace_members WHERE workspace_id = $1 AND user_id = $2',
        [workspaceId, userId]
      );

      return result.rows[0] || null;
    } finally {
      client.release();
    }
  }

  // Get all workspace members
  async getWorkspaceMembers(workspaceId: string): Promise<WorkspaceMember[]> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        `SELECT wm.*, u.username, u.email, u.avatar_url, u.status
                 FROM workspace_members wm
                          JOIN users u ON wm.user_id = u.id
                 WHERE wm.workspace_id = $1
                 ORDER BY CASE wm.role
                              WHEN 'owner' THEN 1
                              WHEN 'admin' THEN 2
                              WHEN 'member' THEN 3
                              WHEN 'viewer' THEN 4
                              END,
                          wm.joined_at ASC`,
        [workspaceId]
      );

      return result.rows;
    } finally {
      client.release();
    }
  }

  // Utility method to build workspace filter conditions
  private buildWorkspaceFilterConditions(filter?: WorkspaceFilter, startParamCount: number = 2) {
    let conditions = '';
    const values: any[] = [];
    let paramCount = startParamCount;

    if (filter?.role) {
      conditions += ` AND wm.role = $${paramCount}`;
      values.push(filter.role);
      paramCount++;
    }

    if (filter?.privacy) {
      conditions += ` AND w.settings->>'privacy' = $${paramCount}`;
      values.push(filter.privacy);
      paramCount++;
    }

    if (filter?.search) {
      conditions += ` AND (w.name ILIKE $${paramCount} OR w.description ILIKE $${paramCount})`;
      values.push(`%${filter.search}%`);
      paramCount++;
    }

    if (filter?.created_from) {
      conditions += ` AND w.created_at >= $${paramCount}`;
      values.push(filter.created_from);
      paramCount++;
    }

    if (filter?.created_to) {
      conditions += ` AND w.created_at <= $${paramCount}`;
      values.push(filter.created_to);
      paramCount++;
    }

    if (filter?.updated_from) {
      conditions += ` AND w.updated_at >= $${paramCount}`;
      values.push(filter.updated_from);
      paramCount++;
    }

    if (filter?.updated_to) {
      conditions += ` AND w.updated_at <= $${paramCount}`;
      values.push(filter.updated_to);
      paramCount++;
    }

    return { conditions, values };
  }

  // Default permissions by role
  private getDefaultPermissions(role: string) {
    switch (role) {
      case 'owner':
        return {
          canEdit: true,
          canInvite: true,
          canDelete: true,
          canManageSettings: true,
        };
      case 'admin':
        return {
          canEdit: true,
          canInvite: true,
          canDelete: false,
          canManageSettings: true,
        };
      case 'member':
        return {
          canEdit: true,
          canInvite: false,
          canDelete: false,
          canManageSettings: false,
        };
      case 'viewer':
        return {
          canEdit: false,
          canInvite: false,
          canDelete: false,
          canManageSettings: false,
        };
      default:
        return {
          canEdit: false,
          canInvite: false,
          canDelete: false,
          canManageSettings: false,
        };
    }
  }

  // Cache management
  private async cacheWorkspace(workspace: Workspace): Promise<void> {
    try {
      await redisClient.setex(`workspace:${workspace.id}`, 3600, JSON.stringify(workspace));
    } catch (error) {
      console.warn('Failed to cache workspace:', error);
    }
  }
}

export default new WorkspaceService();
