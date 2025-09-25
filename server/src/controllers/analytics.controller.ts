import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import analyticsService from '../services/analyticsService';
import loggerService from '../services/loggerService';

export class AnalyticsController {
  // Obtenir les métriques quotidiennes d'un utilisateur
  static async getUserMetrics(req: AuthenticatedRequest, res: Response) {
    try {
      const { userId, workspaceId } = req.params;
      const { date } = req.query;

      const metrics = await analyticsService.getDailyMetrics(
        userId,
        workspaceId,
        date ? new Date(date as string) : undefined
      );

      res.json({
        success: true,
        data: metrics,
        timestamp: new Date(),
      });
    } catch (error) {
      loggerService.logError(error as any, {
        method: 'GET',
        url: `/api/analytics/user/${req.params.userId}/${req.params.workspaceId}`,
      });
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Obtenir les analytics d'équipe
  static async getTeamAnalytics(req: AuthenticatedRequest, res: Response) {
    try {
      const { workspaceId } = req.params;
      const { period = 'weekly' } = req.query;

      const analytics = await analyticsService.getTeamAnalytics(
        workspaceId,
        period as 'daily' | 'weekly' | 'monthly'
      );

      res.json({
        success: true,
        data: analytics,
        timestamp: new Date(),
      });
    } catch (error) {
      loggerService.logError(error as any, {
        method: 'GET',
        url: `/api/analytics/team/${req.params.workspaceId}`,
      });
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Obtenir les statistiques en temps réel
  static async getRealTimeStats(req: AuthenticatedRequest, res: Response) {
    try {
      const { workspaceId } = req.params;
      const stats = await analyticsService.getRealTimeStats(workspaceId);

      res.json({
        success: true,
        data: stats,
        timestamp: new Date(),
      });
    } catch (error) {
      loggerService.logError(error as any, {
        method: 'GET',
        url: `/api/analytics/realtime/${req.params.workspaceId}`,
      });
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Obtenir l'historique des activités
  static async getActivityHistory(req: AuthenticatedRequest, res: Response) {
    try {
      const { userId, workspaceId } = req.params;
      const { page = 1, limit = 20, dateFrom, dateTo } = req.query;

      const activities = await analyticsService.getActivityHistory(userId, workspaceId, {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        dateFrom: dateFrom ? new Date(dateFrom as string) : undefined,
        dateTo: dateTo ? new Date(dateTo as string) : undefined,
      });

      res.json({
        success: true,
        data: activities,
        timestamp: new Date(),
      });
    } catch (error) {
      loggerService.logError(error as any, {
        method: 'GET',
        url: `/api/analytics/history/${req.params.userId}/${req.params.workspaceId}`,
      });
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Obtenir les insights de productivité
  static async getProductivityInsights(req: AuthenticatedRequest, res: Response) {
    try {
      const { userId, workspaceId } = req.params;
      const { period = 'weekly' } = req.query;

      const insights = await analyticsService.getProductivityInsights(
        userId,
        workspaceId,
        period as 'daily' | 'weekly' | 'monthly'
      );

      res.json({
        success: true,
        data: insights,
        timestamp: new Date(),
      });
    } catch (error) {
      loggerService.logError(error as any, {
        method: 'GET',
        url: `/api/analytics/productivity/${req.params.userId}/${req.params.workspaceId}`,
      });
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Obtenir les métriques de collaboration
  static async getCollaborationMetrics(req: AuthenticatedRequest, res: Response) {
    try {
      const { workspaceId } = req.params;
      const { period = 'weekly' } = req.query;

      const metrics = await analyticsService.getCollaborationMetrics(
        workspaceId,
        period as 'daily' | 'weekly' | 'monthly'
      );

      res.json({
        success: true,
        data: metrics,
        timestamp: new Date(),
      });
    } catch (error) {
      loggerService.logError(error as any, {
        method: 'GET',
        url: `/api/analytics/collaboration/${req.params.workspaceId}`,
      });
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Exporter les données analytics
  static async exportAnalytics(req: AuthenticatedRequest, res: Response) {
    try {
      const { workspaceId } = req.params;
      const { format = 'json', period = 'monthly' } = req.query;

      const exportData = await analyticsService.exportAnalytics(
        workspaceId,
        period as 'daily' | 'weekly' | 'monthly',
        format as 'json' | 'csv' | 'pdf'
      );

      if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename=analytics-${workspaceId}-${period}.csv`
        );
        res.send(exportData);
      } else if (format === 'pdf') {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename=analytics-${workspaceId}-${period}.pdf`
        );
        res.send(exportData);
      } else {
        res.json({
          success: true,
          data: exportData,
          timestamp: new Date(),
        });
      }
    } catch (error) {
      loggerService.logError(error as any, {
        method: 'GET',
        url: `/api/analytics/export/${req.params.workspaceId}`,
      });
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }
}
