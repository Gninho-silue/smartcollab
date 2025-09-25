import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import notificationService from '../services/notificationService';
import { NotificationFilter } from '../types/notification';
import loggerService from '../services/loggerService';

export class NotificationController {
  // Obtenir les notifications d'un utilisateur
  static async getUserNotifications(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const { workspaceId, unreadOnly, limit, offset, type, priority, dateFrom, dateTo } =
        req.query;

      const filter: NotificationFilter = {
        workspaceId: workspaceId as string,
        unreadOnly: unreadOnly === 'true',
        limit: limit ? parseInt(limit as string) : undefined,
        offset: offset ? parseInt(offset as string) : undefined,
        type: type ? (Array.isArray(type) ? (type as string[]) : [type as string]) : undefined,
        priority: priority
          ? Array.isArray(priority)
            ? (priority as string[])
            : [priority as string]
          : undefined,
        dateFrom: dateFrom ? new Date(dateFrom as string) : undefined,
        dateTo: dateTo ? new Date(dateTo as string) : undefined,
      };

      const result = await notificationService.getUserNotifications(userId, filter);

      res.json({
        success: true,
        data: result,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/notifications/${req.params.userId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Marquer une notification comme lue
  static async markNotificationAsRead(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { notificationId } = req.params;
      const { userId } = req.body;

      if (!userId) {
        res.status(400).json({
          success: false,
          error: 'userId is required',
          timestamp: new Date(),
        });
        return;
      }

      const success = await notificationService.markAsRead(notificationId, userId);

      res.json({
        success,
        message: success ? 'Notification marked as read' : 'Failed to mark as read',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PUT',
        url: `/api/notifications/${req.params.notificationId}/read`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Marquer toutes les notifications comme lues
  static async markAllNotificationsAsRead(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const { workspaceId } = req.body;

      if (!userId) {
        res.status(400).json({
          success: false,
          error: 'userId is required',
          timestamp: new Date(),
        });
        return;
      }

      const success = await notificationService.markAllAsRead(userId, workspaceId);

      res.json({
        success,
        message: success
          ? 'All notifications marked as read'
          : 'Failed to mark notifications as read',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PUT',
        url: `/api/notifications/read-all/${req.params.userId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Créer une nouvelle notification
  static async createNotification(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const {
        type,
        title,
        content,
        userId,
        workspaceId,
        priority = 'medium',
        actionRequired = false,
        actionUrl,
        metadata,
        expiresAt,
      } = req.body;

      if (!type || !title || !content || !userId) {
        res.status(400).json({
          success: false,
          error: 'Type, title, content and userId are required',
          timestamp: new Date(),
        });
        return;
      }

      const notification = await notificationService.createNotification(
        type,
        title,
        content,
        userId,
        workspaceId,
        {
          priority,
          actionRequired,
          actionUrl,
          metadata,
          expiresAt: expiresAt ? new Date(expiresAt) : undefined,
        }
      );

      res.status(201).json({
        success: true,
        data: notification,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, { method: 'POST', url: '/api/notifications' });
      res.status(500).json({
        success: false,
        error: error.message || 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Supprimer une notification
  static async deleteNotification(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { notificationId } = req.params;
      const { userId } = req.body;

      if (!userId) {
        res.status(400).json({
          success: false,
          error: 'userId is required',
          timestamp: new Date(),
        });
        return;
      }

      const success = await notificationService.deleteNotification(notificationId, userId);

      res.json({
        success,
        message: success ? 'Notification deleted' : 'Failed to delete notification',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'DELETE',
        url: `/api/notifications/${req.params.notificationId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Obtenir les statistiques des notifications
  static async getNotificationStats(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const { workspaceId } = req.query;

      const stats = await notificationService.getNotificationStats(userId, workspaceId as string);

      res.json({
        success: true,
        data: stats,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/notifications/stats/${req.params.userId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Mettre à jour les préférences de notification
  static async updateNotificationPreferences(
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> {
    try {
      const { userId } = req.params;
      const { preferences } = req.body;

      if (!preferences || typeof preferences !== 'object') {
        res.status(400).json({
          success: false,
          error: 'Preferences object is required',
          timestamp: new Date(),
        });
        return;
      }

      const updatedPreferences = await notificationService.updateNotificationPreferences(
        userId,
        preferences
      );

      res.json({
        success: true,
        data: updatedPreferences,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PUT',
        url: `/api/notifications/preferences/${req.params.userId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Obtenir les préférences de notification
  static async getNotificationPreferences(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { userId } = req.params;

      const preferences = await notificationService.getUserPreferences(userId);

      res.json({
        success: true,
        data: preferences,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/notifications/preferences/${req.params.userId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Envoyer une notification push
  static async sendPushNotification(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { userId, title, content, data, priority = 'normal' } = req.body;

      if (!userId || !title || !content) {
        res.status(400).json({
          success: false,
          error: 'userId, title and content are required',
          timestamp: new Date(),
        });
        return;
      }

      const result = await notificationService.sendCustomPushNotification(
        userId,
        title,
        content,
        data,
        priority
      );

      res.json({
        success: true,
        data: result,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, { method: 'POST', url: '/api/notifications/push' });
      res.status(500).json({
        success: false,
        error: error.message || 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Obtenir l'historique des notifications
  static async getNotificationHistory(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const { workspaceId, page = 1, limit = 20, type } = req.query;

      const history = await notificationService.getNotificationHistory(userId, {
        workspaceId: workspaceId as string,
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        type: type as string,
      });

      res.json({
        success: true,
        data: history,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/notifications/history/${req.params.userId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Créer une notification intelligente
  static async createSmartNotification(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { userId, workspaceId, context } = req.body;

      if (!userId || !context) {
        res.status(400).json({
          success: false,
          error: 'userId and context are required',
          timestamp: new Date(),
        });
        return;
      }

      const notification = await notificationService.createSmartNotification(
        userId,
        workspaceId,
        context
      );

      res.status(201).json({
        success: true,
        data: notification,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, { method: 'POST', url: '/api/notifications/smart' });
      res.status(500).json({
        success: false,
        error: error.message || 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Générer un digest quotidien
  static async generateDailyDigest(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { userId, workspaceId } = req.params;

      const digest = await notificationService.generateDailyDigest(userId, workspaceId);

      res.json({
        success: true,
        data: digest,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'POST',
        url: `/api/notifications/digest/${req.params.userId}/${req.params.workspaceId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Rechercher dans les notifications
  static async searchNotifications(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const {
        query,
        workspaceId,
        type,
        priority,
        dateFrom,
        dateTo,
        limit = 20,
        offset = 0,
      } = req.query;

      if (!query) {
        res.status(400).json({
          success: false,
          error: 'Search query is required',
          timestamp: new Date(),
        });
        return;
      }

      const results = await notificationService.searchNotifications(userId, query as string, {
        workspaceId: workspaceId as string,
        type: type ? [type as string] : undefined,
        priority: priority ? [priority as string] : undefined,
        dateFrom: dateFrom ? new Date(dateFrom as string) : undefined,
        dateTo: dateTo ? new Date(dateTo as string) : undefined,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
      });

      res.json({
        success: true,
        data: results,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/notifications/search/${req.params.userId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Internal server error',
        timestamp: new Date(),
      });
    }
  }
}
