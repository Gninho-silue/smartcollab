import { Request, Response } from 'express';
import statusService from '../services/statusService';
import { UpdateStatusData } from '../types/chat';
import loggerService from '../services/loggerService';

export class StatusController {
  // Mettre à jour le statut d'un utilisateur
  static async updateUserStatus(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.id;
      const { workspaceId } = req.params;
      const statusData: UpdateStatusData = req.body;

      if (!workspaceId) {
        res.status(400).json({
          success: false,
          error: 'workspaceId is required',
        });
        return;
      }

      const status = await statusService.updateUserStatus(userId, workspaceId, statusData);

      res.json({
        success: true,
        data: status,
        message: 'Statut mis à jour avec succès',
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PUT',
        url: `/api/status/${req.params.workspaceId}`,
        userId: (req as any).user?.id,
      });
      res.status(400).json({
        success: false,
        error: error.message || 'Error while updating user status',
      });
    }
  }

  // Obtenir le statut d'un utilisateur
  static async getUserStatus(req: Request, res: Response): Promise<void> {
    try {
      const { userId, workspaceId } = req.params;

      if (!userId || !workspaceId) {
        res.status(400).json({
          success: false,
          error: 'userId and workspaceId are required',
        });
        return;
      }

      const status = await statusService.getUserStatus(userId, workspaceId);

      if (!status) {
        res.status(404).json({
          success: false,
          error: 'Status not found',
        });
        return;
      }

      res.json({
        success: true,
        data: status,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/status/${req.params.userId}/${req.params.workspaceId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error while getting user status',
      });
    }
  }

  // Obtenir tous les statuts d'un workspace
  static async getWorkspaceStatuses(req: Request, res: Response): Promise<void> {
    try {
      const { workspaceId } = req.params;

      if (!workspaceId) {
        res.status(400).json({
          success: false,
          error: 'workspaceId is required',
        });
        return;
      }

      const statuses = await statusService.getWorkspaceStatuses(workspaceId);

      res.json({
        success: true,
        data: {
          statuses,
          total: statuses.length,
        },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/status/workspace/${req.params.workspaceId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error while getting workspace statuses',
      });
    }
  }

  // Mettre à jour l'activité d'un utilisateur
  static async updateUserActivity(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.id;
      const { workspaceId } = req.params;

      if (!workspaceId) {
        res.status(400).json({
          success: false,
          error: 'workspaceId is required',
        });
        return;
      }

      await statusService.updateUserActivity(userId, workspaceId);

      res.json({
        success: true,
        message: 'Activity updated successfully',
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PUT',
        url: `/api/status/activity/${req.params.workspaceId}`,
        userId: (req as any).user?.id,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error while updating user activity',
      });
    }
  }

  // Marquer un utilisateur comme absent
  static async markUserAway(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.id;
      const { workspaceId } = req.params;

      if (!workspaceId) {
        res.status(400).json({
          success: false,
          error: 'workspaceId is required',
        });
        return;
      }

      await statusService.markUserAway(userId, workspaceId);

      res.json({
        success: true,
        message: 'User marked as away',
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PUT',
        url: `/api/status/away/${req.params.workspaceId}`,
        userId: (req as any).user?.id,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error marking user away',
      });
    }
  }

  // Marquer un utilisateur comme occupé
  static async markUserBusy(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.id;
      const { workspaceId } = req.params;

      if (!workspaceId) {
        res.status(400).json({
          success: false,
          error: 'workspaceId is required',
        });
        return;
      }

      await statusService.markUserBusy(userId, workspaceId);

      res.json({
        success: true,
        message: 'User marked as busy',
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PUT',
        url: `/api/status/busy/${req.params.workspaceId}`,
        userId: (req as any).user?.id,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error marking user busy',
      });
    }
  }

  // Marquer un utilisateur comme "ne pas déranger"
  static async markUserDnd(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.id;
      const { workspaceId } = req.params;

      if (!workspaceId) {
        res.status(400).json({
          success: false,
          error: 'workspaceId is required',
        });
        return;
      }

      await statusService.markUserDnd(userId, workspaceId);

      res.json({
        success: true,
        message: 'User marked as "do not disturb"',
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PUT',
        url: `/api/status/dnd/${req.params.workspaceId}`,
        userId: (req as any).user?.id,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error marking user DND',
      });
    }
  }

  // Marquer un utilisateur comme hors ligne
  static async markUserOffline(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.id;
      const { workspaceId } = req.params;

      if (!workspaceId) {
        res.status(400).json({
          success: false,
          error: 'workspaceId is required',
        });
        return;
      }

      await statusService.markUserOffline(userId, workspaceId);

      res.json({
        success: true,
        message: 'User marked as offline',
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PUT',
        url: `/api/status/offline/${req.params.workspaceId}`,
        userId: (req as any).user?.id,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error marking user offline',
      });
    }
  }

  // Obtenir les utilisateurs en ligne d'un workspace
  static async getOnlineUsers(req: Request, res: Response): Promise<void> {
    try {
      const { workspaceId } = req.params;

      if (!workspaceId) {
        res.status(400).json({
          success: false,
          error: 'workspaceId is required',
        });
        return;
      }

      const users = await statusService.getOnlineUsers(workspaceId);

      res.json({
        success: true,
        data: users,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/status/online/${req.params.workspaceId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error getting online users',
      });
    }
  }

  // Obtenir les utilisateurs absents d'un workspace
  static async getAwayUsers(req: Request, res: Response): Promise<void> {
    try {
      const { workspaceId } = req.params;

      if (!workspaceId) {
        res.status(400).json({
          success: false,
          error: 'workspaceId is required',
        });
        return;
      }

      const users = await statusService.getAwayUsers(workspaceId);

      res.json({
        success: true,
        data: users,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/status/away/${req.params.workspaceId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error getting away users',
      });
    }
  }

  // Obtenir les statistiques des statuts pour un workspace
  static async getWorkspaceStatusStats(req: Request, res: Response): Promise<void> {
    try {
      const { workspaceId } = req.params;

      if (!workspaceId) {
        res.status(400).json({
          success: false,
          error: 'workspaceId is required',
        });
        return;
      }

      const stats = await statusService.getWorkspaceStatusStats(workspaceId);

      res.json({
        success: true,
        data: stats,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/status/stats/${req.params.workspaceId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error getting status stats',
      });
    }
  }

  // Définir un statut personnalisé
  static async setCustomStatus(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.id;
      const { workspaceId } = req.params;
      const { custom_status } = req.body;

      if (!workspaceId || !custom_status) {
        res.status(400).json({
          success: false,
          error: 'workspaceId and custom_status are required',
        });
        return;
      }

      const status = await statusService.setCustomStatus(userId, workspaceId, custom_status);

      res.json({
        success: true,
        data: status,
        message: 'Custom status set successfully',
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PUT',
        url: `/api/status/custom/${req.params.workspaceId}`,
        userId: (req as any).user?.id,
      });
      res.status(400).json({
        success: false,
        error: error.message || 'Error setting custom status',
      });
    }
  }
}
