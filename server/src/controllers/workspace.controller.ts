import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import workspaceService from '../services/workspaceService';
import { extractPaginationParams } from '../utils/pagination';
import loggerService from '../services/loggerService';

export class WorkspaceController {
  // Create a new workspace
  static async createWorkspace(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { name, description, settings } = req.body;

      if (!name) {
        res.status(400).json({
          success: false,
          error: 'Workspace name is required',
          timestamp: new Date(),
        });
        return;
      }

      const workspace = await workspaceService.createWorkspace({
        name,
        description,
        owner_id: req.user.id,
        settings,
      });

      res.status(201).json({
        success: true,
        data: { workspace },
        message: 'Workspace created successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'POST',
        url: '/api/workspace',
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to create workspace',
        timestamp: new Date(),
      });
    }
  }

  // Get workspace by ID
  static async getWorkspaceById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { workspaceId } = req.params;

      // Check if user is member of the workspace
      const member = await workspaceService.getWorkspaceMember(workspaceId, req.user.id);
      if (!member) {
        res.status(403).json({
          success: false,
          error: 'Access denied to workspace',
          timestamp: new Date(),
        });
        return;
      }

      const workspace = await workspaceService.getWorkspaceById(workspaceId);

      if (!workspace) {
        res.status(404).json({
          success: false,
          error: 'Workspace not found',
          timestamp: new Date(),
        });
        return;
      }

      res.json({
        success: true,
        data: { workspace },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/workspace/${req.params.workspaceId}`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get workspace',
        timestamp: new Date(),
      });
    }
  }

  // Get all user workspaces
  static async getUserWorkspaces(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const workspaces = await workspaceService.getUserWorkspaces(req.user.id);

      res.json({
        success: true,
        data: { workspaces },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: '/api/workspace/user',
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get user workspaces',
        timestamp: new Date(),
      });
    }
  }

  // Update workspace
  static async updateWorkspace(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { workspaceId } = req.params;
      const updates = req.body;

      const workspace = await workspaceService.updateWorkspace(workspaceId, req.user.id, updates);

      res.json({
        success: true,
        data: { workspace },
        message: 'Workspace updated successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PUT',
        url: `/api/workspace/${req.params.workspaceId}`,
        userId: req.user?.id,
      });

      if (error.message === 'Insufficient permissions to update workspace') {
        res.status(403).json({
          success: false,
          error: error.message,
          timestamp: new Date(),
        });
        return;
      }

      res.status(500).json({
        success: false,
        error: 'Failed to update workspace',
        timestamp: new Date(),
      });
    }
  }

  // Delete workspace
  static async deleteWorkspace(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { workspaceId } = req.params;

      await workspaceService.deleteWorkspace(workspaceId, req.user.id);

      res.json({
        success: true,
        message: 'Workspace deleted successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'DELETE',
        url: `/api/workspace/${req.params.workspaceId}`,
        userId: req.user?.id,
      });

      if (error.message === 'Only workspace owner can delete workspace') {
        res.status(403).json({
          success: false,
          error: error.message,
          timestamp: new Date(),
        });
        return;
      }

      res.status(500).json({
        success: false,
        error: 'Failed to delete workspace',
        timestamp: new Date(),
      });
    }
  }

  // Add member to workspace
  static async addMember(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { workspaceId } = req.params;
      const { userId, role = 'member' } = req.body;

      if (!userId) {
        res.status(400).json({
          success: false,
          error: 'User ID is required',
          timestamp: new Date(),
        });
        return;
      }

      await workspaceService.addMember(workspaceId, userId, req.user.id, role);

      res.json({
        success: true,
        message: 'Member added successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'POST',
        url: `/api/workspace/${req.params.workspaceId}/members`,
        userId: req.user?.id,
      });

      if (error.message === 'Insufficient permissions to invite members') {
        res.status(403).json({
          success: false,
          error: error.message,
          timestamp: new Date(),
        });
        return;
      }

      res.status(500).json({
        success: false,
        error: 'Failed to add member',
        timestamp: new Date(),
      });
    }
  }

  // Remove member from workspace
  static async removeMember(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { workspaceId, userId } = req.params;

      await workspaceService.removeMember(workspaceId, userId, req.user.id);

      res.json({
        success: true,
        message: 'Member removed successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'DELETE',
        url: `/api/workspace/${req.params.workspaceId}/members/${req.params.userId}`,
        userId: req.user?.id,
      });

      if (error.message.includes('Insufficient permissions')) {
        res.status(403).json({
          success: false,
          error: error.message,
          timestamp: new Date(),
        });
        return;
      }

      res.status(500).json({
        success: false,
        error: 'Failed to remove member',
        timestamp: new Date(),
      });
    }
  }

  // Update member role
  static async updateMemberRole(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      loggerService.debug('updateMemberRole called', {
        params: req.params,
        body: req.body,
        user: req.user?.id,
      });

      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { workspaceId, userId } = req.params;
      const { role } = req.body;

      loggerService.debug('updateMemberRole extracted data', {
        metadata: { workspaceId, userId, role },
      });

      if (!role) {
        loggerService.warn('Role missing from body', {
          method: 'PUT',
          url: `/api/workspace/${req.params.workspaceId}/members/${req.params.userId}/role`,
        });
        res.status(400).json({
          success: false,
          error: 'Role is required',
          timestamp: new Date(),
        });
        return;
      }

      await workspaceService.updateMemberRole(workspaceId, userId, role, req.user.id);

      res.json({
        success: true,
        message: 'Member role updated successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PUT',
        url: `/api/workspace/${req.params.workspaceId}/members/${req.params.userId}/role`,
        userId: req.user?.id,
      });

      if (error.message === 'Insufficient permissions to update member roles') {
        res.status(403).json({
          success: false,
          error: error.message,
          timestamp: new Date(),
        });
        return;
      }

      res.status(500).json({
        success: false,
        error: 'Failed to update member role',
        timestamp: new Date(),
      });
    }
  }

  // Get all workspace members
  static async getWorkspaceMembers(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { workspaceId } = req.params;

      // Check if user is member of the workspace
      const member = await workspaceService.getWorkspaceMember(workspaceId, req.user.id);
      if (!member) {
        res.status(403).json({
          success: false,
          error: 'Access denied to workspace',
          timestamp: new Date(),
        });
        return;
      }

      const members = await workspaceService.getWorkspaceMembers(workspaceId);

      res.json({
        success: true,
        data: { members },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/workspace/${req.params.workspaceId}/members`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get workspace members',
        timestamp: new Date(),
      });
    }
  }

  // Get workspace tasks
  static async getWorkspaceTasks(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { workspaceId } = req.params;

      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      // Check workspace access
      const member = await workspaceService.getWorkspaceMember(workspaceId, req.user.id);
      if (!member) {
        res.status(403).json({
          success: false,
          error: 'Access denied to workspace',
          timestamp: new Date(),
        });
        return;
      }

      // Import taskService here to avoid circular dependencies
      const taskService = (await import('../services/taskService')).default;

      const tasks = await taskService.getWorkspaceTasks(workspaceId);

      res.json({
        success: true,
        data: tasks,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/workspace/${req.params.workspaceId}/tasks`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get workspace tasks',
        timestamp: new Date(),
      });
    }
  }

  // 🚀 NEW METHODS WITH PAGINATION

  // Get user workspaces with pagination
  static async getUserWorkspacesPaginated(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { role, privacy, search, created_from, created_to, updated_from, updated_to } =
        req.query;

      // Extract pagination parameters
      const paginationParams = extractPaginationParams(req);

      // Build filter
      const filter = {
        role: role as string,
        privacy: privacy as string,
        search: search as string,
        created_from: created_from ? new Date(created_from as string) : undefined,
        created_to: created_to ? new Date(created_to as string) : undefined,
        updated_from: updated_from ? new Date(updated_from as string) : undefined,
        updated_to: updated_to ? new Date(updated_to as string) : undefined,
      };

      const result = await workspaceService.getUserWorkspacesPaginated(
        req.user.id,
        paginationParams,
        filter
      );

      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: '/api/workspace/user/paginated',
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get user workspaces',
        timestamp: new Date(),
      });
    }
  }
}
