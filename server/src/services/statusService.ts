import { pgPool } from '../config/database';
import { UpdateStatusData, UserStatus, UserStatusWithUser } from '../types/chat';

class StatusService {
  // Mettre à jour le statut d'un utilisateur
  async updateUserStatus(
    userId: string,
    workspaceId: string,
    statusData: UpdateStatusData
  ): Promise<UserStatus> {
    // Vérifier que l'utilisateur est membre du workspace
    const memberCheck = await pgPool.query(
      'SELECT 1 FROM workspace_members WHERE workspace_id = $1 AND user_id = $2',
      [workspaceId, userId]
    );

    if (memberCheck.rowCount === 0) {
      throw new Error('User not a member of the workspace');
    }

    // Mettre à jour ou créer le statut
    const result = await pgPool.query(
      `INSERT INTO user_statuses (user_id, workspace_id, status, custom_status, last_activity, created_at)
             VALUES ($1, $2, $3, $4, NOW(), NOW()) ON CONFLICT (user_id, workspace_id) 
                   DO
            UPDATE SET
                status = EXCLUDED.status,
                custom_status = EXCLUDED.custom_status,
                last_activity = NOW()
                RETURNING *`,
      [userId, workspaceId, statusData.status, statusData.custom_status]
    );

    return result.rows[0];
  }

  // Obtenir le statut d'un utilisateur
  async getUserStatus(userId: string, workspaceId: string): Promise<UserStatus | null> {
    const result = await pgPool.query(
      'SELECT * FROM user_statuses WHERE user_id = $1 AND workspace_id = $2',
      [userId, workspaceId]
    );

    return result.rows[0] || null;
  }

  // Obtenir tous les statuts d'un workspace
  async getWorkspaceStatuses(workspaceId: string): Promise<UserStatusWithUser[]> {
    const result = await pgPool.query(
      `SELECT us.*, u.username, u.email, u.avatar_url
             FROM user_statuses us
                      JOIN users u ON us.user_id = u.id
             WHERE us.workspace_id = $1
             ORDER BY us.last_activity DESC`,
      [workspaceId]
    );

    return result.rows;
  }

  // Mettre à jour l'activité d'un utilisateur
  async updateUserActivity(userId: string, workspaceId: string): Promise<void> {
    await pgPool.query(
      `INSERT INTO user_statuses (user_id, workspace_id, status, last_activity, created_at)
             VALUES ($1, $2, 'online', NOW(), NOW()) ON CONFLICT (user_id, workspace_id) 
                 DO
            UPDATE SET
                last_activity = NOW()`,
      [userId, workspaceId]
    );
  }

  // Marquer un utilisateur comme absent
  async markUserAway(userId: string, workspaceId: string): Promise<void> {
    await this.updateUserStatus(userId, workspaceId, { status: 'away' });
  }

  // Marquer un utilisateur comme occupé
  async markUserBusy(userId: string, workspaceId: string): Promise<void> {
    await this.updateUserStatus(userId, workspaceId, { status: 'busy' });
  }

  // Marquer un utilisateur comme "ne pas déranger"
  async markUserDnd(userId: string, workspaceId: string): Promise<void> {
    await this.updateUserStatus(userId, workspaceId, { status: 'dnd' });
  }

  // Marquer un utilisateur comme hors ligne
  async markUserOffline(userId: string, workspaceId: string): Promise<void> {
    await this.updateUserStatus(userId, workspaceId, { status: 'offline' });
  }

  // Obtenir les utilisateurs en ligne d'un workspace
  async getOnlineUsers(workspaceId: string): Promise<UserStatusWithUser[]> {
    const result = await pgPool.query(
      `SELECT us.*, u.username, u.email, u.avatar_url
             FROM user_statuses us
                      JOIN users u ON us.user_id = u.id
             WHERE us.workspace_id = $1
               AND us.status = 'online'
             ORDER BY us.last_activity DESC`,
      [workspaceId]
    );

    return result.rows;
  }

  // Obtenir les utilisateurs absents d'un workspace
  async getAwayUsers(workspaceId: string): Promise<UserStatusWithUser[]> {
    const result = await pgPool.query(
      `SELECT us.*, u.username, u.email, u.avatar_url
             FROM user_statuses us
                      JOIN users u ON us.user_id = u.id
             WHERE us.workspace_id = $1
               AND us.status = 'away'
             ORDER BY us.last_activity DESC`,
      [workspaceId]
    );

    return result.rows;
  }

  // Obtenir les statistiques des statuts pour un workspace
  async getWorkspaceStatusStats(workspaceId: string): Promise<any> {
    const result = await pgPool.query(
      `SELECT COUNT(*)                                              as total_users,
                    COUNT(CASE WHEN status = 'online' THEN 1 END)         as online_users,
                    COUNT(CASE WHEN status = 'away' THEN 1 END)           as away_users,
                    COUNT(CASE WHEN status = 'busy' THEN 1 END)           as busy_users,
                    COUNT(CASE WHEN status = 'dnd' THEN 1 END)            as dnd_users,
                    COUNT(CASE WHEN status = 'offline' THEN 1 END)        as offline_users,
                    COUNT(CASE WHEN custom_status IS NOT NULL THEN 1 END) as custom_status_users
             FROM user_statuses
             WHERE workspace_id = $1`,
      [workspaceId]
    );

    return result.rows[0];
  }

  // Définir un statut personnalisé
  async setCustomStatus(
    userId: string,
    workspaceId: string,
    customStatus: string
  ): Promise<UserStatus> {
    return await this.updateUserStatus(userId, workspaceId, {
      status: 'online',
      custom_status: customStatus,
    });
  }

  // Nettoyer les statuts inactifs (plus de 30 minutes)
  async cleanupInactiveStatuses(): Promise<number> {
    const result = await pgPool.query(
      `UPDATE user_statuses
             SET status = 'offline'
             WHERE last_activity < NOW() - INTERVAL '30 minutes'
               AND status != 'offline'`
    );

    return result.rowCount || 0;
  }
}

export default new StatusService();
