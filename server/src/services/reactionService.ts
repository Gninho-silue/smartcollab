import { pgPool } from '../config/database';
import {
  CreateReactionData,
  MessageReaction,
  MessageReactionSummary,
  RemoveReactionData,
} from '../types/chat';

class ReactionService {
  // Ajouter une réaction à un message
  async addReaction(userId: string, data: CreateReactionData): Promise<MessageReaction | null> {
    const { message_id, emoji } = data;

    // Vérifier que l'utilisateur a accès au message
    const messageCheck = await pgPool.query(
      'SELECT m.id, m.workspace_id FROM messages m JOIN chat_rooms cr ON m.room_id = cr.id WHERE m.id = $1 AND $2 = ANY(cr.members)',
      [message_id, userId]
    );

    if (messageCheck.rowCount === 0) {
      throw new Error('Access denied to message');
    }

    // Vérifier si la réaction existe déjà pour cet utilisateur
    const existingReaction = await pgPool.query(
      'SELECT * FROM message_reactions WHERE user_id = $1 AND message_id = $2 AND emoji = $3',
      [userId, message_id, emoji]
    );

    if (existingReaction.rowCount && existingReaction.rowCount > 0) {
      // Si la réaction existe, la supprimer (toggle)
      await this.removeReaction(userId, { message_id, emoji });
      return null; // Indiquer que la réaction a été supprimée
    }

    // Ajouter la réaction (sans updated_at si la colonne n'existe pas)
    const result = await pgPool.query(
      'INSERT INTO message_reactions (user_id, message_id, emoji, created_at) VALUES ($1, $2, $3, NOW()) RETURNING *',
      [userId, message_id, emoji]
    );

    return result.rows[0];
  }

  // Supprimer une réaction d'un message
  async removeReaction(userId: string, data: RemoveReactionData): Promise<boolean> {
    const { message_id, emoji } = data;

    // Vérifier que l'utilisateur a accès au message
    const messageCheck = await pgPool.query(
      'SELECT m.id, m.workspace_id FROM messages m JOIN chat_rooms cr ON m.room_id = cr.id WHERE m.id = $1 AND $2 = ANY(cr.members)',
      [message_id, userId]
    );

    if (messageCheck.rowCount === 0) {
      throw new Error('Access denied to message');
    }

    // Vérifier si la réaction existe avant de la supprimer
    const existingReaction = await pgPool.query(
      'SELECT * FROM message_reactions WHERE user_id = $1 AND message_id = $2 AND emoji = $3',
      [userId, message_id, emoji]
    );

    if (existingReaction.rowCount === 0) {
      throw new Error('Reaction not found');
    }

    // Supprimer la réaction
    const result = await pgPool.query(
      'DELETE FROM message_reactions WHERE user_id = $1 AND message_id = $2 AND emoji = $3',
      [userId, message_id, emoji]
    );

    return result.rowCount! > 0;
  }

  // Obtenir toutes les réactions d'un message
  async getMessageReactions(messageId: string): Promise<MessageReaction[]> {
    const result = await pgPool.query(
      `SELECT mr.id,
                    mr.message_id,
                    mr.user_id,
                    mr.emoji,
                    mr.created_at,
                    mr.updated_at,
                    u.username
             FROM message_reactions mr
                      JOIN users u ON mr.user_id = u.id
             WHERE mr.message_id = $1
             ORDER BY mr.created_at ASC`,
      [messageId]
    );

    console.log('🔍 Service - Réactions brutes:', result.rows);
    console.log(
      '🔍 Service - Emojis:',
      result.rows.map(r => ({ id: r.id, emoji: r.emoji, type: typeof r.emoji }))
    );

    return result.rows;
  }

  // Obtenir les réactions d'un utilisateur sur un message
  async getUserReactionsOnMessage(messageId: string, userId: string): Promise<MessageReaction[]> {
    const result = await pgPool.query(
      'SELECT * FROM message_reactions WHERE message_id = $1 AND user_id = $2 ORDER BY created_at ASC',
      [messageId, userId]
    );

    return result.rows;
  }

  // Obtenir le nombre total de réactions pour un message
  async getMessageReactionCount(messageId: string): Promise<number> {
    const result = await pgPool.query(
      'SELECT COUNT(*) as count FROM message_reactions WHERE message_id = $1',
      [messageId]
    );

    return parseInt(result.rows[0].count);
  }

  // Obtenir les réactions populaires d'un workspace
  async getWorkspacePopularReactions(
    workspaceId: string,
    limit: number = 10
  ): Promise<MessageReactionSummary[]> {
    const result = await pgPool.query(
      `SELECT mr.emoji, COUNT(*) as count, COUNT(DISTINCT mr.user_id) as unique_users
             FROM message_reactions mr
                 JOIN messages m
             ON mr.message_id = m.id
                 JOIN chat_rooms cr ON m.room_id = cr.id
             WHERE cr.workspace_id = $1
             GROUP BY mr.emoji
             ORDER BY count DESC, unique_users DESC
                 LIMIT $2`,
      [workspaceId, limit]
    );

    return result.rows;
  }

  // Obtenir les statistiques des réactions pour un workspace
  async getWorkspaceReactionStats(workspaceId: string): Promise<any> {
    const result = await pgPool.query(
      `SELECT COUNT(*)                      as total_reactions,
                    COUNT(DISTINCT mr.user_id)    as unique_users,
                    COUNT(DISTINCT mr.message_id) as messages_with_reactions,
                    COUNT(DISTINCT mr.emoji)      as unique_emojis
             FROM message_reactions mr
                      JOIN messages m ON mr.message_id = m.id
                      JOIN chat_rooms cr ON m.room_id = cr.id
             WHERE cr.workspace_id = $1`,
      [workspaceId]
    );

    return result.rows[0];
  }
}

export default new ReactionService();
