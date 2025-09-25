import { Request, Response } from 'express';
import reactionService from '../services/reactionService';
import { CreateReactionData, RemoveReactionData } from '../types/chat';
import loggerService from '../services/loggerService';

export class ReactionController {
  // Ajouter une réaction à un message
  static async addReaction(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.id;
      const { message_id, emoji }: CreateReactionData = req.body;

      if (!message_id || !emoji) {
        res.status(400).json({
          success: false,
          error: 'message_id and emoji are required',
        });
        return;
      }

      const reaction = await reactionService.addReaction(userId, { message_id, emoji });

      res.status(201).json({
        success: true,
        data: reaction,
        message: 'Reaction added successfully',
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'POST',
        url: '/api/reactions',
        userId: (req as any).user?.id,
      });
      res.status(400).json({
        success: false,
        error: error.message || 'Error while adding reaction',
      });
    }
  }

  // Supprimer une réaction d'un message
  static async removeReaction(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.id;
      const { message_id, emoji }: RemoveReactionData = req.body;

      if (!message_id || !emoji) {
        res.status(400).json({
          success: false,
          error: 'message_id and emoji are required',
        });
        return;
      }

      const removed = await reactionService.removeReaction(userId, { message_id, emoji });

      if (!removed) {
        res.status(404).json({
          success: false,
          error: 'Reaction not found',
        });
        return;
      }

      res.json({
        success: true,
        message: 'Reaction removed successfully',
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'DELETE',
        url: '/api/reactions',
        userId: (req as any).user?.id,
      });
      res.status(400).json({
        success: false,
        error: error.message || 'Error while removing reaction',
      });
    }
  }

  // Obtenir toutes les réactions d'un message
  static async getMessageReactions(req: Request, res: Response): Promise<void> {
    try {
      const { messageId } = req.params;

      if (!messageId) {
        res.status(400).json({
          success: false,
          error: 'messageId is required',
        });
        return;
      }

      const reactions = await reactionService.getMessageReactions(messageId);

      res.json({
        success: true,
        data: {
          reactions,
          total: reactions.length,
        },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/reactions/message/${req.params.messageId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error while getting message reactions',
      });
    }
  }

  // Obtenir les réactions d'un utilisateur sur un message
  static async getUserReactionsOnMessage(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.id;
      const { messageId } = req.params;

      if (!messageId) {
        res.status(400).json({
          success: false,
          error: 'messageId is required',
        });
        return;
      }

      const currentUserId = (req as any).user.id;
      const reactions = await reactionService.getUserReactionsOnMessage(messageId, currentUserId);

      res.json({
        success: true,
        data: reactions,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/reactions/user/${req.params.messageId}`,
        userId: (req as any).user?.id,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error while getting user reactions',
      });
    }
  }

  // Obtenir le nombre total de réactions pour un message
  static async getMessageReactionCount(req: Request, res: Response): Promise<void> {
    try {
      const { messageId } = req.params;

      if (!messageId) {
        res.status(400).json({
          success: false,
          error: 'messageId is required',
        });
        return;
      }

      const count = await reactionService.getMessageReactionCount(messageId);

      res.json({
        success: true,
        data: { count },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/reactions/count/${req.params.messageId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error while getting reaction count',
      });
    }
  }

  // Obtenir les réactions populaires d'un workspace
  static async getWorkspacePopularReactions(req: Request, res: Response): Promise<void> {
    try {
      const { workspaceId } = req.params;
      const limit = parseInt(req.query.limit as string) || 10;

      if (!workspaceId) {
        res.status(400).json({
          success: false,
          error: 'workspaceId is required',
        });
        return;
      }

      const reactions = await reactionService.getWorkspacePopularReactions(workspaceId, limit);

      res.json({
        success: true,
        data: reactions,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/reactions/popular/${req.params.workspaceId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error while getting popular reactions',
      });
    }
  }

  // Obtenir les statistiques des réactions pour un workspace
  static async getWorkspaceReactionStats(req: Request, res: Response): Promise<void> {
    try {
      const { workspaceId } = req.params;

      if (!workspaceId) {
        res.status(400).json({
          success: false,
          error: 'workspaceId is required',
        });
        return;
      }

      const stats = await reactionService.getWorkspaceReactionStats(workspaceId);

      res.json({
        success: true,
        data: stats,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/reactions/stats/${req.params.workspaceId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error while getting workspace reaction stats',
      });
    }
  }
}
