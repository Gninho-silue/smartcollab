import { pgPool, redisClient } from '../config/database';
import { buildPaginatedResponse, PaginatedResponse, PaginationParams } from '../utils/pagination';
import { Server as SocketIOServer } from 'socket.io';
import type { ChatMessage, ChatRoom, CreateMessageData, MessageFilter } from '../types/chat';

class ChatService {
  // Create a new message
  async createMessage(data: CreateMessageData): Promise<ChatMessage> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        `INSERT INTO messages (workspace_id, user_id, content, message_type, reply_to, metadata)
                 VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [
          data.workspace_id,
          data.user_id,
          data.content,
          data.message_type || 'text',
          data.reply_to || null,
          JSON.stringify(data.metadata || {}),
        ]
      );

      const message = result.rows[0];
      await this.cacheMessage(message);

      return message;
    } finally {
      client.release();
    }
  }

  // Get message by ID
  async getMessageById(messageId: string): Promise<ChatMessage | null> {
    // Try cache first
    const cached = await redisClient.get(`message:${messageId}`);
    if (cached) {
      return JSON.parse(cached as string);
    }

    const client = await pgPool.connect();

    try {
      const result = await client.query(
        `SELECT m.*, u.username, u.avatar_url
                 FROM messages m
                          JOIN users u ON m.user_id = u.id
                 WHERE m.id = $1`,
        [messageId]
      );

      if (result.rows.length === 0) {
        return null;
      }

      const message = result.rows[0];
      await this.cacheMessage(message);

      return message;
    } finally {
      client.release();
    }
  }

  // Get workspace messages
  async getWorkspaceMessages(workspaceId: string, filter?: MessageFilter): Promise<ChatMessage[]> {
    const client = await pgPool.connect();

    try {
      let query = `
                SELECT m.*, u.username, u.avatar_url
                FROM messages m
                         JOIN users u ON m.user_id = u.id
                WHERE m.workspace_id = $1
            `;

      const values: any[] = [workspaceId];
      let paramCount = 2;

      // Apply filters
      if (filter?.before_date) {
        query += ` AND m.created_at < $${paramCount}`;
        values.push(filter.before_date);
        paramCount++;
      }

      if (filter?.after_date) {
        query += ` AND m.created_at > $${paramCount}`;
        values.push(filter.after_date);
        paramCount++;
      }

      if (filter?.user_id) {
        query += ` AND m.user_id = $${paramCount}`;
        values.push(filter.user_id);
        paramCount++;
      }

      if (filter?.message_type && filter.message_type.length > 0) {
        query += ` AND m.message_type = ANY($${paramCount})`;
        values.push(filter.message_type);
        paramCount++;
      }

      query += ` ORDER BY m.created_at DESC`;

      // Limit results
      if (filter?.limit) {
        query += ` LIMIT $${paramCount}`;
        values.push(filter.limit);
        paramCount++;
      }

      if (filter?.offset) {
        query += ` OFFSET $${paramCount}`;
        values.push(filter.offset);
        paramCount++;
      }

      const result = await client.query(query, values);
      return result.rows;
    } finally {
      client.release();
    }
  }

  // Get user messages
  async getUserMessages(userId: string, workspaceId?: string): Promise<ChatMessage[]> {
    const client = await pgPool.connect();

    try {
      let query = `
                SELECT m.*, u.username, u.avatar_url
                FROM messages m
                         JOIN users u ON m.user_id = u.id
                WHERE m.user_id = $1
            `;

      const values: any[] = [userId];

      if (workspaceId) {
        query += ` AND m.workspace_id = $2`;
        values.push(workspaceId);
      }

      query += ` ORDER BY m.created_at DESC`;

      const result = await client.query(query, values);
      return result.rows;
    } finally {
      client.release();
    }
  }

  // Update message
  async updateMessage(
    messageId: string,
    userId: string,
    updates: Partial<ChatMessage>
  ): Promise<ChatMessage> {
    const client = await pgPool.connect();

    try {
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      for (const [field, value] of Object.entries(updates)) {
        if (value !== undefined && field !== 'id' && field !== 'created_at') {
          if (field === 'metadata' && typeof value === 'object') {
            updateFields.push(`${field} = ${field} || $${paramCount}`);
          } else {
            updateFields.push(`${field} = $${paramCount}`);
          }
          values.push(value);
          paramCount++;
        }
      }

      if (updateFields.length === 0) {
        throw new Error('No fields to update');
      }

      updateFields.push(`updated_at = NOW()`);
      values.push(messageId);

      const result = await client.query(
        `UPDATE messages
                 SET ${updateFields.join(', ')}
                 WHERE id = $${paramCount} RETURNING *`,
        values
      );

      const message = result.rows[0];
      await this.cacheMessage(message);

      return message;
    } finally {
      client.release();
    }
  }

  // Search messages
  async searchMessages(workspaceId: string, query: string): Promise<ChatMessage[]> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        `
                    SELECT m.*, u.username, u.avatar_url
                    FROM messages m
                             JOIN users u ON m.user_id = u.id
                    WHERE m.workspace_id = $1
                      AND m.content ILIKE $2
                    ORDER BY m.created_at DESC
                        LIMIT 50
                `,
        [workspaceId, `%${query}%`]
      );

      return result.rows;
    } finally {
      client.release();
    }
  }

  // Get message replies
  async getReplies(messageId: string): Promise<ChatMessage[]> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        `
                    SELECT m.*, u.username, u.avatar_url
                    FROM messages m
                             JOIN users u ON m.user_id = u.id
                    WHERE m.reply_to = $1
                    ORDER BY m.created_at ASC
                `,
        [messageId]
      );

      return result.rows;
    } finally {
      client.release();
    }
  }

  // Create a chat room
  async createChatRoom(
    data: Omit<ChatRoom, 'id' | 'created_at' | 'updated_at'>
  ): Promise<ChatRoom> {
    const client = await pgPool.connect();

    try {
      // Ensure creator is in the members list
      let members = data.members || [];
      if (!members.includes(data.created_by)) {
        members = [...members, data.created_by];
      }

      console.log('🔧 Creating chat room with members:', members);

      const result = await client.query(
        `INSERT INTO chat_rooms (workspace_id, name, description, type, created_by, members, settings)
                 VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [
          data.workspace_id,
          data.name,
          data.description || '',
          data.type,
          data.created_by,
          members, // Use updated list
          JSON.stringify(data.settings),
        ]
      );

      const chatRoom = result.rows[0];
      console.log('✅ Chat room created:', chatRoom.id, 'with members:', chatRoom.members);

      return chatRoom;
    } finally {
      client.release();
    }
  }

  // Get workspace chat rooms
  async getWorkspaceChatRooms(workspaceId: string): Promise<ChatRoom[]> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        'SELECT * FROM chat_rooms WHERE workspace_id = $1 ORDER BY created_at DESC',
        [workspaceId]
      );

      return result.rows;
    } finally {
      client.release();
    }
  }

  // Join a chat room
  async joinChatRoom(roomId: string, userId: string): Promise<boolean> {
    const client = await pgPool.connect();

    try {
      // Check if user is already a member
      const checkResult = await client.query('SELECT members FROM chat_rooms WHERE id = $1', [
        roomId,
      ]);

      if (checkResult.rows.length === 0) {
        return false;
      }

      const currentMembers = checkResult.rows[0].members || [];
      if (currentMembers.includes(userId)) {
        return true; // Already a member
      }

      // Add user to members
      const newMembers = [...currentMembers, userId];
      await client.query('UPDATE chat_rooms SET members = $1, updated_at = NOW() WHERE id = $2', [
        newMembers,
        roomId,
      ]);

      console.log('✅ User joined chat room:', userId, '->', roomId);
      return true;
    } catch (error) {
      console.error('❌ Error joining chat room:', error);
      return false;
    } finally {
      client.release();
    }
  }

  // Leave a chat room
  async leaveChatRoom(roomId: string, userId: string): Promise<boolean> {
    const client = await pgPool.connect();

    try {
      const result = await client.query('SELECT members FROM chat_rooms WHERE id = $1', [roomId]);

      if (result.rows.length === 0) {
        return false;
      }

      const currentMembers = result.rows[0].members || [];
      const newMembers = currentMembers.filter((id: string) => id !== userId);

      await client.query('UPDATE chat_rooms SET members = $1, updated_at = NOW() WHERE id = $2', [
        newMembers,
        roomId,
      ]);

      console.log('✅ User left chat room:', userId, '->', roomId);
      return true;
    } catch (error) {
      console.error('❌ Error leaving chat room:', error);
      return false;
    } finally {
      client.release();
    }
  }

  // Update a chat room
  async updateChatRoom(
    roomId: string,
    userId: string,
    updates: Partial<ChatRoom>
  ): Promise<ChatRoom | null> {
    const client = await pgPool.connect();

    try {
      // Check if user is the creator or has permissions
      const roomResult = await client.query(
        'SELECT created_by, members FROM chat_rooms WHERE id = $1',
        [roomId]
      );

      if (roomResult.rows.length === 0) {
        return null;
      }

      const room = roomResult.rows[0];
      if (room.created_by !== userId && !room.members.includes(userId)) {
        return null; // Not authorized
      }

      // Build update query
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (updates.name !== undefined) {
        updateFields.push(`name = $${paramCount}`);
        values.push(updates.name);
        paramCount++;
      }

      if (updates.description !== undefined) {
        updateFields.push(`description = $${paramCount}`);
        values.push(updates.description);
        paramCount++;
      }

      if (updates.settings !== undefined) {
        updateFields.push(`settings = $${paramCount}`);
        values.push(JSON.stringify(updates.settings));
        paramCount++;
      }

      if (updateFields.length === 0) {
        return null; // No updates
      }

      updateFields.push(`updated_at = NOW()`);
      values.push(roomId);

      const query = `UPDATE chat_rooms
                           SET ${updateFields.join(', ')}
                           WHERE id = $${paramCount} RETURNING *`;
      const result = await client.query(query, values);

      if (result.rows.length === 0) {
        return null;
      }

      console.log('✅ Chat room updated:', roomId);
      return result.rows[0];
    } catch (error) {
      console.error('❌ Error updating chat room:', error);
      return null;
    } finally {
      client.release();
    }
  }

  // Delete a chat room
  async deleteChatRoom(roomId: string, userId: string): Promise<boolean> {
    const client = await pgPool.connect();
    try {
      // Check if user is the creator
      const checkQuery = `SELECT created_by
                                FROM chat_rooms
                                WHERE id = $1`;
      const checkResult = await client.query(checkQuery, [roomId]);

      if (checkResult.rows.length === 0) {
        throw new Error('Chat room not found');
      }

      if (checkResult.rows[0].created_by !== userId) {
        throw new Error('Only the creator can delete this room');
      }

      // Delete room (messages will be deleted automatically via CASCADE)
      const deleteQuery = `DELETE
                                 FROM chat_rooms
                                 WHERE id = $1`;
      const result = await client.query(deleteQuery, [roomId]);

      return result.rowCount ? result.rowCount > 0 : false;
    } finally {
      client.release();
    }
  }

  // 📝 CHAT MESSAGES

  // Send a message
  async sendMessage(
    data: {
      workspace_id: string;
      room_id: string;
      user_id: string;
      content: string;
      message_type?: string;
      reply_to?: string;
      metadata?: any;
    },
    io?: SocketIOServer
  ): Promise<any> {
    try {
      console.log('📤 Sending message:', data);

      // Check if user is a room member
      const memberCheck = await pgPool.query(
        'SELECT 1 FROM chat_rooms WHERE id = $1 AND $2 = ANY(members)',
        [data.room_id, data.user_id]
      );

      if (memberCheck.rowCount === 0) {
        throw new Error('User is not a member of this room');
      }

      // Get user information
      const userResult = await pgPool.query(
        'SELECT username, email, avatar_url FROM users WHERE id = $1',
        [data.user_id]
      );

      if (userResult.rowCount === 0) {
        throw new Error('User not found');
      }

      const user = userResult.rows[0];

      // Insert message
      const messageResult = await pgPool.query(
        `INSERT INTO messages (workspace_id, room_id, user_id, content, message_type, reply_to, metadata,
                                       created_at)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, NOW()) RETURNING *`,
        [
          data.workspace_id,
          data.room_id,
          data.user_id,
          data.content,
          data.message_type || 'text',
          data.reply_to || null,
          data.metadata || {},
        ]
      );

      if (messageResult.rowCount === 0) {
        throw new Error('Error inserting message');
      }

      const message = messageResult.rows[0];

      // Get complete message with user information
      const fullMessageResult = await pgPool.query(
        `SELECT m.*,
                        u.username,
                        u.email,
                        u.avatar_url
                 FROM messages m
                          JOIN users u ON m.user_id = u.id
                 WHERE m.id = $1`,
        [message.id]
      );

      const fullMessage = fullMessageResult.rows[0];

      // Emit WebSocket event for real-time synchronization
      if (io) {
        console.log('📡 Broadcasting new message via WebSocket');
        io.to(`chat_room:${data.room_id}`).emit('new_message', fullMessage);
      }

      console.log('✅ Message sent successfully:', fullMessage);
      return fullMessage;
    } catch (error) {
      console.error('❌ Error sending message:', error);
      throw error;
    }
  }

  // Get room messages (without pagination - for compatibility)
  async getRoomMessages(roomId: string, limit: number = 50, offset: number = 0): Promise<any[]> {
    try {
      console.log('📥 Getting messages for room:', { roomId, limit, offset });

      const query = `
                SELECT m.*,
                       u.username,
                       u.email,
                       u.avatar_url
                FROM messages m
                         JOIN users u ON m.user_id = u.id
                WHERE m.room_id = $1
                ORDER BY m.created_at ASC
                    LIMIT $2
                OFFSET $3
            `;

      const result = await pgPool.query(query, [roomId, limit, offset]);

      console.log('✅ Messages retrieved:', result.rows.length);
      return result.rows;
    } catch (error) {
      console.error('❌ Error getting messages:', error);
      throw error;
    }
  }

  // Get room messages with pagination
  async getRoomMessagesPaginated(
    roomId: string,
    paginationParams: PaginationParams,
    filter?: MessageFilter
  ): Promise<PaginatedResponse<any>> {
    const client = await pgPool.connect();

    try {
      // Query to count total
      let countQuery = `
                SELECT COUNT(*) as total
                FROM messages m
                WHERE m.room_id = $1
            `;

      // Main query for data
      let query = `
                SELECT m.*,
                       u.username,
                       u.email,
                       u.avatar_url
                FROM messages m
                         JOIN users u ON m.user_id = u.id
                WHERE m.room_id = $1
            `;

      const values: any[] = [roomId];
      const countValues: any[] = [roomId];
      let paramCount = 2;

      // Apply filters
      const filterConditions = this.buildMessageFilterConditions(filter, paramCount);
      if (filterConditions.conditions) {
        query += filterConditions.conditions;
        countQuery += filterConditions.conditions;
        values.push(...filterConditions.values);
        countValues.push(...filterConditions.values);
        paramCount += filterConditions.values.length;
      }

      // Add sorting and pagination to main query
      query += ` ORDER BY m.created_at DESC
        LIMIT $${paramCount} OFFSET $${paramCount + 1}`;

      values.push(paginationParams.limit, paginationParams.offset);

      // Execute both queries in parallel
      const [countResult, dataResult] = await Promise.all([
        client.query(countQuery, countValues),
        client.query(query, values),
      ]);

      const total = parseInt(countResult.rows[0].total);

      return buildPaginatedResponse(dataResult.rows, total, paginationParams);
    } finally {
      client.release();
    }
  }

  // Edit a message
  async editMessage(messageId: string, userId: string, newContent: string): Promise<any> {
    try {
      console.log('✏️ Editing message:', { messageId, userId, newContent });

      // Check if user owns the message
      const messageCheck = await pgPool.query(
        'SELECT user_id, room_id FROM messages WHERE id = $1',
        [messageId]
      );

      if (messageCheck.rowCount === 0) {
        throw new Error('Message not found');
      }

      const message = messageCheck.rows[0];

      if (message.user_id !== userId) {
        throw new Error('You can only edit your own messages');
      }

      // Update message
      const updateResult = await pgPool.query(
        `UPDATE messages
                 SET content = $1,
                     updated_at = NOW()
                 WHERE id = $2 RETURNING *`,
        [newContent, messageId]
      );

      if (updateResult.rowCount === 0) {
        throw new Error('Error editing message');
      }

      const updatedMessage = updateResult.rows[0];

      // Get complete message with user information
      const fullMessageResult = await pgPool.query(
        `SELECT m.*,
                        u.username,
                        u.email,
                        u.avatar_url
                 FROM messages m
                          JOIN users u ON m.user_id = u.id
                 WHERE m.id = $1`,
        [messageId]
      );

      const fullMessage = fullMessageResult.rows[0];

      console.log('✅ Message edited successfully:', fullMessage);
      return fullMessage;
    } catch (error) {
      console.error('❌ Error editing message:', error);
      throw error;
    }
  }

  // Delete a message
  async deleteMessage(messageId: string, userId: string): Promise<boolean> {
    try {
      console.log('🗑️ Deleting message:', { messageId, userId });

      // Check if message exists
      const messageCheck = await pgPool.query(
        `SELECT m.user_id, m.room_id, cr.created_by
                 FROM messages m
                          JOIN chat_rooms cr ON m.room_id = cr.id
                 WHERE m.id = $1`,
        [messageId]
      );

      if (messageCheck.rowCount === 0) {
        throw new Error('Message not found');
      }

      const message = messageCheck.rows[0];

      // Check permissions: user can delete their own messages
      // or be the room creator
      if (message.user_id !== userId && message.created_by !== userId) {
        throw new Error('You can only delete your own messages or be the room creator');
      }

      // Delete message
      const deleteResult = await pgPool.query('DELETE FROM messages WHERE id = $1 RETURNING id', [
        messageId,
      ]);

      if (deleteResult.rowCount === 0) {
        throw new Error('Error deleting message');
      }

      console.log('✅ Message deleted successfully');
      return true;
    } catch (error) {
      console.error('❌ Error deleting message:', error);
      throw error;
    }
  }

  // Check message permissions
  async checkMessageAccess(messageId: string, userId: string): Promise<boolean> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        `SELECT m.workspace_id, wm.user_id
                 FROM messages m
                          JOIN workspace_members wm ON m.workspace_id = wm.workspace_id
                 WHERE m.id = $1
                   AND wm.user_id = $2`,
        [messageId, userId]
      );

      return result.rows.length > 0;
    } finally {
      client.release();
    }
  }

  // Handle typing indicator
  async handleTypingIndicator(data: {
    workspaceId: string;
    roomId: string;
    userId: string;
    username: string;
    isTyping: boolean;
  }): Promise<void> {
    try {
      console.log('⌨️ Typing indicator:', data);

      // Check if user is a room member
      const memberCheck = await pgPool.query(
        'SELECT 1 FROM chat_rooms WHERE id = $1 AND $2 = ANY(members)',
        [data.roomId, data.userId]
      );

      if (memberCheck.rowCount === 0) {
        console.log('❌ User not a room member for typing indicator');
        return;
      }

      // Typing indicator is handled via WebSocket, no database storage needed
      console.log('✅ Typing indicator processed for:', data.username);
    } catch (error) {
      console.error('❌ Error processing typing indicator:', error);
    }
  }

  async getChatRoomById(roomId: string): Promise<ChatRoom | null> {
    const client = await pgPool.connect();
    try {
      const result = await client.query('SELECT * FROM chat_rooms WHERE id = $1', [roomId]);
      return result.rows[0] || null;
    } finally {
      client.release();
    }
  }

  // Check if user is a chat room member
  async getChatRoomMember(roomId: string, userId: string): Promise<boolean> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        'SELECT 1 FROM chat_rooms WHERE id = $1 AND $2 = ANY(members)',
        [roomId, userId]
      );

      return result.rowCount ? result.rowCount > 0 : false;
    } finally {
      client.release();
    }
  }

  // Get chat room members with their details
  async getChatRoomMembers(roomId: string): Promise<any[]> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        `SELECT u.id,
                        u.username,
                        u.email,
                        u.avatar_url,
                        CASE
                            WHEN cr.created_by = u.id THEN 'owner'
                            ELSE 'member'
                            END  as role,
                        'online' as status,
                        NOW()    as last_seen
                 FROM chat_rooms cr
                          JOIN users u ON u.id = ANY (cr.members)
                 WHERE cr.id = $1
                 ORDER BY CASE WHEN cr.created_by = u.id THEN 0 ELSE 1 END,
                          u.username`,
        [roomId]
      );

      return result.rows;
    } finally {
      client.release();
    }
  }

  // Utility method to build message filter conditions
  private buildMessageFilterConditions(filter?: MessageFilter, startParamCount: number = 2) {
    let conditions = '';
    const values: any[] = [];
    let paramCount = startParamCount;

    if (filter?.user_id) {
      conditions += ` AND m.user_id = $${paramCount}`;
      values.push(filter.user_id);
      paramCount++;
    }

    if (filter?.message_type && filter.message_type.length > 0) {
      conditions += ` AND m.message_type = ANY($${paramCount})`;
      values.push(filter.message_type);
      paramCount++;
    }

    if (filter?.before_date) {
      conditions += ` AND m.created_at <= $${paramCount}`;
      values.push(filter.before_date);
      paramCount++;
    }

    if (filter?.after_date) {
      conditions += ` AND m.created_at >= $${paramCount}`;
      values.push(filter.after_date);
      paramCount++;
    }

    return { conditions, values };
  }

  // Cache management
  private async cacheMessage(message: ChatMessage): Promise<void> {
    try {
      await redisClient.setex(`message:${message.id}`, 1800, JSON.stringify(message)); // 30 minutes
    } catch (error) {
      console.warn('Failed to cache message:', error);
    }
  }
}

export default new ChatService();
