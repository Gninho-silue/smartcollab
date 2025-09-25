import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { appConfig } from '../config/app';
import authService from './authService';
import chatService from './chatService';
import workspaceService from './workspaceService';
import notificationService from './notificationService';
import { pgPool } from '../config/database';
import { SocketUser, TypingIndicator } from '../types/websocket';

interface AuthenticatedSocket extends Socket {
  data: {
    user: {
      id: string;
      username: string;
      email: string;
    };
    isAuthenticated: boolean;
  };
}

class WebSocketService {
  private readonly io: SocketIOServer;
  private readonly connectedUsers: Map<string, SocketUser> = new Map();
  private readonly workspaceRooms: Map<string, Set<string>> = new Map();
  private readonly typingTimers: Map<string, NodeJS.Timeout> = new Map();
  private readonly rateLimitMap: Map<string, number[]> = new Map();

  constructor(server: HTTPServer) {
    this.io = new SocketIOServer(server, {
      cors: appConfig.websocket.cors,
      transports: ['websocket', 'polling'],
      pingTimeout: appConfig.websocket.pingTimeout,
      pingInterval: appConfig.websocket.pingInterval,
      upgradeTimeout: appConfig.websocket.upgradeTimeout,
      maxHttpBufferSize: appConfig.websocket.maxHttpBufferSize,
      perMessageDeflate: appConfig.websocket.perMessageDeflate,
    });

    this.setupMiddleware();
    this.setupEventHandlers();
    this.startCleanupInterval();

    console.log('🔌 WebSocket Service initialized');
  }

  public emitToWorkspace(workspaceId: string, event: string, data: any): void {
    this.io.to(`workspace:${workspaceId}`).emit(event, data);
  }

  public emitToChatRoom(roomId: string, event: string, data: any): void {
    this.io.to(`chat_room:${roomId}`).emit(event, data);
  }

  public emitToUser(userId: string, event: string, data: any): void {
    const user = Array.from(this.connectedUsers.values()).find(user => user.id === userId);
    if (user) {
      this.io.to(user.socketId).emit(event, data);
    }
  }

  public getConnectedUsersCount(): number {
    return Array.from(this.connectedUsers.values()).filter(user => user.id !== 'anonymous').length;
  }

  public getWorkspaceUsersCount(workspaceId: string): number {
    return this.workspaceRooms.get(workspaceId)?.size || 0;
  }

  public sendNotificationToUser(userId: string, notification: any): void {
    this.emitToUser(userId, 'new_notification', {
      notification,
      timestamp: new Date(),
    });
  }

  public sendNotificationToWorkspace(workspaceId: string, notification: any): void {
    this.emitToWorkspace(workspaceId, 'workspace_notification', {
      notification,
      timestamp: new Date(),
    });
  }

  public getIO(): SocketIOServer {
    return this.io;
  }

  /**
   * Setup security and authentication middleware
   */
  private setupMiddleware(): void {
    // Rate limiting middleware
    this.io.use((socket, next) => {
      const clientIp = socket.handshake.address;
      const now = Date.now();
      const windowStart = now - 60000; // 1 minute window

      if (!this.rateLimitMap.has(clientIp)) {
        this.rateLimitMap.set(clientIp, []);
      }

      const requests = this.rateLimitMap.get(clientIp)!;
      const validRequests = requests.filter(time => time > windowStart);

      if (validRequests.length > 60) {
        console.warn(`Rate limit exceeded for IP: ${clientIp}`);
        next(new Error('Rate limit exceeded'));
        return;
      }

      validRequests.push(now);
      this.rateLimitMap.set(clientIp, validRequests);
      next();
    });

    // Authentication middleware
    this.io.use(async (socket: AuthenticatedSocket, next) => {
      try {
        // Allow initial connection without token for authentication flow
        socket.data = {
          user: { id: 'anonymous', username: 'anonymous', email: 'anonymous' },
          isAuthenticated: false,
        };
        next();
      } catch (error) {
        console.error('Middleware error:', error);
        next(new Error('Authentication failed'));
      }
    });
  }

  /**
   * Setup all event handlers
   */
  private setupEventHandlers(): void {
    this.io.on('connection', (socket: AuthenticatedSocket) => {
      console.log(`🔗 New WebSocket connection: ${socket.id}`);

      // Handle authentication first
      this.handleAuthentication(socket);

      // Basic events (no auth required)
      this.handleBasicEvents(socket);

      // Authenticated events will be set up after authentication
    });
  }

  /**
   * Handle authentication events
   */
  private handleAuthentication(socket: AuthenticatedSocket): void {
    socket.on('authenticate', async (data: { token: string }) => {
      try {
        const payload = authService.verifyToken(data.token);
        if (!payload) {
          socket.emit('auth_error', { error: 'Invalid or expired token' });
          return;
        }

        // Update socket data
        socket.data = {
          user: {
            id: payload.userId,
            username: payload.username,
            email: payload.email,
          },
          isAuthenticated: true,
        };

        console.log(`✅ User authenticated: ${payload.username} (${payload.userId})`);

        // Set up authenticated event handlers
        this.handleConnection(socket);
        this.handleDisconnection(socket);
        this.handleChatEvents(socket);
        this.handleWorkspaceEvents(socket);
        this.handleTypingEvents(socket);
        this.handleNotificationEvents(socket);
        this.handleDocumentEvents(socket);

        // Emit authentication confirmation
        socket.emit('authenticated', {
          userId: payload.userId,
          username: payload.username,
          timestamp: new Date(),
        });
      } catch (error) {
        console.error('Authentication error:', error);
        socket.emit('auth_error', { error: 'Authentication failed' });
      }
    });
  }

  /**
   * Handle authenticated connection
   */
  private handleConnection(socket: AuthenticatedSocket): void {
    if (!socket.data.isAuthenticated) {
      return;
    }

    const user: SocketUser = {
      id: socket.data.user.id,
      username: socket.data.user.username,
      socketId: socket.id,
      status: 'online',
      lastActivity: new Date(),
      joinedAt: new Date(),
    };

    this.connectedUsers.set(socket.id, user);

    socket.emit('connected', {
      userId: user.id,
      username: user.username,
      timestamp: new Date(),
    });

    this.broadcastUserList();
  }

  /**
   * Handle disconnection with proper cleanup
   */
  private handleDisconnection(socket: AuthenticatedSocket): void {
    socket.on('disconnect', reason => {
      console.log(`🔌 WebSocket disconnected: ${socket.id}, reason: ${reason}`);

      const user = this.connectedUsers.get(socket.id);
      if (user) {
        console.log(`User disconnected: ${user.username} (${user.id})`);

        // Clean up workspace room
        if (user.workspaceId) {
          this.leaveWorkspace(socket.id, user.workspaceId);
        }

        // Clean up chat room
        if (user.roomId) {
          this.leaveChatRoom(socket.id, user.roomId);
        }

        // Clean up typing timers
        this.cleanupUserTimers(socket.id);

        this.connectedUsers.delete(socket.id);
        this.broadcastUserList();
      }
    });
  }

  /**
   * Handle all chat-related events
   */
  private handleChatEvents(socket: AuthenticatedSocket): void {
    if (!this.requireAuth(socket)) {
      return;
    }

    // Join chat room
    socket.on('join_chat_room', async (data: { workspaceId: string; roomId: string }) => {
      try {
        const user = this.connectedUsers.get(socket.id);
        if (!user) {
          return;
        }

        // Verify room access
        const memberCheck = await pgPool.query(
          'SELECT 1 FROM chat_rooms WHERE id = $1 AND $2 = ANY(members)',
          [data.roomId, user.id]
        );

        if (memberCheck.rowCount === 0) {
          socket.emit('chat_room_error', { error: 'Access denied to chat room' });
          return;
        }

        // Join rooms
        socket.join(`chat_room:${data.roomId}`);
        socket.join(`workspace:${data.workspaceId}`);

        // Update user info
        user.roomId = data.roomId;
        user.workspaceId = data.workspaceId;
        user.lastActivity = new Date();

        console.log(`✅ User ${user.username} joined chat room: ${data.roomId}`);

        // Notify others
        socket.to(`chat_room:${data.roomId}`).emit('user_joined_room', {
          userId: user.id,
          username: user.username,
          timestamp: new Date(),
        });

        socket.emit('chat_room_joined', { workspaceId: data.workspaceId, roomId: data.roomId });
      } catch (error) {
        console.error('❌ Error joining chat room:', error);
        socket.emit('chat_room_error', { error: 'Failed to join chat room' });
      }
    });

    // Leave chat room
    socket.on('leave_chat_room', (data: { roomId: string }) => {
      this.leaveChatRoom(socket.id, data.roomId);
    });

    // Message sent via WebSocket
    socket.on(
      'message_sent',
      async (data: {
        workspaceId: string;
        roomId: string;
        messageId: string;
        replyTo?: string;
      }) => {
        try {
          const user = this.connectedUsers.get(socket.id);
          if (!user) {
            return;
          }

          console.log('📤 Message sent event received:', data);

          const message = await chatService.getMessageById(data.messageId);
          if (!message) {
            console.log('❌ Message not found:', data.messageId);
            return;
          }

          // Broadcast to room
          const eventData = {
            message: {
              ...message,
              username: user.username,
            },
          };

          console.log('📡 Broadcasting message to room:', data.roomId);
          this.io.to(`chat_room:${data.roomId}`).emit('new_message', eventData);

          // Handle mentions
          await this.handleMentions(message, data.workspaceId, data.roomId);
        } catch (error) {
          console.error('❌ Error handling message_sent:', error);
        }
      }
    );

    // Message edited
    socket.on(
      'message_edited',
      async (data: {
        workspaceId: string;
        roomId: string;
        messageId: string;
        newContent: string;
      }) => {
        try {
          const user = this.connectedUsers.get(socket.id);
          if (!user) {
            return;
          }

          console.log('✏️ Message edited event received:', data);

          this.io.to(`chat_room:${data.roomId}`).emit('message_edited', {
            messageId: data.messageId,
            newContent: data.newContent,
            editedBy: user.id,
            timestamp: new Date(),
          });
        } catch (error) {
          console.error('❌ Error handling message_edited:', error);
        }
      }
    );

    // Message deleted
    socket.on(
      'message_deleted',
      async (data: { workspaceId: string; roomId: string; messageId: string }) => {
        try {
          const user = this.connectedUsers.get(socket.id);
          if (!user) {
            return;
          }

          console.log('🗑️ Message deleted event received:', data);

          this.io.to(`chat_room:${data.roomId}`).emit('message_deleted', {
            messageId: data.messageId,
            deletedBy: user.id,
            timestamp: new Date(),
          });
        } catch (error) {
          console.error('❌ Error handling message_deleted:', error);
        }
      }
    );

    // Typing indicator
    socket.on(
      'typing_indicator',
      async (data: {
        workspaceId: string;
        roomId: string;
        userId: string;
        username: string;
        isTyping: boolean;
      }) => {
        try {
          console.log('⌨️ Typing indicator received:', data);

          this.io.to(`chat_room:${data.roomId}`).emit('typing_indicator', {
            userId: data.userId,
            username: data.username,
            isTyping: data.isTyping,
            timestamp: new Date(),
          });
        } catch (error) {
          console.error('❌ Error handling typing_indicator:', error);
        }
      }
    );

    // Get chat history
    socket.on(
      'get_chat_history',
      async (data: { workspaceId: string; roomId: string; limit?: number }) => {
        try {
          const user = this.connectedUsers.get(socket.id);
          if (!user) {
            return;
          }

          const messages = await chatService.getRoomMessages(data.roomId, data.limit || 50);
          console.log('📚 Sending chat history:', messages.length, 'messages');
          socket.emit('chat_history', { messages });
        } catch (error) {
          console.error('❌ Error getting chat history:', error);
          socket.emit('chat_room_error', { error: 'Failed to get chat history' });
        }
      }
    );

    // Send message (legacy compatibility)
    socket.on(
      'send_message',
      async (data: { content: string; workspaceId: string; roomId?: string; replyTo?: string }) => {
        try {
          const user = this.connectedUsers.get(socket.id);
          if (!user) {
            return;
          }

          console.log('📤 Processing message from user:', user.username, 'in room:', data.roomId);

          const message = await chatService.createMessage({
            content: data.content,
            workspace_id: data.workspaceId,
            user_id: user.id,
            reply_to: data.replyTo,
            message_type: 'text',
          });

          console.log('✅ Message created:', message.id);

          const eventData = {
            ...message,
            username: user.username,
            timestamp: new Date(),
          };

          if (data.roomId) {
            console.log('📡 Emitting to chat room:', `chat_room:${data.roomId}`);
            this.io.to(`chat_room:${data.roomId}`).emit('new_message', eventData);
            this.io.to(`workspace:${data.workspaceId}`).emit('new_message', eventData);
          } else {
            console.log('📡 Emitting to workspace:', `workspace:${data.workspaceId}`);
            this.io.to(`workspace:${data.workspaceId}`).emit('new_message', eventData);
          }

          await this.handleMentions(message, data.workspaceId, data.roomId);
        } catch (error) {
          console.error('❌ Error sending message:', error);
          socket.emit('chat_room_error', { error: 'Failed to send message' });
        }
      }
    );

    // Edit message
    socket.on('edit_message', async (data: { messageId: string; content: string }) => {
      try {
        const user = this.connectedUsers.get(socket.id);
        if (!user) {
          return;
        }

        const message = await chatService.updateMessage(data.messageId, user.id, {
          content: data.content,
        });

        const eventData = {
          ...message,
          username: user.username,
          timestamp: new Date(),
        };

        if (user.roomId) {
          this.io.to(`chat_room:${user.roomId}`).emit('message_edited', eventData);
        } else if (user.workspaceId) {
          this.io.to(`workspace:${user.workspaceId}`).emit('message_edited', eventData);
        }
      } catch (error) {
        socket.emit('chat_room_error', { error: 'Failed to edit message' });
      }
    });

    // Delete message
    socket.on('delete_message', async (data: { messageId: string }) => {
      try {
        const user = this.connectedUsers.get(socket.id);
        if (!user) {
          return;
        }

        await chatService.deleteMessage(data.messageId, user.id);

        const eventData = {
          messageId: data.messageId,
          deletedBy: user.id,
          timestamp: new Date(),
        };

        if (user.roomId) {
          this.io.to(`chat_room:${user.roomId}`).emit('message_deleted', eventData);
        } else if (user.workspaceId) {
          this.io.to(`workspace:${user.workspaceId}`).emit('message_deleted', eventData);
        }
      } catch (error) {
        socket.emit('chat_room_error', { error: 'Failed to delete message' });
      }
    });

    // Message reactions
    this.setupReactionEvents(socket);
    this.setupFileEvents(socket);
    this.setupStatusEvents(socket);
  }

  // === UTILITY METHODS ===

  /**
   * Setup reaction events
   */
  private setupReactionEvents(socket: AuthenticatedSocket): void {
    socket.on(
      'add_reaction',
      async (data: { messageId: string; emoji: string; workspaceId: string; roomId?: string }) => {
        try {
          const user = this.connectedUsers.get(socket.id);
          if (!user) {
            return;
          }

          console.log('😊 Add reaction event received:', data);

          const eventData = {
            messageId: data.messageId,
            emoji: data.emoji,
            userId: user.id,
            username: user.username,
            timestamp: new Date(),
          };

          const targetRoom = data.roomId
            ? `chat_room:${data.roomId}`
            : `workspace:${data.workspaceId}`;
          this.io.to(targetRoom).emit('reaction_added', eventData);
        } catch (error) {
          console.error('❌ Error handling add_reaction:', error);
        }
      }
    );

    socket.on(
      'remove_reaction',
      async (data: { messageId: string; emoji: string; workspaceId: string; roomId?: string }) => {
        try {
          const user = this.connectedUsers.get(socket.id);
          if (!user) {
            return;
          }

          console.log('🗑️ Remove reaction event received:', data);

          const eventData = {
            messageId: data.messageId,
            emoji: data.emoji,
            userId: user.id,
            username: user.username,
            timestamp: new Date(),
          };

          const targetRoom = data.roomId
            ? `chat_room:${data.roomId}`
            : `workspace:${data.workspaceId}`;
          this.io.to(targetRoom).emit('reaction_removed', eventData);
        } catch (error) {
          console.error('❌ Error handling remove_reaction:', error);
        }
      }
    );
  }

  /**
   * Setup file events
   */
  private setupFileEvents(socket: AuthenticatedSocket): void {
    socket.on(
      'file_uploaded',
      async (data: { messageId: string; file: any; workspaceId: string; roomId?: string }) => {
        try {
          const user = this.connectedUsers.get(socket.id);
          if (!user) {
            return;
          }

          console.log('📎 File uploaded event received:', data);

          const eventData = {
            messageId: data.messageId,
            file: data.file,
            userId: user.id,
            username: user.username,
            timestamp: new Date(),
          };

          const targetRoom = data.roomId
            ? `chat_room:${data.roomId}`
            : `workspace:${data.workspaceId}`;
          this.io.to(targetRoom).emit('file_added', eventData);
        } catch (error) {
          console.error('❌ Error handling file_uploaded:', error);
        }
      }
    );

    socket.on(
      'file_deleted',
      async (data: { fileId: string; messageId: string; workspaceId: string; roomId?: string }) => {
        try {
          const user = this.connectedUsers.get(socket.id);
          if (!user) {
            return;
          }

          console.log('🗑️ File deleted event received:', data);

          const eventData = {
            fileId: data.fileId,
            messageId: data.messageId,
            userId: user.id,
            username: user.username,
            timestamp: new Date(),
          };

          const targetRoom = data.roomId
            ? `chat_room:${data.roomId}`
            : `workspace:${data.workspaceId}`;
          this.io.to(targetRoom).emit('file_deleted', eventData);
        } catch (error) {
          console.error('❌ Error handling file_deleted:', error);
        }
      }
    );
  }

  /**
   * Setup status events
   */
  private setupStatusEvents(socket: AuthenticatedSocket): void {
    socket.on(
      'status_update',
      async (data: { status: string; customStatus?: string; workspaceId: string }) => {
        try {
          const user = this.connectedUsers.get(socket.id);
          if (!user) {
            return;
          }

          console.log('🔄 Status update event received:', data);

          user.status = data.status as 'online' | 'away' | 'focus';
          user.lastActivity = new Date();

          this.io.to(`workspace:${data.workspaceId}`).emit('user_status_changed', {
            userId: user.id,
            username: user.username,
            status: data.status,
            customStatus: data.customStatus,
            timestamp: new Date(),
          });
        } catch (error) {
          console.error('❌ Error handling status_update:', error);
        }
      }
    );

    socket.on('activity_update', async (data: { workspaceId: string }) => {
      try {
        const user = this.connectedUsers.get(socket.id);
        if (!user) {
          return;
        }

        user.lastActivity = new Date();

        this.io.to(`workspace:${data.workspaceId}`).emit('user_activity_updated', {
          userId: user.id,
          username: user.username,
          lastActivity: user.lastActivity,
          timestamp: new Date(),
        });
      } catch (error) {
        console.error('❌ Error handling activity_update:', error);
      }
    });
  }

  /**
   * Handle workspace events
   */
  private handleWorkspaceEvents(socket: AuthenticatedSocket): void {
    if (!this.requireAuth(socket)) {
      return;
    }

    socket.on('join_workspace', async (data: { workspaceId: string }) => {
      try {
        const user = this.connectedUsers.get(socket.id);
        if (!user) {
          return;
        }

        // Check workspace access
        const member = await workspaceService.getWorkspaceMember(data.workspaceId, user.id);
        if (!member) {
          socket.emit('workspace_error', { error: 'Access denied to workspace' });
          return;
        }

        // Join workspace room
        socket.join(`workspace:${data.workspaceId}`);
        user.workspaceId = data.workspaceId;

        // Track workspace users
        if (!this.workspaceRooms.has(data.workspaceId)) {
          this.workspaceRooms.set(data.workspaceId, new Set());
        }
        this.workspaceRooms.get(data.workspaceId)!.add(socket.id);

        // Notify others
        socket.to(`workspace:${data.workspaceId}`).emit('user_joined_workspace', {
          userId: user.id,
          username: user.username,
          timestamp: new Date(),
        });

        socket.emit('workspace_joined', { workspaceId: data.workspaceId });
        this.broadcastWorkspaceUserList(data.workspaceId);
      } catch (error) {
        console.error('❌ Error joining workspace:', error);
        socket.emit('workspace_error', { error: 'Failed to join workspace' });
      }
    });

    socket.on('leave_workspace', (data: { workspaceId: string }) => {
      this.leaveWorkspace(socket.id, data.workspaceId);
    });
  }

  /**
   * Handle typing events with proper cleanup
   */
  private handleTypingEvents(socket: AuthenticatedSocket): void {
    if (!this.requireAuth(socket)) {
      return;
    }

    socket.on('typing_start', (data: { workspaceId: string; roomId?: string }) => {
      const user = this.connectedUsers.get(socket.id);
      if (!user) {
        return;
      }

      const typingKey = `${socket.id}:${data.roomId || data.workspaceId}`;

      // Clear existing timer
      if (this.typingTimers.has(typingKey)) {
        clearTimeout(this.typingTimers.get(typingKey));
      }

      const typingData: TypingIndicator = {
        userId: user.id,
        username: user.username,
        workspaceId: data.workspaceId,
        roomId: data.roomId,
        isTyping: true,
      };

      const targetRoom = data.roomId ? `chat_room:${data.roomId}` : `workspace:${data.workspaceId}`;
      socket.to(targetRoom).emit('user_typing', typingData);

      // Auto-stop typing after 3 seconds
      const timer = setTimeout(() => {
        socket.to(targetRoom).emit('user_typing', { ...typingData, isTyping: false });
        this.typingTimers.delete(typingKey);
      }, 3000);

      this.typingTimers.set(typingKey, timer);
      user.lastActivity = new Date();
    });

    socket.on('typing_stop', (data: { workspaceId: string; roomId?: string }) => {
      const user = this.connectedUsers.get(socket.id);
      if (!user) {
        return;
      }

      const typingKey = `${socket.id}:${data.roomId || data.workspaceId}`;

      // Clear timer
      if (this.typingTimers.has(typingKey)) {
        clearTimeout(this.typingTimers.get(typingKey));
        this.typingTimers.delete(typingKey);
      }

      const typingData: TypingIndicator = {
        userId: user.id,
        username: user.username,
        workspaceId: data.workspaceId,
        roomId: data.roomId,
        isTyping: false,
      };

      const targetRoom = data.roomId ? `chat_room:${data.roomId}` : `workspace:${data.workspaceId}`;
      socket.to(targetRoom).emit('user_typing', typingData);
    });
  }

  /**
   * Handle notification events
   */
  private handleNotificationEvents(socket: AuthenticatedSocket): void {
    if (!this.requireAuth(socket)) {
      return;
    }

    socket.on('request_notifications', async data => {
      try {
        const { userId, workspaceId } = data;
        const notifications = await notificationService.getUserNotifications(userId, {
          workspaceId,
          unreadOnly: true,
          limit: 10,
        });

        socket.emit('notifications_update', {
          notifications,
          timestamp: new Date(),
        });
      } catch (error) {
        console.error('Error fetching notifications:', error);
        socket.emit('notification_error', {
          error: 'Failed to fetch notifications',
          timestamp: new Date(),
        });
      }
    });

    socket.on('mark_notification_read', async data => {
      try {
        const { notificationId, userId } = data;
        const success = await notificationService.markAsRead(notificationId, userId);

        if (success) {
          socket.emit('notification_marked_read', {
            notificationId,
            timestamp: new Date(),
          });
        }
      } catch (error) {
        console.error('Error marking notification as read:', error);
        socket.emit('notification_error', {
          error: 'Failed to mark notification as read',
          timestamp: new Date(),
        });
      }
    });

    socket.on('update_notification_preferences', async data => {
      try {
        const { userId, preferences } = data;
        const updatedPreferences = await notificationService.updateNotificationPreferences(
          userId,
          preferences
        );

        socket.emit('preferences_updated', {
          preferences: updatedPreferences,
          timestamp: new Date(),
        });
      } catch (error) {
        console.error('Error updating notification preferences:', error);
        socket.emit('notification_error', {
          error: 'Failed to update preferences',
          timestamp: new Date(),
        });
      }
    });
  }

  /**
   * Handle document collaboration events
   */
  private handleDocumentEvents(socket: AuthenticatedSocket): void {
    if (!this.requireAuth(socket)) {
      return;
    }

    socket.on('join_document', async data => {
      try {
        const { documentId, workspaceId } = data;
        const userId = socket.data.user.id;

        const hasAccess = await this.checkDocumentAccess(documentId, userId);
        if (!hasAccess) {
          socket.emit('document_access_denied', {
            documentId,
            error: 'Access denied to document',
            timestamp: new Date(),
          });
          return;
        }

        socket.join(`document:${documentId}`);
        socket.join(`workspace:${workspaceId}`);

        socket.to(`document:${documentId}`).emit('user_joined_document', {
          userId,
          username: socket.data.user.username,
          timestamp: new Date(),
        });

        console.log(`User ${socket.data.user.username} joined document ${documentId}`);
      } catch (error) {
        console.error('Error joining document:', error);
        socket.emit('document_error', {
          error: 'Failed to join document',
          timestamp: new Date(),
        });
      }
    });

    socket.on('leave_document', data => {
      const { documentId, workspaceId } = data;
      const userId = socket.data.user.id;

      socket.leave(`document:${documentId}`);
      socket.leave(`workspace:${workspaceId}`);

      socket.to(`document:${documentId}`).emit('user_left_document', {
        userId,
        username: socket.data.user.username,
        timestamp: new Date(),
      });

      console.log(`User ${socket.data.user.username} left document ${documentId}`);
    });

    socket.on('document_typing', data => {
      const { documentId, isTyping } = data;
      const userId = socket.data.user.id;

      socket.to(`document:${documentId}`).emit('document_user_typing', {
        userId,
        username: socket.data.user.username,
        isTyping,
        timestamp: new Date(),
      });
    });

    socket.on('document_cursor', data => {
      const { documentId, position, selection } = data;
      const userId = socket.data.user.id;

      socket.to(`document:${documentId}`).emit('document_cursor_update', {
        userId,
        username: socket.data.user.username,
        position,
        selection,
        timestamp: new Date(),
      });
    });
  }

  /**
   * Handle basic events (no auth required)
   */
  private handleBasicEvents(socket: AuthenticatedSocket): void {
    socket.on('ping', () => {
      socket.emit('pong', { timestamp: new Date() });

      // Update activity if authenticated
      if (socket.data.isAuthenticated) {
        const user = this.connectedUsers.get(socket.id);
        if (user) {
          user.lastActivity = new Date();
        }
      }
    });
  }

  private requireAuth(socket: AuthenticatedSocket): boolean {
    if (!socket.data.isAuthenticated) {
      socket.emit('auth_required', { error: 'Authentication required for this action' });
      return false;
    }
    return true;
  }

  // === PUBLIC API METHODS ===

  private async handleMentions(message: any, workspaceId: string, roomId?: string): Promise<void> {
    try {
      const mentions = message.content.match(/@(\w+)/g);
      if (!mentions) {
        return;
      }

      const members = await workspaceService.getWorkspaceMembers(workspaceId);

      for (const mention of mentions) {
        const username = mention.substring(1);
        const mentionedUser = Array.from(this.connectedUsers.values()).find(
          u => u.username === username
        );

        if (mentionedUser) {
          this.io.to(mentionedUser.socketId).emit('mention', {
            messageId: message.id,
            content: message.content,
            mentionedBy: message.user_id,
            workspaceId,
            roomId,
            timestamp: new Date(),
          });

          // Create notification
          try {
            await notificationService.createNotification(
              mentionedUser.id,
              workspaceId,
              'info',
              `Mentioned by ${message.username}`,
              message.content.substring(0, 100)
            );
          } catch (notifError) {
            console.error('Error creating mention notification:', notifError);
          }
        }
      }
    } catch (error) {
      console.error('Failed to handle mentions:', error);
    }
  }

  private leaveWorkspace(socketId: string, workspaceId: string): void {
    const user = this.connectedUsers.get(socketId);
    if (!user) {
      return;
    }

    const socket = this.io.sockets.sockets.get(socketId);
    socket?.leave(`workspace:${workspaceId}`);

    user.workspaceId = undefined;

    const workspaceUsers = this.workspaceRooms.get(workspaceId);
    if (workspaceUsers) {
      workspaceUsers.delete(socketId);
      if (workspaceUsers.size === 0) {
        this.workspaceRooms.delete(workspaceId);
      }
    }

    this.io.to(`workspace:${workspaceId}`).emit('user_left_workspace', {
      userId: user.id,
      username: user.username,
      timestamp: new Date(),
    });

    this.broadcastWorkspaceUserList(workspaceId);
  }

  private leaveChatRoom(socketId: string, roomId: string): void {
    const user = this.connectedUsers.get(socketId);
    if (!user) {
      return;
    }

    const socket = this.io.sockets.sockets.get(socketId);
    socket?.leave(`chat_room:${roomId}`);

    user.roomId = undefined;

    this.io.to(`chat_room:${roomId}`).emit('user_left_room', {
      userId: user.id,
      username: user.username,
      timestamp: new Date(),
    });

    console.log(`👋 User ${user.username} left chat room: ${roomId}`);
  }

  private cleanupUserTimers(socketId: string): void {
    for (const [key, timer] of this.typingTimers.entries()) {
      if (key.startsWith(socketId + ':')) {
        clearTimeout(timer);
        this.typingTimers.delete(key);
      }
    }
  }

  private broadcastUserList(): void {
    const users = Array.from(this.connectedUsers.values())
      .filter(user => user.id !== 'anonymous')
      .map(user => ({
        id: user.id,
        username: user.username,
        status: user.status,
        lastActivity: user.lastActivity,
      }));

    this.io.emit('users_list', { users, timestamp: new Date() });
  }

  private broadcastWorkspaceUserList(workspaceId: string): void {
    const workspaceUsers = this.workspaceRooms.get(workspaceId);
    if (!workspaceUsers) {
      return;
    }

    const users = Array.from(workspaceUsers)
      .map(socketId => this.connectedUsers.get(socketId))
      .filter(Boolean)
      .map(user => ({
        id: user!.id,
        username: user!.username,
        status: user!.status,
        lastActivity: user!.lastActivity,
      }));

    this.io.to(`workspace:${workspaceId}`).emit('workspace_users_list', {
      users,
      timestamp: new Date(),
    });
  }

  private async checkDocumentAccess(documentId: string, userId: string): Promise<boolean> {
    try {
      const { default: documentService } = await import('./documentService');
      return await documentService.checkDocumentAccess(documentId, userId);
    } catch (error) {
      console.error('Error checking document access:', error);
      return false;
    }
  }

  private startCleanupInterval(): void {
    // Clean up inactive users and rate limits every 5 minutes
    setInterval(
      () => {
        const now = new Date();
        const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);

        // Mark inactive users as away
        for (const [socketId, user] of this.connectedUsers.entries()) {
          if (user.lastActivity < fiveMinutesAgo && user.status !== 'focus') {
            if (user.status === 'online') {
              user.status = 'away';
              if (user.workspaceId) {
                this.io.to(`workspace:${user.workspaceId}`).emit('user_status_changed', {
                  userId: user.id,
                  username: user.username,
                  status: 'away',
                  timestamp: new Date(),
                });
              }
            }
          }
        }

        // Clean up rate limit map
        const oneHourAgo = now.getTime() - 60 * 60 * 1000;
        for (const [ip, requests] of this.rateLimitMap.entries()) {
          const validRequests = requests.filter(time => time > oneHourAgo);
          if (validRequests.length === 0) {
            this.rateLimitMap.delete(ip);
          } else {
            this.rateLimitMap.set(ip, validRequests);
          }
        }
      },
      5 * 60 * 1000
    );
  }
}

export default WebSocketService;
