import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import chatService from '../services/chatService';
import workspaceService from '../services/workspaceService';
import { pgPool } from '../config/database';
import { chatSchemas } from '../validators/schemas';
import { extractPaginationParams } from '../utils/pagination';
import { MessageFilter } from '../types/chat';
import loggerService from '../services/loggerService';

export class ChatController {
  // Create a chat room
  static async createChatRoom(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { name, description, type, workspace_id, members, settings } = req.body;

      if (!name || !workspace_id) {
        res.status(400).json({
          success: false,
          error: 'Name and workspace_id are required',
          timestamp: new Date(),
        });
        return;
      }

      // Check workspace access
      const member = await workspaceService.getWorkspaceMember(workspace_id, req.user.id);
      if (!member) {
        res.status(403).json({
          success: false,
          error: 'Access denied to workspace',
          timestamp: new Date(),
        });
        return;
      }

      const chatRoom = await chatService.createChatRoom({
        name,
        description,
        type,
        workspace_id,
        created_by: req.user.id,
        members: members || [req.user.id],
        settings,
      });

      res.status(201).json({
        success: true,
        data: { chatRoom },
        message: 'Chat room created successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'POST',
        url: '/api/chat/rooms',
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to create chat room',
        timestamp: new Date(),
      });
    }
  }

  // Get workspace chat rooms
  static async getWorkspaceChatRooms(req: AuthenticatedRequest, res: Response): Promise<void> {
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

      const chatRooms = await chatService.getWorkspaceChatRooms(workspaceId);

      res.json({
        success: true,
        data: { chatRooms },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/chat/workspaces/${req.params.workspaceId}/rooms`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get workspace chat rooms',
        timestamp: new Date(),
      });
    }
  }

  // Join a chat room
  static async joinChatRoom(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { roomId } = req.params;

      const success = await chatService.joinChatRoom(roomId, req.user.id);
      if (!success) {
        res.status(400).json({
          success: false,
          error: 'Failed to join chat room',
          timestamp: new Date(),
        });
        return;
      }

      res.json({
        success: true,
        message: 'Successfully joined chat room',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'POST',
        url: `/api/chat/rooms/${req.params.roomId}/join`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to join chat room',
        timestamp: new Date(),
      });
    }
  }

  // Leave a chat room
  static async leaveChatRoom(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { roomId } = req.params;

      const success = await chatService.leaveChatRoom(roomId, req.user.id);
      if (!success) {
        res.status(400).json({
          success: false,
          error: 'Failed to leave chat room',
          timestamp: new Date(),
        });
        return;
      }

      res.json({
        success: true,
        message: 'Successfully left chat room',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'POST',
        url: `/api/chat/rooms/${req.params.roomId}/leave`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to leave chat room',
        timestamp: new Date(),
      });
    }
  }

  // Update a chat room
  static async updateChatRoom(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { roomId } = req.params;
      const updates = req.body;

      const updatedRoom = await chatService.updateChatRoom(roomId, req.user.id, updates);
      if (!updatedRoom) {
        res.status(400).json({
          success: false,
          error: 'Failed to update chat room',
          timestamp: new Date(),
        });
        return;
      }

      res.json({
        success: true,
        data: { chatRoom: updatedRoom },
        message: 'Chat room updated successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PUT',
        url: `/api/chat/rooms/${req.params.roomId}`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to update chat room',
        timestamp: new Date(),
      });
    }
  }

  // Delete a chat room
  static async deleteChatRoom(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { roomId } = req.params;

      const success = await chatService.deleteChatRoom(roomId, req.user.id);
      if (!success) {
        res.status(400).json({
          success: false,
          error: 'Failed to delete chat room',
          timestamp: new Date(),
        });
        return;
      }

      res.json({
        success: true,
        message: 'Chat room deleted successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'DELETE',
        url: `/api/chat/rooms/${req.params.roomId}`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to delete chat room',
        timestamp: new Date(),
      });
    }
  }

  // 📝 CHAT MESSAGES

  // Send a message
  static async sendMessage(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { roomId } = req.params;
      const { content, messageType, replyTo, metadata } = req.body;

      // Data validation
      const { error } = chatSchemas.sendMessage.validate(req.body);
      if (error) {
        res.status(400).json({
          success: false,
          error: `Validation error: ${error.details[0].message}`,
          timestamp: new Date(),
        });
        return;
      }

      if (!content || !content.trim()) {
        res.status(400).json({
          success: false,
          error: 'Message content is required',
          timestamp: new Date(),
        });
        return;
      }

      // Get workspace_id from the room
      const roomQuery = `SELECT workspace_id
                               FROM chat_rooms
                               WHERE id = $1`;
      const roomResult = await pgPool.query(roomQuery, [roomId]);

      if (roomResult.rows.length === 0) {
        res.status(404).json({
          success: false,
          error: 'Chat room not found',
          timestamp: new Date(),
        });
        return;
      }

      const workspaceId = roomResult.rows[0].workspace_id;

      loggerService.debug('Sending message', {
        workspace_id: workspaceId,
        room_id: roomId,
        user_id: req.user.id,
        content: content.trim(),
        message_type: messageType || 'text',
        reply_to: replyTo,
        metadata,
      });

      const message = await chatService.sendMessage(
        {
          workspace_id: workspaceId,
          room_id: roomId,
          user_id: req.user.id,
          content: content.trim(),
          message_type: messageType || 'text',
          reply_to: replyTo,
          metadata,
        },
        global.websocketService?.getIO()
      );

      loggerService.info('Message sent successfully', {
        userId: req.user.id,
        metadata: { messageId: message.id },
      });

      res.json({
        success: true,
        data: { message },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'POST',
        url: `/api/chat/rooms/${req.params.roomId}/messages`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send message',
        timestamp: new Date(),
      });
    }
  }

  // Get room messages
  static async getRoomMessages(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { roomId } = req.params;
      const { limit = 50, offset = 0 } = req.query;

      // Check if user is a member of the room
      const memberQuery = `SELECT 1
                                 FROM chat_rooms
                                 WHERE id = $1
                                   AND $2 = ANY (members)`;
      const memberResult = await pgPool.query(memberQuery, [roomId, req.user.id]);

      if (memberResult.rows.length === 0) {
        res.status(403).json({
          success: false,
          error: 'You must be a member of this room to view messages',
          timestamp: new Date(),
        });
        return;
      }

      const messages = await chatService.getRoomMessages(
        roomId,
        parseInt(limit as string),
        parseInt(offset as string)
      );

      res.json({
        success: true,
        data: { messages },
        timestamp: new Date(),
      });
    } catch (error) {
      loggerService.logError(error as any, {
        method: 'GET',
        url: `/api/chat/rooms/${req.params.roomId}/messages`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get room messages',
        timestamp: new Date(),
      });
    }
  }

  // Edit a message
  static async editMessage(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { messageId } = req.params;
      const { content } = req.body;

      // Validate content
      const { error } = chatSchemas.editMessage.validate({ content });
      if (error) {
        res.status(400).json({
          success: false,
          error: error.details[0].message,
          timestamp: new Date(),
        });
        return;
      }

      const updatedMessage = await chatService.editMessage(messageId, req.user.id, content.trim());

      res.json({
        success: true,
        data: { message: updatedMessage },
        message: 'Message updated successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PUT',
        url: `/api/chat/messages/${req.params.messageId}`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to edit message',
        timestamp: new Date(),
      });
    }
  }

  // Delete a message
  static async deleteMessage(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { messageId } = req.params;
      const success = await chatService.deleteMessage(messageId, req.user.id);

      if (success) {
        res.json({
          success: true,
          message: 'Message deleted successfully',
          timestamp: new Date(),
        });
      } else {
        res.status(404).json({
          success: false,
          error: 'Message not found',
          timestamp: new Date(),
        });
      }
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'DELETE',
        url: `/api/chat/messages/${req.params.messageId}`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to delete message',
        timestamp: new Date(),
      });
    }
  }

  // Get chat room members
  static async getChatRoomMembers(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { roomId } = req.params;

      // Check access to chat room
      const member = await chatService.getChatRoomMember(roomId, req.user.id);
      if (!member) {
        res.status(403).json({
          success: false,
          error: 'Access denied to chat room',
          timestamp: new Date(),
        });
        return;
      }

      // Get room members
      const members = await chatService.getChatRoomMembers(roomId);

      res.json({
        success: true,
        data: { members },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/chat/rooms/${req.params.roomId}/members`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get chat room members',
        timestamp: new Date(),
      });
    }
  }

  // 🚀 NEW METHODS WITH PAGINATION

  // Get room messages with pagination
  static async getRoomMessagesPaginated(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { roomId } = req.params;
      const { user_id, message_type, before_date, after_date } = req.query;

      // Extract pagination parameters
      const paginationParams = extractPaginationParams(req);

      // Check room access
      const room = await chatService.getChatRoomById(roomId);
      if (!room) {
        res.status(404).json({
          success: false,
          error: 'Chat room not found',
          timestamp: new Date(),
        });
        return;
      }

      // Check workspace access
      const member = await workspaceService.getWorkspaceMember(room.workspace_id, req.user.id);
      if (!member) {
        res.status(403).json({
          success: false,
          error: 'Access denied to workspace',
          timestamp: new Date(),
        });
        return;
      }

      // Build filter
      const filter: MessageFilter = {
        user_id: user_id ? String(user_id) : undefined,
        message_type: message_type
          ? Array.isArray(message_type)
            ? message_type.map(v => String(v))
            : [String(message_type)]
          : undefined,
        before_date: before_date ? new Date(before_date as string) : undefined,
        after_date: after_date ? new Date(after_date as string) : undefined,
      };

      const result = await chatService.getRoomMessagesPaginated(roomId, paginationParams, filter);

      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
        timestamp: new Date(),
      });
    } catch (error) {
      loggerService.logError(error as any, {
        method: 'GET',
        url: `/api/chat/rooms/${req.params.roomId}/messages/paginated`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get room messages',
        timestamp: new Date(),
      });
    }
  }
}
