import { pgPool, redisClient } from '../config/database';
import { EventEmitter } from 'events';
import type { AnalyticsEvent, ProductivityMetrics, TeamAnalytics } from '../types/analytic';

class AnalyticsService extends EventEmitter {
  private eventBuffer: AnalyticsEvent[] = [];
  private bufferFlushInterval: NodeJS.Timeout;

  constructor() {
    super();
    this.bufferFlushInterval = setInterval(() => {
      this.flushEventBuffer();
    }, 5000); // Flush every 5 seconds
  }

  // Track user activity
  async trackActivity(
    userId: string,
    workspaceId: string,
    activityType: string,
    metadata: any = {},
    duration: number = 0
  ) {
    try {
      // Store in database
      const insertQuery = `
                INSERT INTO activities (user_id, workspace_id, activity_type, description,
                                        metadata, duration, productivity_impact, created_at)
                VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
            `;

      const productivityImpact = this.calculateProductivityImpact(activityType, metadata, duration);
      const description = this.generateActivityDescription(activityType, metadata);

      await pgPool.query(insertQuery, [
        userId,
        workspaceId,
        activityType,
        description,
        JSON.stringify(metadata),
        duration,
        productivityImpact,
      ]);

      // Add to event buffer for real-time analytics
      this.eventBuffer.push({
        userId,
        workspaceId,
        eventType: activityType,
        metadata: { ...metadata, duration, productivityImpact },
        timestamp: new Date(),
      });

      // Update real-time metrics in Redis
      await this.updateRealTimeMetrics(userId, workspaceId, activityType, metadata);

      // Emit event for real-time updates
      this.emit('activity-tracked', {
        userId,
        workspaceId,
        activityType,
        metadata,
        duration,
        productivityImpact,
      });
    } catch (error) {
      console.error('Error tracking activity:', error);
    }
  }

  // Get daily productivity metrics
  async getDailyMetrics(
    userId: string,
    workspaceId: string,
    date?: Date
  ): Promise<ProductivityMetrics | null> {
    try {
      const targetDate = date || new Date();
      const dateStr = targetDate.toISOString().split('T')[0];

      // Try Redis first for recent data
      const metricsKey = `metrics:${userId}:${workspaceId}:${dateStr}`;
      const redisMetrics = await redisClient.hgetall(metricsKey);

      if (Object.keys(redisMetrics as any).length > 0) {
        return {
          userId,
          workspaceId,
          date: targetDate,
          focusTime: parseInt((redisMetrics?.focusTime as string) || '0'),
          interruptions: parseInt((redisMetrics?.interruptions as string) || '0'),
          tasksCompleted: parseInt((redisMetrics?.tasksCompleted as string) || '0'),
          collaborationScore: parseFloat((redisMetrics?.collaborationScore as string) || '0'),
          productivityScore: this.calculateProductivityScore(redisMetrics),
          moodScore: parseInt((redisMetrics?.moodScore as string) || '5'),
          energyLevel: parseInt((redisMetrics?.energyLevel as string) || '5'),
        };
      }

      // Fallback to database
      const dbQuery = `
                SELECT *
                FROM productivity_metrics
                WHERE user_id = $1
                  AND workspace_id = $2
                  AND metric_date = $3
            `;

      const result = await pgPool.query(dbQuery, [userId, workspaceId, dateStr]);

      if (result.rows.length > 0) {
        const row = result.rows[0];
        return {
          userId,
          workspaceId,
          date: targetDate,
          focusTime: row.focus_time,
          interruptions: row.interruptions,
          tasksCompleted: row.tasks_completed,
          collaborationScore: row.collaboration_score,
          productivityScore: row.productivity_score,
          moodScore: row.mood_score,
          energyLevel: row.energy_level,
        };
      }

      return null;
    } catch (error) {
      console.error('Error getting daily metrics:', error);
      return null;
    }
  }

  // Get team analytics
  async getTeamAnalytics(
    workspaceId: string,
    period: 'daily' | 'weekly' | 'monthly'
  ): Promise<TeamAnalytics> {
    try {
      const periodClause = this.getPeriodClause(period);

      const analyticsQuery = `
                WITH team_metrics AS (SELECT u.username,
                                             COALESCE(AVG(pm.productivity_score), 0)     as avg_productivity,
                                             COALESCE(AVG(pm.collaboration_score), 0)    as avg_collaboration,
                                             COALESCE(SUM(pm.focus_time), 0)             as total_focus_time,
                                             COALESCE(SUM(pm.tasks_completed), 0)        as total_tasks,
                                             COALESCE(COUNT(DISTINCT pm.metric_date), 0) as active_days
                                      FROM workspace_members wm
                                               JOIN users u ON wm.user_id = u.id
                                               LEFT JOIN productivity_metrics pm ON u.id = pm.user_id
                                          AND pm.workspace_id = wm.workspace_id
                                          AND pm.metric_date >= ${periodClause}
                                      WHERE wm.workspace_id = $1
                                      GROUP BY u.id, u.username),
                     activity_stats AS (SELECT COUNT(DISTINCT user_id) as active_members,
                                               AVG(duration)           as avg_session_duration,
                                               COUNT(*)                as total_activities
                                        FROM activities
                                        WHERE workspace_id = $1
                                          AND created_at >= ${periodClause})
                SELECT COALESCE(AVG(tm.avg_productivity), 0)                            as team_productivity,
                       COALESCE(AVG(tm.avg_collaboration), 0)                           as collaboration_index,
                       COALESCE(SUM(tm.total_focus_time), 0)                            as total_focus_time,
                       COALESCE(AVG(tm.total_tasks), 0)                                 as avg_task_completion,
                       COALESCE(AVG(CASE WHEN tm.active_days > 0 THEN 1 ELSE 0 END), 0) as member_engagement,
                       COUNT(tm.username)                                               as total_members,
                       a.active_members,
                       a.total_activities
                FROM team_metrics tm
                         CROSS JOIN activity_stats a
                GROUP BY a.active_members, a.total_activities
            `;

      const result = await pgPool.query(analyticsQuery, [workspaceId]);

      if (result.rows.length === 0) {
        return this.getDefaultTeamAnalytics(workspaceId, period);
      }

      const row = result.rows[0];
      const trends = await this.calculateTrends(workspaceId, period);

      return {
        workspaceId,
        period,
        teamProductivity: parseFloat(row.team_productivity) || 0,
        collaborationIndex: parseFloat(row.collaboration_index) || 0,
        focusTime: parseInt(row.total_focus_time) || 0,
        taskCompletionRate: parseFloat(row.avg_task_completion) || 0,
        memberEngagement: parseFloat(row.member_engagement) || 0,
        trends: trends as any,
      };
    } catch (error) {
      console.error('Error getting team analytics:', error);
      return this.getDefaultTeamAnalytics(workspaceId, period);
    }
  }

  // Get real-time statistics
  async getRealTimeStats(workspaceId: string) {
    try {
      const stats = {
        activeUsers: await this.getActiveUserCount(workspaceId),
        currentSessions: await this.getCurrentSessionCount(workspaceId),
        todayMetrics: await this.getTodayAggregatedMetrics(workspaceId),
        recentActivities: await this.getRecentActivities(workspaceId, 10),
      };

      return stats;
    } catch (error) {
      console.error('Error getting real-time stats:', error);
      return null;
    }
  }

  // Get user metrics
  async getUserMetrics(userId: string, workspaceId: string, options: any = {}) {
    try {
      const { period = 'daily', startDate, endDate } = options;

      if (startDate && endDate) {
        // Date range query
        const query = `
                    SELECT *
                    FROM productivity_metrics
                    WHERE user_id = $1
                      AND workspace_id = $2
                      AND metric_date >= $3
                      AND metric_date <= $4
                    ORDER BY metric_date DESC
                `;

        const result = await pgPool.query(query, [userId, workspaceId, startDate, endDate]);

        return {
          metrics: result.rows,
          total: result.rowCount,
          period: 'custom',
        };
      }

      // Single day metrics
      const metrics = await this.getDailyMetrics(userId, workspaceId);

      return {
        metrics: metrics ? [metrics] : [],
        total: metrics ? 1 : 0,
        period,
      };
    } catch (error) {
      console.error('Error getting user metrics:', error);
      return { metrics: [], total: 0, period: 'daily' };
    }
  }

  // Get activity history
  async getActivityHistory(userId: string, workspaceId: string, options: any) {
    const query = `
            SELECT *
            FROM activities
            WHERE user_id = $1
              AND workspace_id = $2
            ORDER BY created_at DESC
                LIMIT $3
            OFFSET $4
        `;

    const result = await pgPool.query(query, [
      userId,
      workspaceId,
      options.limit || 20,
      (options.page - 1) * options.limit || 0,
    ]);

    return {
      activities: result.rows,
      total: result.rowCount,
    };
  }

  async exportAnalytics(
    workspaceId: string,
    period: 'daily' | 'weekly' | 'monthly',
    format: 'csv' | 'json' | 'pdf' = 'json'
  ) {
    try {
      const teamAnalytics = await this.getTeamAnalytics(workspaceId, period);
      const memberMetrics = await this.getMemberMetrics(workspaceId, period);

      const exportData = {
        workspaceId,
        period,
        exportDate: new Date().toISOString(),
        teamAnalytics,
        memberMetrics,
        summary: {
          totalMembers: memberMetrics.length,
          averageProductivity: teamAnalytics.teamProductivity,
          averageCollaboration: teamAnalytics.collaborationIndex,
          totalFocusTime: teamAnalytics.focusTime,
        },
      };

      if (format === 'csv') {
        return this.convertToCSV(exportData);
      }

      return exportData;
    } catch (error) {
      console.error('Error exporting analytics:', error);
      throw error;
    }
  }

  // Get productivity insights
  async getProductivityInsights(
    userId: string,
    workspaceId: string,
    period: 'daily' | 'weekly' | 'monthly' = 'weekly'
  ) {
    try {
      const metrics = await this.getDailyMetrics(userId, workspaceId);
      const teamAnalytics = await this.getTeamAnalytics(workspaceId, period);

      const insights = [];

      // Focus time insights
      if (metrics) {
        if (metrics.focusTime < 120) {
          // < 2 hours
          insights.push({
            type: 'focus',
            title: 'Focus Time Low',
            description: `Only ${Math.round(metrics.focusTime / 60)} minutes of focus time today. Try longer deep work sessions.`,
            priority: 'medium',
            actionable: true,
          });
        } else if (metrics.focusTime > 360) {
          // > 6 hours
          insights.push({
            type: 'focus',
            title: 'Excellent Focus',
            description: `Great job! ${Math.round(metrics.focusTime / 60)} minutes of focused work.`,
            priority: 'low',
            actionable: false,
          });
        }

        // Interruption insights
        if (metrics.interruptions > 10) {
          insights.push({
            type: 'productivity',
            title: 'High Interruptions',
            description: `${metrics.interruptions} interruptions today. Consider using Do Not Disturb mode.`,
            priority: 'high',
            actionable: true,
          });
        }

        // Task completion insights
        if (metrics.tasksCompleted < 3) {
          insights.push({
            type: 'productivity',
            title: 'Low Task Completion',
            description: `Only ${metrics.tasksCompleted} tasks completed. Break down larger tasks.`,
            priority: 'medium',
            actionable: true,
          });
        }
      }

      return {
        insights,
        metrics,
        teamAnalytics,
        period,
      };
    } catch (error) {
      console.error('Error getting productivity insights:', error);
      return { insights: [], metrics: null, teamAnalytics: null, period };
    }
  }

  async getCollaborationMetrics(
    workspaceId: string,
    period: 'daily' | 'weekly' | 'monthly' = 'weekly'
  ) {
    try {
      const periodClause = this.getPeriodClause(period);

      const query = `
                SELECT COUNT(DISTINCT m.user_id)   as active_collaborators,
                       COUNT(m.id)                 as total_messages,
                       AVG(pm.collaboration_score) as avg_collaboration_score,
                       COUNT(DISTINCT a.user_id)   as users_with_activities
                FROM workspace_members wm
                         LEFT JOIN messages m ON wm.user_id = m.user_id
                    AND m.workspace_id = wm.workspace_id
                    AND m.created_at >= ${periodClause}
                         LEFT JOIN activities a ON wm.user_id = a.user_id
                    AND a.workspace_id = wm.workspace_id
                    AND a.created_at >= ${periodClause}
                         LEFT JOIN productivity_metrics pm ON wm.user_id = pm.user_id
                    AND pm.workspace_id = wm.workspace_id
                    AND pm.metric_date >= ${periodClause}
                WHERE wm.workspace_id = $1
            `;

      const result = await pgPool.query(query, [workspaceId]);

      if (result.rows.length === 0) {
        return {
          activeCollaborators: 0,
          totalMessages: 0,
          averageCollaborationScore: 0,
          usersWithActivities: 0,
        };
      }

      const row = result.rows[0];
      return {
        activeCollaborators: parseInt(row.active_collaborators) || 0,
        totalMessages: parseInt(row.total_messages) || 0,
        averageCollaborationScore: parseFloat(row.avg_collaboration_score) || 0,
        usersWithActivities: parseInt(row.users_with_activities) || 0,
      };
    } catch (error) {
      console.error('Error getting collaboration metrics:', error);
      return {
        activeCollaborators: 0,
        totalMessages: 0,
        averageCollaborationScore: 0,
        usersWithActivities: 0,
      };
    }
  }

  // Cleanup
  destroy() {
    if (this.bufferFlushInterval) {
      clearInterval(this.bufferFlushInterval);
    }
  }

  // Calculate productivity impact of an activity
  private calculateProductivityImpact(
    activityType: string,
    metadata: any,
    duration: number
  ): number {
    const baseScores: { [key: string]: number } = {
      document_edit: 0.8,
      code_write: 0.9,
      task_complete: 1.0,
      meeting_attend: 0.6,
      message_send: 0.4,
      break_take: 0.3,
      interruption: -0.5,
      distraction: -0.3,
      focus_session: 0.95,
      collaboration: 0.7,
      learning: 0.8,
      planning: 0.75,
    };

    let score = baseScores[activityType] || 0.5;

    // Adjust based on duration
    if (duration > 0) {
      if (activityType === 'focus_session' && duration > 1800) {
        // 30+ minutes
        score += 0.1;
      } else if (duration < 300 && ['document_edit', 'code_write'].includes(activityType)) {
        score -= 0.2; // Short editing sessions might indicate interruptions
      }
    }

    // Adjust based on context
    if (metadata.complexity === 'high') {
      score += 0.1;
    }
    if (metadata.collaboration === true) {
      score += 0.05;
    }
    if (metadata.timeOfDay && (metadata.timeOfDay < 6 || metadata.timeOfDay > 22)) {
      score -= 0.2; // Late night work penalty
    }

    return Math.max(0, Math.min(1, score));
  }

  // Generate human-readable activity description
  private generateActivityDescription(activityType: string, metadata: any): string {
    const templates: { [key: string]: string } = {
      document_edit: `Edited ${metadata.documentTitle || 'document'}`,
      task_complete: `Completed task: ${metadata.taskTitle || 'Unknown task'}`,
      message_send: `Sent message in ${metadata.channel || 'chat'}`,
      meeting_attend: `Attended ${metadata.meetingType || 'meeting'}`,
      focus_session: `Focus session: ${metadata.activity || 'Deep work'}`,
      collaboration: `Collaborated on ${metadata.project || 'project'}`,
      interruption: `Interrupted by ${metadata.source || 'notification'}`,
    };

    return templates[activityType] || `Performed ${activityType}`;
  }

  // Update real-time metrics in Redis
  private async updateRealTimeMetrics(
    userId: string,
    workspaceId: string,
    activityType: string,
    metadata: any
  ) {
    try {
      const today = new Date().toISOString().split('T')[0];
      const metricsKey = `metrics:${userId}:${workspaceId}:${today}`;

      // Get current metrics
      const currentMetrics = await redisClient.hgetall(metricsKey);

      // Update specific metrics based on activity type
      const updates: { [key: string]: string } = {};

      switch (activityType) {
        case 'focus_session':
          const currentFocus = parseInt((currentMetrics?.focusTime as string) || '0');
          updates.focusTime = (currentFocus + (metadata.duration || 0)).toString();
          break;

        case 'interruption':
          const currentInterruptions = parseInt((currentMetrics?.interruptions as string) || '0');
          updates.interruptions = (currentInterruptions + 1).toString();
          break;

        case 'task_complete':
          const currentTasks = parseInt((currentMetrics?.tasksCompleted as string) || '0');
          updates.tasksCompleted = (currentTasks + 1).toString();
          break;

        case 'collaboration':
          const currentCollab = parseFloat((currentMetrics?.collaborationScore as string) || '0');
          updates.collaborationScore = Math.min(1, currentCollab + 0.1).toFixed(2);
          break;
      }

      if (Object.keys(updates).length > 0) {
        await redisClient.hset(metricsKey, updates);
        await redisClient.expire(metricsKey, 86400 * 7); // Expire after 7 days
      }
    } catch (error) {
      console.error('Error updating real-time metrics:', error);
    }
  }

  // Calculate overall productivity score
  private calculateProductivityScore(metrics: any): number {
    const focusTime = parseInt(metrics.focusTime || '0');
    const interruptions = parseInt(metrics.interruptions || '0');
    const tasksCompleted = parseInt(metrics.tasksCompleted || '0');
    const collaborationScore = parseFloat(metrics.collaborationScore || '0');
    const moodScore = parseInt(metrics.moodScore || '5');
    const energyLevel = parseInt(metrics.energyLevel || '5');

    // Weighted calculation
    const focusScore = Math.min(1, focusTime / 14400); // 4 hours target
    const interruptionPenalty = Math.max(0, 1 - interruptions / 20); // 20+ interruptions = 0
    const taskScore = Math.min(1, tasksCompleted / 8); // 8 tasks target
    const moodBonus = (moodScore - 5) / 10; // -0.5 to +0.5
    const energyBonus = (energyLevel - 5) / 10; // -0.5 to +0.5

    const score =
      focusScore * 0.3 +
      interruptionPenalty * 0.2 +
      taskScore * 0.25 +
      collaborationScore * 0.15 +
      (0.5 + moodBonus) * 0.05 +
      (0.5 + energyBonus) * 0.05;

    return Math.max(0, Math.min(1, score));
  }

  // Get period clause for SQL queries
  private getPeriodClause(period: 'daily' | 'weekly' | 'monthly'): string {
    switch (period) {
      case 'daily':
        return 'CURRENT_DATE';
      case 'weekly':
        return "CURRENT_DATE - INTERVAL '7 days'";
      case 'monthly':
        return "CURRENT_DATE - INTERVAL '30 days'";
      default:
        return "CURRENT_DATE - INTERVAL '7 days'";
    }
  }

  // Calculate trends
  private async calculateTrends(workspaceId: string, period: 'daily' | 'weekly' | 'monthly') {
    try {
      const previousPeriodClause =
        period === 'daily'
          ? "CURRENT_DATE - INTERVAL '1 day' AND CURRENT_DATE - INTERVAL '2 days'"
          : period === 'weekly'
            ? "CURRENT_DATE - INTERVAL '14 days' AND CURRENT_DATE - INTERVAL '7 days'"
            : "CURRENT_DATE - INTERVAL '60 days' AND CURRENT_DATE - INTERVAL '30 days'";

      const trendsQuery = `
                SELECT 'current'                as period_type,
                       AVG(productivity_score)  as avg_productivity,
                       AVG(collaboration_score) as avg_collaboration,
                       COUNT(DISTINCT user_id)  as engagement
                FROM productivity_metrics pm
                         JOIN workspace_members wm ON pm.user_id = wm.user_id
                WHERE wm.workspace_id = $1
                  AND pm.metric_date >= ${this.getPeriodClause(period)}

                UNION ALL

                SELECT 'previous'               as period_type,
                       AVG(productivity_score)  as avg_productivity,
                       AVG(collaboration_score) as avg_collaboration,
                       COUNT(DISTINCT user_id)  as engagement
                FROM productivity_metrics pm
                         JOIN workspace_members wm ON pm.user_id = wm.user_id
                WHERE wm.workspace_id = $1
                  AND pm.metric_date BETWEEN ${previousPeriodClause}
            `;

      const result = await pgPool.query(trendsQuery, [workspaceId]);

      const current = result.rows.find(r => r.period_type === 'current');
      const previous = result.rows.find(r => r.period_type === 'previous');

      if (!current || !previous) {
        return { productivity: 'stable', collaboration: 'stable', engagement: 'stable' };
      }

      return {
        productivity: this.getTrend(current.avg_productivity, previous.avg_productivity),
        collaboration: this.getTrend(current.avg_collaboration, previous.avg_collaboration),
        engagement: this.getTrend(current.engagement, previous.engagement),
      };
    } catch (error) {
      console.error('Error calculating trends:', error);
      return { productivity: 'stable', collaboration: 'stable', engagement: 'stable' };
    }
  }

  // Get trend direction
  private getTrend(current: number, previous: number): 'up' | 'down' | 'stable' {
    const threshold = 0.1; // 10% change threshold
    const change = (current - previous) / (previous || 1);

    if (change > threshold) {
      return 'up';
    }
    if (change < -threshold) {
      return 'down';
    }
    return 'stable';
  }

  // Get default team analytics
  private getDefaultTeamAnalytics(
    workspaceId: string,
    period: 'daily' | 'weekly' | 'monthly'
  ): TeamAnalytics {
    return {
      workspaceId,
      period,
      teamProductivity: 0,
      collaborationIndex: 0,
      focusTime: 0,
      taskCompletionRate: 0,
      memberEngagement: 0,
      trends: { productivity: 'stable', collaboration: 'stable', engagement: 'stable' },
    };
  }

  // Flush event buffer to database
  private async flushEventBuffer() {
    if (this.eventBuffer.length === 0) {
      return;
    }

    const events = [...this.eventBuffer];
    this.eventBuffer = [];

    try {
      // Store aggregated metrics
      for (const event of events) {
        // Process real-time analytics here
        this.emit('real-time-update', event);
      }

      // Cache recent events in Redis for real-time dashboards
      const cacheKey = 'recent-events';
      await redisClient.lpush(
        cacheKey,
        events.map(e => JSON.stringify(e))
      );
      await redisClient.ltrim(cacheKey, 0, 999); // Keep last 1000 events
      await redisClient.expire(cacheKey, 3600); // Expire after 1 hour
    } catch (error) {
      console.error('Error flushing event buffer:', error);
    }
  }

  // Get active user count
  private async getActiveUserCount(workspaceId: string): Promise<number> {
    const activeKey = `active-users:${workspaceId}`;
    const activeUsers = await redisClient.scard(activeKey);
    return activeUsers;
  }

  // Get current session count
  private async getCurrentSessionCount(workspaceId: string): Promise<number> {
    const sessionKey = `sessions:${workspaceId}`;
    const sessions = await redisClient.scard(sessionKey);
    return sessions;
  }

  // Get today's aggregated metrics
  private async getTodayAggregatedMetrics(workspaceId: string) {
    const today = new Date().toISOString().split('T')[0];
    const pattern = `metrics:*:${workspaceId}:${today}`;

    const keys = await redisClient.keys(pattern);
    let totalFocusTime = 0;
    let totalTasks = 0;
    let totalInterruptions = 0;

    for (const key of keys) {
      const metrics = await redisClient.hgetall(key);
      totalFocusTime += parseInt((metrics?.focusTime as string) || '0');
      totalTasks += parseInt((metrics?.tasksCompleted as string) || '0');
      totalInterruptions += parseInt((metrics?.interruptions as string) || '0');
    }

    return {
      totalFocusTime,
      totalTasks,
      totalInterruptions,
      averageProductivity: this.calculateProductivityScore({
        focusTime: totalFocusTime / keys.length,
        tasksCompleted: totalTasks / keys.length,
        interruptions: totalInterruptions / keys.length,
      }),
    };
  }

  // Get recent activities
  private async getRecentActivities(workspaceId: string, limit: number) {
    try {
      const query = `
                SELECT a.activity_type,
                       a.description,
                       a.created_at,
                       u.username,
                       a.metadata
                FROM activities a
                         JOIN users u ON a.user_id = u.id
                WHERE a.workspace_id = $1
                ORDER BY a.created_at DESC
                    LIMIT $2
            `;

      const result = await pgPool.query(query, [workspaceId, limit]);
      return result.rows;
    } catch (error) {
      console.error('Error getting recent activities:', error);
      return [];
    }
  }

  // Get member metrics for export (méthode helper)
  private async getMemberMetrics(workspaceId: string, period: 'daily' | 'weekly' | 'monthly') {
    try {
      const periodClause = this.getPeriodClause(period);

      const query = `
                SELECT u.username,
                       u.email,
                       COALESCE(AVG(pm.productivity_score), 0)  as avg_productivity,
                       COALESCE(AVG(pm.collaboration_score), 0) as avg_collaboration,
                       COALESCE(SUM(pm.focus_time), 0)          as total_focus_time,
                       COALESCE(SUM(pm.tasks_completed), 0)     as total_tasks,
                       COUNT(DISTINCT pm.metric_date)           as active_days
                FROM workspace_members wm
                         JOIN users u ON wm.user_id = u.id
                         LEFT JOIN productivity_metrics pm ON u.id = pm.user_id
                    AND pm.workspace_id = wm.workspace_id
                    AND pm.metric_date >= ${periodClause}
                WHERE wm.workspace_id = $1
                GROUP BY u.id, u.username, u.email
                ORDER BY avg_productivity DESC
            `;

      const result = await pgPool.query(query, [workspaceId]);
      return result.rows;
    } catch (error) {
      console.error('Error getting member metrics:', error);
      return [];
    }
  }

  // Convert data to CSV (méthode helper)
  private convertToCSV(data: any): string {
    // Simple CSV conversion - can be enhanced
    const headers = ['Metric', 'Value'];
    const rows = [
      ['Workspace ID', data.workspaceId],
      ['Period', data.period],
      ['Export Date', data.exportDate],
      ['Total Members', data.summary.totalMembers],
      ['Average Productivity', data.summary.averageProductivity],
      ['Average Collaboration', data.summary.averageCollaboration],
      ['Total Focus Time', data.summary.totalFocusTime],
    ];

    const csvContent = [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    return csvContent;
  }
}

export default new AnalyticsService();

// ... existing code ...

// Ajouter ces méthodes manquantes à la classe AnalyticsService

// Export analytics data (méthode manquante)

// Get collaboration metrics (méthode manquante)

// ... existing code ...
