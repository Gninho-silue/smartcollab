import { EventEmitter } from 'events';
import Bull from 'bull';
import { pgPool, redisClient } from '../config/database';
import type {
  Notification,
  NotificationFilter,
  NotificationPreferences,
  SmartNotificationContext,
} from '../types/notification';
import { v4 as uuidv4 } from 'uuid';

class NotificationService extends EventEmitter {
  private notificationQueue: Bull.Queue;
  private digestQueue: Bull.Queue;
  private defaultPreferences: Partial<NotificationPreferences>;

  constructor() {
    super();

    // Initialize Bull queues for background processing
    this.notificationQueue = new Bull('notification processing', {
      redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
      },
    });

    this.digestQueue = new Bull('digest processing', {
      redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
      },
    });

    this.defaultPreferences = {
      emailNotifications: true,
      pushNotifications: true,
      desktopNotifications: true,
      aiInsights: true,
      taskReminders: true,
      collaborationRequests: true,
      quietHours: {
        enabled: false,
        start: '22:00',
        end: '08:00',
      },
      frequency: 'immediate',
    };

    this.setupQueueProcessors();
  }

  // Create and send notification with smart timing
  async createNotification(
    userId: string,
    workspaceId: string,
    type: Notification['type'],
    title: string,
    content: string,
    options: {
      priority?: Notification['priority'];
      actionRequired?: boolean;
      actionUrl?: string;
      metadata?: any;
      expiresAt?: Date;
    } = {}
  ): Promise<string> {
    try {
      const notificationId = uuidv4();
      const now = new Date();

      const notification: Notification = {
        id: notificationId,
        userId,
        workspaceId,
        type: 'info',
        title,
        content,
        priority: options.priority || 'medium',
        read: false,
        actionRequired: options.actionRequired || false,
        actionUrl: options.actionUrl,
        metadata: options.metadata || {},
        createdAt: now,
        expiresAt: options.expiresAt,
      };

      // Store notification in database
      await this.storeNotification(notification);

      // Get user preferences and context
      const preferences = await this.getUserPreferences(userId);
      const context = await this.getSmartNotificationContext(userId, workspaceId);

      // Determine optimal delivery timing
      const deliveryTiming = this.calculateOptimalTiming(notification, preferences, context);

      // Queue for delivery
      if (deliveryTiming.immediate) {
        await this.notificationQueue.add(
          'send-notification',
          {
            notification,
            context,
          },
          {
            priority: this.getPriorityWeight(notification.priority),
            attempts: 3,
            backoff: {
              type: 'exponential',
              delay: 2000,
            },
          }
        );
      } else {
        await this.notificationQueue.add(
          'send-notification',
          {
            notification,
            context,
          },
          {
            delay: deliveryTiming.delay,
            priority: this.getPriorityWeight(notification.priority),
            attempts: 3,
          }
        );
      }

      // Emit real-time event for connected users
      this.emit('notification-created', {
        userId,
        workspaceId,
        notification: {
          id: notificationId,
          type,
          title,
          priority: notification.priority,
          createdAt: now,
        },
      });

      return notificationId;
    } catch (error) {
      console.error('Error creating notification:', error);
      throw error;
    }
  }

  // Get user notification preferences
  async getUserPreferences(userId: string): Promise<NotificationPreferences> {
    try {
      // Try to get from Redis cache first
      const cacheKey = `preferences:${userId}`;
      const cached = await redisClient.get(cacheKey);

      if (cached) {
        return JSON.parse(cached as string);
      }

      // Get from database
      const query = `SELECT preferences
                           FROM users
                           WHERE id = $1`;
      const result = await pgPool.query(query, [userId]);

      if (result.rows.length > 0 && result.rows[0].preferences) {
        const preferences = { ...this.defaultPreferences, ...result.rows[0].preferences };

        // Cache for 1 hour
        await redisClient.setex(cacheKey, 3600, JSON.stringify(preferences));
        return preferences as NotificationPreferences;
      }

      return this.defaultPreferences as NotificationPreferences;
    } catch (error) {
      console.error('Error getting user preferences:', error);
      return this.defaultPreferences as NotificationPreferences;
    }
  }

  // Update notification preferences
  async updateNotificationPreferences(userId: string, preferences: any): Promise<any> {
    try {
      const cacheKey = `preferences:${userId}`;
      // Update in database (placeholder - implement actual update logic)
      await redisClient.setex(cacheKey, 3600, JSON.stringify(preferences));
      return preferences;
    } catch (error) {
      console.error('Error updating preferences:', error);
      throw error;
    }
  }

  // Get notification history
  async getNotificationHistory(
    userId: string,
    options: {
      workspaceId?: string;
      page: number;
      limit: number;
      type?: string;
    }
  ): Promise<any> {
    try {
      const { workspaceId, page, limit, type } = options;
      const offset = (page - 1) * limit;

      const result = await this.getUserNotifications(userId, {
        workspaceId,
        limit,
        offset,
      });

      return {
        notifications: result.notifications,
        pagination: {
          page,
          limit,
          total: result.total,
          totalPages: Math.ceil(result.total / limit),
        },
      };
    } catch (error) {
      console.error('Error getting notification history:', error);
      throw error;
    }
  }

  // Send push notification (WebSocket)
  async sendPushNotification(notification: Notification) {
    try {
      this.emit('push-notification', {
        userId: notification.userId,
        data: {
          id: notification.id,
          title: notification.title,
          content: notification.content,
          type: notification.type,
          priority: notification.priority,
          actionRequired: notification.actionRequired,
          actionUrl: notification.actionUrl,
        },
      });
    } catch (error) {
      console.error('Error sending push notification:', error);
    }
  }

  // Send push notification with custom data (for controller)
  async sendCustomPushNotification(
    userId: string,
    title: string,
    content: string,
    data?: any,
    priority: string = 'normal'
  ) {
    try {
      this.emit('push-notification', {
        userId,
        data: {
          id: uuidv4(),
          title,
          content,
          type: 'info',
          priority: priority as any,
          actionRequired: false,
          actionUrl: undefined,
          ...data,
        },
      });
      return { success: true, message: 'Push notification sent' };
    } catch (error) {
      console.error('Error sending custom push notification:', error);
      throw error;
    }
  }

  // Generate daily digest
  async generateDailyDigest(userId: string, workspaceId: string) {
    try {
      const digestData = await this.collectDigestData(userId, workspaceId);

      if (digestData.notifications.length === 0) {
        return { success: false, message: 'No notifications to digest' };
      }

      const digestNotification: Omit<Notification, 'id'> = {
        userId,
        workspaceId,
        type: 'info',
        title: 'Daily Activity Summary',
        content: this.generateDigestMessage(digestData),
        priority: 'low',
        read: false,
        actionRequired: false,
        metadata: { digest: true, data: digestData },
        createdAt: new Date(),
      };

      const notificationId = await this.createNotification(
        userId,
        workspaceId,
        digestNotification.type,
        digestNotification.title,
        digestNotification.content,
        {
          priority: digestNotification.priority,
          metadata: digestNotification.metadata,
        }
      );

      return { success: true, notificationId, data: digestData };
    } catch (error) {
      console.error('Error generating daily digest:', error);
      throw error;
    }
  }

  // Get user notifications
  async getUserNotifications(
    userId: string,
    options: {
      workspaceId?: string;
      unreadOnly?: boolean;
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<{ notifications: Notification[]; total: number }> {
    try {
      let whereClause = 'WHERE user_id = $1';
      const params: any[] = [userId];
      let paramCount = 1;

      if (options.workspaceId) {
        whereClause += ` AND workspace_id = $${++paramCount}`;
        params.push(options.workspaceId);
      }

      if (options.unreadOnly) {
        whereClause += ` AND read = false`;
      }

      whereClause += ` AND (expires_at IS NULL OR expires_at > NOW())`;

      // Get total count
      const countQuery = `SELECT COUNT(*) as total
                                FROM notifications ${whereClause}`;
      const countResult = await pgPool.query(countQuery, params);
      const total = parseInt(countResult.rows[0].total);

      // Get notifications
      const limit = options.limit || 50;
      const offset = options.offset || 0;

      const notificationsQuery = `
                SELECT *
                FROM notifications ${whereClause}
                ORDER BY priority = 'urgent' DESC, priority = 'high' DESC, created_at DESC LIMIT $${++paramCount}
                OFFSET $${++paramCount}
            `;
      params.push(limit, offset);

      const result = await pgPool.query(notificationsQuery, params);

      const notifications = result.rows.map(row => ({
        id: row.id,
        userId: row.user_id,
        workspaceId: row.workspace_id,
        type: row.type,
        title: row.title,
        content: row.content,
        priority: row.priority,
        read: row.read,
        actionRequired: row.action_required,
        actionUrl: row.action_url,
        metadata: row.metadata,
        createdAt: row.created_at,
        expiresAt: row.expires_at,
      }));

      return { notifications, total };
    } catch (error) {
      console.error('Error getting user notifications:', error);
      return { notifications: [], total: 0 };
    }
  }

  // Mark notification as read
  async markAsRead(notificationId: string, userId: string): Promise<boolean> {
    try {
      const updateQuery = `
                UPDATE notifications
                SET read     = true,
                    metadata = metadata || '{"read_at": "${new Date().toISOString()}"}'
                WHERE id = $1
                  AND user_id = $2
            `;
      const result = await pgPool.query(updateQuery, [notificationId, userId]);

      if (result.rowCount && result.rowCount > 0) {
        this.emit('notification-read', { notificationId, userId });
        return true;
      }

      return false;
    } catch (error) {
      console.error('Error marking notification as read:', error);
      return false;
    }
  }

  // Mark all notifications as read
  async markAllAsRead(userId: string, workspaceId?: string): Promise<boolean> {
    try {
      let query = `
                UPDATE notifications
                SET read     = true,
                    metadata = metadata || '{"read_at": "${new Date().toISOString()}"}'
                WHERE user_id = $1 AND read = false
            `;
      const params = [userId];

      if (workspaceId) {
        query += ` AND workspace_id = $2`;
        params.push(workspaceId);
      }

      await pgPool.query(query, params);

      this.emit('notifications-read-all', { userId, workspaceId });
      return true;
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      return false;
    }
  }

  // Schedule daily digest
  scheduleDailyDigest(userId: string, workspaceId: string, time: string = '08:00') {
    const [hour, minute] = time.split(':').map(Number);

    this.digestQueue.add(
      'daily-digest',
      {
        userId,
        workspaceId,
      },
      {
        repeat: { cron: `${minute} ${hour} * * *` },
        removeOnComplete: 10,
        removeOnFail: 5,
      }
    );
  }

  // Cleanup expired notifications
  async cleanupExpiredNotifications() {
    try {
      const deleteQuery = `
                DELETE
                FROM notifications
                WHERE expires_at IS NOT NULL
                  AND expires_at < NOW()
            `;
      const result = await pgPool.query(deleteQuery);
      console.log(`Cleaned up ${result.rowCount} expired notifications`);
    } catch (error) {
      console.error('Error cleaning up expired notifications:', error);
    }
  }

  // Delete notification
  async deleteNotification(notificationId: string, userId: string): Promise<boolean> {
    try {
      const result = await pgPool.query(
        'DELETE FROM notifications WHERE id = $1 AND user_id = $2',
        [notificationId, userId]
      );

      return result.rowCount ? result.rowCount > 0 : false;
    } catch (error) {
      console.error('Error deleting notification:', error);
      return false;
    }
  }

  async getNotificationStats(userId: string, workspaceId?: string) {
    const query = `
            SELECT COUNT(*) as total,
                   COUNT(*)    FILTER (WHERE read = false) as unread, COUNT(*) FILTER (WHERE priority = 'urgent') as urgent
            FROM notifications
            WHERE user_id = $1 ${workspaceId ? 'AND workspace_id = $2' : ''}
        `;

    const params = workspaceId ? [userId, workspaceId] : [userId];
    const result = await pgPool.query(query, params);
    return result.rows[0];
  }

  // Create smart notification
  async createSmartNotification(userId: string, workspaceId: string, context: any) {
    try {
      // Analyze context to determine notification type and priority
      const { urgency, type, title, content } = this.analyzeContext(context);

      const notificationId = await this.createNotification(
        userId,
        workspaceId,
        type,
        title,
        content,
        {
          priority: urgency,
          actionRequired: context.actionRequired || false,
          metadata: { smart: true, context },
        }
      );

      return { notificationId, type, title, priority: urgency };
    } catch (error) {
      console.error('Error creating smart notification:', error);
      throw error;
    }
  }

  // Search notifications
  async searchNotifications(userId: string, query: string, filters: NotificationFilter = {}) {
    try {
      const searchQuery = `
                SELECT *
                FROM notifications
                WHERE user_id = $1
                  AND (
                    title ILIKE $2
                        OR content ILIKE $2
                        OR type ILIKE $2
                    )
                    ${filters.workspaceId ? 'AND workspace_id = $3' : ''} ${filters.type ? 'AND type = ANY($4)' : ''} ${filters.priority ? 'AND priority = ANY($5)' : ''} ${filters.dateFrom ? 'AND created_at >= $6' : ''} ${filters.dateTo ? 'AND created_at <= $7' : ''}
                ORDER BY created_at DESC
                    LIMIT $8
                OFFSET $9
            `;

      const searchTerm = `%${query}%`;
      const params: any[] = [userId, searchTerm];
      let paramCount = 2;

      if (filters.workspaceId) {
        params.push(filters.workspaceId);
        paramCount++;
      }

      if (filters.type) {
        params.push(filters.type);
        paramCount++;
      }

      if (filters.priority) {
        params.push(filters.priority);
        paramCount++;
      }

      if (filters.dateFrom) {
        params.push(filters.dateFrom.toISOString());
        paramCount++;
      }

      if (filters.dateTo) {
        params.push(filters.dateTo.toISOString());
        paramCount++;
      }

      params.push(filters.limit || 20, filters.offset || 0);

      const result = await pgPool.query(searchQuery, params);

      return result.rows.map(row => ({
        id: row.id,
        userId: row.user_id,
        workspaceId: row.workspace_id,
        type: row.type,
        title: row.title,
        content: row.content,
        priority: row.priority,
        read: row.read,
        actionRequired: row.action_required,
        actionUrl: row.action_url,
        metadata: row.metadata,
        createdAt: row.created_at,
        expiresAt: row.expires_at,
      }));
    } catch (error) {
      console.error('Error searching notifications:', error);
      throw error;
    }
  }

  // Cleanup
  async destroy() {
    await this.notificationQueue.close();
    await this.digestQueue.close();
  }

  // Setup queue processors
  private setupQueueProcessors() {
    // Process individual notifications
    this.notificationQueue.process('send-notification', async (job: any) => {
      const { notification, context } = job.data;
      await this.processNotification(notification, context);
    });

    // Process daily digests
    this.digestQueue.process('daily-digest', async (job: any) => {
      const { userId, workspaceId } = job.data;
      await this.generateDailyDigest(userId, workspaceId);
    });

    // Error handling
    this.notificationQueue.on('failed', (job: any, err: any) => {
      console.error('Notification job failed:', err);
    });

    this.digestQueue.on('failed', (job: any, err: any) => {
      console.error('Digest job failed:', err);
    });
  }

  // Store notification in database
  private async storeNotification(notification: Notification) {
    const insertQuery = `
            INSERT INTO notifications (id, user_id, workspace_id, type, title, content, priority,
                                       read, action_required, action_url, metadata, created_at, expires_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        `;

    await pgPool.query(insertQuery, [
      notification.id,
      notification.userId,
      notification.workspaceId,
      notification.type,
      notification.title,
      notification.content,
      notification.priority,
      notification.read,
      notification.actionRequired,
      notification.actionUrl,
      JSON.stringify(notification.metadata),
      notification.createdAt,
      notification.expiresAt,
    ]);
  }

  // Get smart notification context
  private async getSmartNotificationContext(
    userId: string,
    workspaceId: string
  ): Promise<SmartNotificationContext> {
    try {
      // Get user's current activity
      const userActivity = await this.getCurrentUserActivity(userId);

      // Check if user is in focus mode
      const currentFocus = await this.isUserInFocusMode(userId);

      // Get team activity level
      const teamActivity = await this.getTeamActivityLevel(workspaceId);

      // Calculate urgency based on recent patterns
      const urgencyLevel = await this.calculateUrgencyLevel(userId, workspaceId);

      // Get personalized timing preferences
      const personalizedTiming = await this.getPersonalizedTiming(userId);

      return {
        userActivity,
        currentFocus,
        teamActivity,
        urgencyLevel,
        personalizedTiming,
      };
    } catch (error) {
      console.error('Error getting notification context:', error);
      return {
        userActivity: null,
        currentFocus: false,
        teamActivity: null,
        urgencyLevel: 0.5,
        personalizedTiming: null,
      };
    }
  }

  // Calculate optimal timing for notification delivery
  private calculateOptimalTiming(
    notification: Notification,
    preferences: NotificationPreferences,
    context: SmartNotificationContext
  ): { immediate: boolean; delay?: number } {
    // Always send urgent notifications immediately
    if (notification.priority === 'urgent') {
      return { immediate: true };
    }

    // Check quiet hours
    if (preferences.quietHours.enabled && this.isQuietHours(preferences.quietHours)) {
      const nextActiveTime = this.getNextActiveTime(preferences.quietHours);
      return { immediate: false, delay: nextActiveTime };
    }

    // If user is in focus mode, delay non-urgent notifications
    if (context.currentFocus && notification.priority !== 'high') {
      return { immediate: false, delay: 1800000 }; // 30 minutes
    }

    // If user is inactive, send immediately
    if (!context.userActivity) {
      return { immediate: true };
    }

    // For batched delivery preference
    if (preferences.frequency === 'batched') {
      const nextBatchTime = this.getNextBatchTime();
      return { immediate: false, delay: nextBatchTime };
    }

    // Default to immediate for medium/high priority
    if (notification.priority === 'high' || notification.priority === 'medium') {
      return { immediate: true };
    }

    // Delay low priority notifications
    return { immediate: false, delay: 3600000 }; // 1 hour
  }

  // Check if current time is within quiet hours
  private isQuietHours(quietHours: { start: string; end: string }): boolean {
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();

    const [startHour, startMin] = quietHours.start.split(':').map(Number);
    const [endHour, endMin] = quietHours.end.split(':').map(Number);

    const startTime = startHour * 60 + startMin;
    const endTime = endHour * 60 + endMin;

    if (startTime < endTime) {
      return currentTime >= startTime && currentTime <= endTime;
    } else {
      // Overnight quiet hours
      return currentTime >= startTime || currentTime <= endTime;
    }
  }

  // Get next active time after quiet hours
  private getNextActiveTime(quietHours: { start: string; end: string }): number {
    const now = new Date();
    const [endHour, endMin] = quietHours.end.split(':').map(Number);

    const nextActive = new Date(now);
    nextActive.setHours(endHour, endMin, 0, 0);

    if (nextActive <= now) {
      nextActive.setDate(nextActive.getDate() + 1);
    }

    return nextActive.getTime() - now.getTime();
  }

  // Get next batch delivery time
  private getNextBatchTime(): number {
    const now = new Date();
    const nextBatch = new Date(now);

    // Batch times: 9 AM, 1 PM, 6 PM
    const batchHours = [9, 13, 18];
    const currentHour = now.getHours();

    let nextHour = batchHours.find(hour => hour > currentHour);

    if (!nextHour) {
      nextHour = batchHours[0];
      nextBatch.setDate(nextBatch.getDate() + 1);
    }

    nextBatch.setHours(nextHour, 0, 0, 0);

    return nextBatch.getTime() - now.getTime();
  }

  // Get priority weight for queue processing
  private getPriorityWeight(priority: Notification['priority']): number {
    const weights = {
      urgent: 1,
      high: 2,
      medium: 3,
      low: 4,
    };
    return weights[priority];
  }

  // Process individual notification
  private async processNotification(notification: Notification, context: SmartNotificationContext) {
    try {
      const preferences = await this.getUserPreferences(notification.userId);

      // Send via different channels based on preferences
      if (preferences.pushNotifications) {
        await this.sendPushNotification(notification);
      }

      if (preferences.emailNotifications && notification.priority === 'urgent') {
        await this.sendEmailNotification(notification);
      }

      if (preferences.desktopNotifications) {
        await this.sendDesktopNotification(notification);
      }

      // Mark as processed
      await this.markNotificationProcessed(notification.id);

      // Emit real-time update
      this.emit('notification-sent', {
        userId: notification.userId,
        workspaceId: notification.workspaceId,
        notificationId: notification.id,
      });
    } catch (error) {
      console.error('Error processing notification:', error);
      throw error;
    }
  }

  // Send email notification (placeholder - would integrate with email service)
  private async sendEmailNotification(notification: Notification) {
    // TODO: Integrate with email service (SendGrid, AWS SES, etc.)
    console.log(`Email notification sent to user ${notification.userId}: ${notification.title}`);
  }

  // Send desktop notification
  private async sendDesktopNotification(notification: Notification) {
    try {
      this.emit('desktop-notification', {
        userId: notification.userId,
        data: {
          title: notification.title,
          body: notification.content,
          icon: this.getNotificationIcon(notification.type),
          tag: notification.id,
          requireInteraction: notification.actionRequired,
        },
      });
    } catch (error) {
      console.error('Error sending desktop notification:', error);
    }
  }

  // Get notification icon based on type
  private getNotificationIcon(type: Notification['type']): string {
    const icons = {
      info: '/icons/info.png',
      warning: '/icons/warning.png',
      success: '/icons/success.png',
      error: '/icons/error.png',
      ai_insight: '/icons/ai.png',
      task_reminder: '/icons/task.png',
      collaboration_request: '/icons/collaboration.png',
    };
    return icons[type] || '/icons/default.png';
  }

  // Mark notification as processed
  private async markNotificationProcessed(notificationId: string) {
    const updateQuery = `
            UPDATE notifications
            SET metadata = metadata || '{"processed": true, "processed_at": "${new Date().toISOString()}"}'
            WHERE id = $1
        `;
    await pgPool.query(updateQuery, [notificationId]);
  }

  // Get current user activity
  private async getCurrentUserActivity(userId: string) {
    try {
      const activityKey = `activity:${userId}`;
      const activity = await redisClient.get(activityKey);
      return activity ? JSON.parse(activity as string) : null;
    } catch (error) {
      return null;
    }
  }

  // Check if user is in focus mode
  private async isUserInFocusMode(userId: string): Promise<boolean> {
    try {
      const focusKey = `focus:${userId}`;
      const focusMode = await redisClient.get(focusKey);
      return focusMode === 'true';
    } catch (error) {
      return false;
    }
  }

  // Get team activity level
  private async getTeamActivityLevel(workspaceId: string) {
    try {
      const activityKey = `team-activity:${workspaceId}`;
      const activity = await redisClient.get(activityKey);
      return activity ? JSON.parse(activity as string) : null;
    } catch (error) {
      return null;
    }
  }

  // Calculate urgency level based on patterns
  private async calculateUrgencyLevel(userId: string, workspaceId: string): Promise<number> {
    try {
      // Simple implementation - can be enhanced with ML
      const recentNotifications = await this.getRecentNotificationCount(userId);
      const userResponseTime = await this.getAverageResponseTime(userId);

      let urgencyLevel = 0.5;

      if (recentNotifications > 10) {
        urgencyLevel -= 0.2;
      }
      if (userResponseTime < 300) {
        urgencyLevel += 0.2;
      } // Fast responder

      return Math.max(0, Math.min(1, urgencyLevel));
    } catch (error) {
      return 0.5;
    }
  }

  // Get personalized timing preferences
  private async getPersonalizedTiming(userId: string) {
    try {
      const timingKey = `timing:${userId}`;
      const timing = await redisClient.get(timingKey);
      return timing ? JSON.parse(timing as string) : null;
    } catch (error) {
      return null;
    }
  }

  // Get recent notification count
  private async getRecentNotificationCount(userId: string): Promise<number> {
    const query = `
            SELECT COUNT(*) as count
            FROM notifications
            WHERE user_id = $1 AND created_at >= NOW() - INTERVAL '1 hour'
        `;
    const result = await pgPool.query(query, [userId]);
    return parseInt(result.rows[0].count);
  }

  // Get average response time
  private async getAverageResponseTime(userId: string): Promise<number> {
    // Placeholder implementation
    return 300; // 5 minutes default
  }

  // Collect data for daily digest
  private async collectDigestData(userId: string, workspaceId: string) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [notifications, activities, metrics] = await Promise.all([
      this.getNotificationsInPeriod(userId, workspaceId, yesterday, today),
      this.getActivitiesInPeriod(userId, workspaceId, yesterday, today),
      this.getMetricsForPeriod(userId, workspaceId, yesterday, today),
    ]);

    return { notifications, activities, metrics };
  }

  // Generate digest message
  private generateDigestMessage(digestData: any): string {
    const { notifications, activities, metrics } = digestData;

    return `Daily Summary:
    • ${notifications.length} notifications received
    • ${activities.length} activities completed
    • ${metrics.focusTime || 0} minutes of focus time
    • ${metrics.tasksCompleted || 0} tasks completed
    
    Keep up the great work! 🚀`;
  }

  // Helper methods for digest data collection
  private async getNotificationsInPeriod(
    userId: string,
    workspaceId: string,
    start: Date,
    end: Date
  ) {
    const query = `
            SELECT *
            FROM notifications
            WHERE user_id = $1
              AND workspace_id = $2
              AND created_at >= $3
              AND created_at < $4
            ORDER BY created_at DESC
        `;
    const result = await pgPool.query(query, [userId, workspaceId, start, end]);
    return result.rows;
  }

  private async getActivitiesInPeriod(userId: string, workspaceId: string, start: Date, end: Date) {
    const query = `
            SELECT *
            FROM activities
            WHERE user_id = $1
              AND workspace_id = $2
              AND created_at >= $3
              AND created_at < $4
            ORDER BY created_at DESC
        `;
    const result = await pgPool.query(query, [userId, workspaceId, start, end]);
    return result.rows;
  }

  private async getMetricsForPeriod(userId: string, workspaceId: string, start: Date, end: Date) {
    const dateStr = start.toISOString().split('T')[0];
    const query = `
            SELECT *
            FROM productivity_metrics
            WHERE user_id = $1
              AND workspace_id = $2
              AND metric_date = $3
        `;
    const result = await pgPool.query(query, [userId, workspaceId, dateStr]);
    return result.rows[0] || {};
  }

  // Analyze context for smart notifications
  private analyzeContext(context: any) {
    let urgency: Notification['priority'] = 'medium';
    let type: Notification['type'] = 'info';
    let title = 'Smart Notification';
    let content = 'You have a new smart notification';

    // Analyze user activity patterns
    if (context.userActivity?.intensity === 'high') {
      urgency = 'high';
    }

    // Analyze team collaboration
    if (context.teamActivity?.collaborationRequests > 5) {
      type = 'collaboration_request';
      title = 'High Collaboration Activity';
      content = 'Your team has multiple collaboration requests pending';
      urgency = 'high';
    }

    // Analyze task deadlines
    if (context.taskDeadlines?.urgent > 0) {
      type = 'task_reminder';
      title = 'Urgent Task Deadlines';
      content = `You have ${context.taskDeadlines.urgent} urgent tasks due soon`;
      urgency = 'urgent';
    }

    return { urgency, type, title, content };
  }
}

export default new NotificationService();
