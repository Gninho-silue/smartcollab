import { pgPool, redisClient } from '../config/database';
import { buildPaginatedResponse, PaginatedResponse, PaginationParams } from '../utils/pagination';
import { CreateTaskData, Task, TaskFilter, UpdateTaskData } from '../types/task';

class TaskService {
  // Create a new task
  async createTask(data: CreateTaskData): Promise<Task> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        `INSERT INTO tasks (workspace_id, title, description, status, priority, assigned_to, created_by,
                                    estimated_time, due_date, tags, metadata)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`,
        [
          data.workspace_id,
          data.title,
          data.description || '',
          'todo', // Default status
          data.priority || 'medium',
          data.assigned_to || null,
          data.created_by,
          data.estimated_time || null,
          data.due_date || null,
          data.tags || [],
          JSON.stringify(data.metadata || {}),
        ]
      );

      const task = result.rows[0];
      await this.cacheTask(task);

      return task;
    } finally {
      client.release();
    }
  }

  // Get task by ID
  async getTaskById(taskId: string): Promise<Task | null> {
    // Try cache first
    const cached = await redisClient.get(`task:${taskId}`);
    if (cached) {
      return JSON.parse(cached as string);
    }

    const client = await pgPool.connect();

    try {
      const result = await client.query(
        `SELECT t.*, u.username as assigned_username, c.username as creator_username
                 FROM tasks t
                          LEFT JOIN users u ON t.assigned_to = u.id
                          LEFT JOIN users c ON t.created_by = c.id
                 WHERE t.id = $1`,
        [taskId]
      );

      if (result.rows.length === 0) {
        return null;
      }

      const task = result.rows[0];
      await this.cacheTask(task);

      return task;
    } finally {
      client.release();
    }
  }

  // Get all workspace tasks (without pagination - for compatibility)
  async getWorkspaceTasks(workspaceId: string, filter?: TaskFilter): Promise<Task[]> {
    const client = await pgPool.connect();

    try {
      let query = `
                SELECT t.*, u.username as assigned_username, c.username as creator_username
                FROM tasks t
                         LEFT JOIN users u ON t.assigned_to = u.id
                         LEFT JOIN users c ON t.created_by = c.id
                WHERE t.workspace_id = $1
            `;

      const values: any[] = [workspaceId];
      let paramCount = 2;

      // Apply filters
      if (filter?.status && filter.status.length > 0) {
        query += ` AND t.status = ANY($${paramCount})`;
        values.push(filter.status);
        paramCount++;
      }

      if (filter?.priority && filter.priority.length > 0) {
        query += ` AND t.priority = ANY($${paramCount})`;
        values.push(filter.priority);
        paramCount++;
      }

      if (filter?.assigned_to) {
        query += ` AND t.assigned_to = $${paramCount}`;
        values.push(filter.assigned_to);
        paramCount++;
      }

      if (filter?.tags && filter.tags.length > 0) {
        query += ` AND t.tags && $${paramCount}`;
        values.push(filter.tags);
        paramCount++;
      }

      if (filter?.due_date_from) {
        query += ` AND t.due_date >= $${paramCount}`;
        values.push(filter.due_date_from);
        paramCount++;
      }

      if (filter?.due_date_to) {
        query += ` AND t.due_date <= $${paramCount}`;
        values.push(filter.due_date_to);
        paramCount++;
      }

      if (filter?.created_by) {
        query += ` AND t.created_by = $${paramCount}`;
        values.push(filter.created_by);
        paramCount++;
      }

      query += ` ORDER BY 
        CASE t.priority 
          WHEN 'urgent' THEN 1 
          WHEN 'high' THEN 2 
          WHEN 'medium' THEN 3 
          WHEN 'low' THEN 4 
        END,
        t.due_date ASC NULLS LAST,
        t.created_at DESC`;

      const result = await client.query(query, values);
      return result.rows;
    } finally {
      client.release();
    }
  }

  // Get workspace tasks with pagination
  async getWorkspaceTasksPaginated(
    workspaceId: string,
    paginationParams: PaginationParams,
    filter?: TaskFilter
  ): Promise<PaginatedResponse<Task>> {
    const client = await pgPool.connect();

    try {
      // Query to count total
      let countQuery = `
                SELECT COUNT(*) as total
                FROM tasks t
                WHERE t.workspace_id = $1
            `;

      // Main query for data
      let query = `
                SELECT t.*, u.username as assigned_username, c.username as creator_username
                FROM tasks t
                         LEFT JOIN users u ON t.assigned_to = u.id
                         LEFT JOIN users c ON t.created_by = c.id
                WHERE t.workspace_id = $1
            `;

      const values: any[] = [workspaceId];
      const countValues: any[] = [workspaceId];
      let paramCount = 2;

      // Apply filters (same logic for both queries)
      const filterConditions = this.buildFilterConditions(filter, paramCount);
      if (filterConditions.conditions) {
        query += filterConditions.conditions;
        countQuery += filterConditions.conditions;
        values.push(...filterConditions.values);
        countValues.push(...filterConditions.values);
        paramCount += filterConditions.values.length;
      }

      // Add sorting and pagination to main query
      query += ` ORDER BY 
        CASE t.priority 
          WHEN 'urgent' THEN 1 
          WHEN 'high' THEN 2 
          WHEN 'medium' THEN 3 
          WHEN 'low' THEN 4 
        END,
        t.due_date ASC NULLS LAST,
        t.created_at DESC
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

  // Get tasks assigned to a user
  async getUserTasks(userId: string, workspaceId?: string): Promise<Task[]> {
    const client = await pgPool.connect();

    try {
      let query = `
                SELECT t.*, u.username as assigned_username, c.username as creator_username
                FROM tasks t
                         LEFT JOIN users u ON t.assigned_to = u.id
                         LEFT JOIN users c ON t.created_by = c.id
                WHERE t.assigned_to = $1
            `;

      const values: any[] = [userId];

      if (workspaceId) {
        query += ` AND t.workspace_id = $2`;
        values.push(workspaceId);
      }

      query += ` ORDER BY 
        CASE t.priority 
          WHEN 'urgent' THEN 1 
          WHEN 'high' THEN 2 
          WHEN 'medium' THEN 3 
          WHEN 'low' THEN 4 
        END,
        t.due_date ASC NULLS LAST`;

      const result = await client.query(query, values);
      return result.rows;
    } finally {
      client.release();
    }
  }

  // Get tasks assigned to a user with pagination
  async getUserTasksPaginated(
    userId: string,
    paginationParams: PaginationParams,
    workspaceId?: string
  ): Promise<PaginatedResponse<Task>> {
    const client = await pgPool.connect();

    try {
      // Query to count total
      let countQuery = `
                SELECT COUNT(*) as total
                FROM tasks t
                WHERE t.assigned_to = $1
            `;

      // Main query for data
      let query = `
                SELECT t.*, u.username as assigned_username, c.username as creator_username
                FROM tasks t
                         LEFT JOIN users u ON t.assigned_to = u.id
                         LEFT JOIN users c ON t.created_by = c.id
                WHERE t.assigned_to = $1
            `;

      const values: any[] = [userId];
      const countValues: any[] = [userId];

      if (workspaceId) {
        query += ` AND t.workspace_id = $2`;
        countQuery += ` AND t.workspace_id = $2`;
        values.push(workspaceId);
        countValues.push(workspaceId);
      }

      // Add sorting and pagination to main query
      query += ` ORDER BY 
        CASE t.priority 
          WHEN 'urgent' THEN 1 
          WHEN 'high' THEN 2 
          WHEN 'medium' THEN 3 
          WHEN 'low' THEN 4 
        END,
        t.due_date ASC NULLS LAST
        LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;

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

  // Update task
  async updateTask(taskId: string, userId: string, updates: UpdateTaskData): Promise<Task> {
    const client = await pgPool.connect();

    try {
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      for (const [field, value] of Object.entries(updates)) {
        if (value !== undefined) {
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

      // Handle "done" status
      if (updates.status === 'done') {
        updateFields.push(`completed_at = NOW()`);
      } else if (updates.status) {
        updateFields.push(`completed_at = NULL`);
      }

      updateFields.push(`updated_at = NOW()`);
      values.push(taskId);

      const result = await client.query(
        `UPDATE tasks
                 SET ${updateFields.join(', ')}
                 WHERE id = $${paramCount} RETURNING *`,
        values
      );

      const task = result.rows[0];
      await this.cacheTask(task);

      return task;
    } finally {
      client.release();
    }
  }

  // Change task status
  async changeTaskStatus(taskId: string, userId: string, newStatus: Task['status']): Promise<Task> {
    const updates: UpdateTaskData = { status: newStatus };

    if (newStatus === 'done') {
      updates.completed_at = new Date();
    }

    return this.updateTask(taskId, userId, updates);
  }

  // Assign task
  async assignTask(taskId: string, assignedTo: string, assignedBy: string): Promise<Task> {
    return this.updateTask(taskId, assignedBy, { assigned_to: assignedTo });
  }

  // Update task time
  async updateTaskTime(taskId: string, userId: string, actualTime: number): Promise<Task> {
    return this.updateTask(taskId, userId, { actual_time: actualTime });
  }

  // Delete task
  async deleteTask(taskId: string, userId: string): Promise<void> {
    const client = await pgPool.connect();

    try {
      await client.query('DELETE FROM tasks WHERE id = $1', [taskId]);

      // Remove from cache
      await redisClient.del(`task:${taskId}`);
    } finally {
      client.release();
    }
  }

  // Get task statistics
  async getTaskStats(workspaceId: string): Promise<{
    total: number;
    todo: number;
    in_progress: number;
    review: number;
    done: number;
    archived: number;
    overdue: number;
    dueToday: number;
  }> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        `
                    SELECT COUNT(*)                                           as total,
                           COUNT(CASE WHEN status = 'todo' THEN 1 END)        as todo,
                           COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as in_progress,
                           COUNT(CASE WHEN status = 'review' THEN 1 END)      as review,
                           COUNT(CASE WHEN status = 'done' THEN 1 END)        as done,
                           COUNT(CASE WHEN status = 'archived' THEN 1 END)    as archived,
                           COUNT(CASE
                                     WHEN due_date < NOW() AND status NOT IN ('done', 'archived')
                                         THEN 1 END)                          as overdue,
                           COUNT(CASE WHEN DATE (due_date) = CURRENT_DATE AND status NOT IN ('done', 'archived') THEN 1
                                 END)                                         as due_today
                    FROM tasks
                    WHERE workspace_id = $1
                `,
        [workspaceId]
      );

      return result.rows[0];
    } finally {
      client.release();
    }
  }

  // Search tasks
  async searchTasks(workspaceId: string, query: string): Promise<Task[]> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        `
                    SELECT t.*, u.username as assigned_username, c.username as creator_username
                    FROM tasks t
                             LEFT JOIN users u ON t.assigned_to = u.id
                             LEFT JOIN users c ON t.created_by = c.id
                    WHERE t.workspace_id = $1
                      AND (
                        t.title ILIKE $2
                            OR t.description ILIKE $2
                            OR t.tags::text ILIKE $2
                        )
                    ORDER BY CASE t.priority
                                 WHEN 'urgent' THEN 1
                                 WHEN 'high' THEN 2
                                 WHEN 'medium' THEN 3
                                 WHEN 'low' THEN 4
                                 END,
                             t.due_date ASC NULLS LAST
                `,
        [workspaceId, `%${query}%`]
      );

      return result.rows;
    } finally {
      client.release();
    }
  }

  // Check task permissions
  async checkTaskAccess(taskId: string, userId: string): Promise<boolean> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        `SELECT t.workspace_id, wm.user_id
                 FROM tasks t
                          JOIN workspace_members wm ON t.workspace_id = wm.workspace_id
                 WHERE t.id = $1
                   AND wm.user_id = $2`,
        [taskId, userId]
      );

      return result.rows.length > 0;
    } finally {
      client.release();
    }
  }

  // 📊 Task analytics and metrics
  async getTaskAnalytics(
    workspaceId: string,
    userId?: string
  ): Promise<{
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    overdueTasks: number;
    averageCompletionTime: number;
    productivityScore: number;
    taskDistribution: { status: string; count: number }[];
    priorityDistribution: { priority: string; count: number }[];
    completionTrend: { date: string; completed: number }[];
  }> {
    const client = await pgPool.connect();
    try {
      const whereClause = userId
        ? `WHERE workspace_id = $1 AND assigned_to = $2`
        : `WHERE workspace_id = $1`;
      const params = userId ? [workspaceId, userId] : [workspaceId];

      // General statistics
      const statsQuery = `
                SELECT COUNT(*)                                                          as total_tasks,
                       COUNT(CASE WHEN status = 'done' THEN 1 END)                       as completed_tasks,
                       COUNT(CASE WHEN status = 'in_progress' THEN 1 END)                as in_progress_tasks,
                       COUNT(CASE WHEN due_date < NOW() AND status != 'done' THEN 1 END) as overdue_tasks,
                       AVG(CASE
                               WHEN completed_at IS NOT NULL THEN
                                   EXTRACT(EPOCH FROM (completed_at - created_at)) / 3600
                           END)                                                          as avg_completion_hours
                FROM tasks ${whereClause}
            `;

      const statsResult = await client.query(statsQuery, params);
      const stats = statsResult.rows[0];

      // Distribution by status
      const statusQuery = `
                SELECT status, COUNT(*) as count
                FROM tasks
                    ${whereClause}
                GROUP BY status
            `;

      const statusResult = await client.query(statusQuery, params);

      // Distribution by priority
      const priorityQuery = `
                SELECT priority, COUNT(*) as count
                FROM tasks
                    ${whereClause}
                GROUP BY priority
            `;

      const priorityResult = await client.query(priorityQuery, params);

      // Completion trend (last 7 days)
      const trendQuery = `
                SELECT
                    DATE (completed_at) as date, COUNT (*) as completed
                FROM tasks
                    ${whereClause} AND completed_at >= NOW() - INTERVAL '7 days'
                GROUP BY DATE (completed_at)
                ORDER BY date
            `;

      const trendResult = await client.query(trendQuery, params);

      // Calculate productivity score
      const productivityScore =
        stats.completed_tasks > 0
          ? Math.min(100, (stats.completed_tasks / stats.total_tasks) * 100)
          : 0;

      return {
        totalTasks: parseInt(stats.total_tasks),
        completedTasks: parseInt(stats.completed_tasks),
        inProgressTasks: parseInt(stats.in_progress_tasks),
        overdueTasks: parseInt(stats.overdue_tasks),
        averageCompletionTime: parseFloat(stats.avg_completion_hours || 0),
        productivityScore: Math.round(productivityScore),
        taskDistribution: statusResult.rows,
        priorityDistribution: priorityResult.rows,
        completionTrend: trendResult.rows,
      };
    } finally {
      client.release();
    }
  }

  // 🎯 Intelligent task suggestions
  async getTaskSuggestions(
    workspaceId: string,
    userId: string
  ): Promise<{
    suggestedAssignments: Array<{ taskId: string; reason: string }>;
    overdueTasks: Task[];
    highPriorityTasks: Task[];
    similarTasks: Array<{ task: Task; similarity: number }>;
  }> {
    const client = await pgPool.connect();
    try {
      // Overdue tasks
      const overdueQuery = `
                SELECT *
                FROM tasks
                WHERE workspace_id = $1
                  AND assigned_to = $2
                  AND due_date < NOW()
                  AND status != 'done'
                ORDER BY due_date ASC
            `;

      const overdueResult = await client.query(overdueQuery, [workspaceId, userId]);

      // High priority tasks
      const highPriorityQuery = `
                SELECT *
                FROM tasks
                WHERE workspace_id = $1
                  AND assigned_to = $2
                  AND priority IN ('high', 'urgent')
                  AND status != 'done'
                ORDER BY priority DESC, due_date ASC
            `;

      const highPriorityResult = await client.query(highPriorityQuery, [workspaceId, userId]);

      // Assignment suggestions based on past skills
      const suggestionsQuery = `
                SELECT t.*,
                       CASE
                           WHEN t.tags && ARRAY(SELECT DISTINCT unnest(tags) FROM tasks WHERE assigned_to = $2 AND status = 'done')
                               THEN 'Skills match'
                           WHEN t.priority = 'urgent' AND t.assigned_to IS NULL
                               THEN 'Urgent task needs assignment'
                           WHEN t.created_by = $2 AND t.assigned_to IS NULL
                               THEN 'Your created task'
                           ELSE 'Available task'
                           END as reason
                FROM tasks t
                WHERE t.workspace_id = $1
                  AND (t.assigned_to IS NULL OR t.assigned_to = $2)
                  AND t.status = 'todo'
                ORDER BY CASE WHEN t.priority = 'urgent' THEN 1 ELSE 2 END,
                         t.created_at DESC LIMIT 5
            `;

      const suggestionsResult = await client.query(suggestionsQuery, [workspaceId, userId]);

      return {
        suggestedAssignments: suggestionsResult.rows.map(row => ({
          taskId: row.id,
          reason: row.reason,
        })),
        overdueTasks: overdueResult.rows,
        highPriorityTasks: highPriorityResult.rows,
        similarTasks: [], // TODO: Implement similarity algorithm
      };
    } finally {
      client.release();
    }
  }

  // 🚀 ADVANCED FEATURES

  // 📅 Deadline and reminder management
  async getUpcomingDeadlines(
    workspaceId: string,
    days: number = 7
  ): Promise<{
    today: Task[];
    thisWeek: Task[];
    overdue: Task[];
  }> {
    const client = await pgPool.connect();
    try {
      // Tasks due today
      const todayQuery = `
                SELECT *
                FROM tasks
                WHERE workspace_id = $1
                  AND DATE (due_date) = CURRENT_DATE
                  AND status != 'done'
                ORDER BY due_date ASC
            `;

      // Tasks due this week
      const weekQuery = `
                SELECT *
                FROM tasks
                WHERE workspace_id = $1
                  AND due_date BETWEEN NOW() AND NOW() + INTERVAL '${days} days'
                  AND status != 'done'
                ORDER BY due_date ASC
            `;

      // Overdue tasks
      const overdueQuery = `
                SELECT *
                FROM tasks
                WHERE workspace_id = $1
                  AND due_date < NOW()
                  AND status != 'done'
                ORDER BY due_date ASC
            `;

      const [todayResult, weekResult, overdueResult] = await Promise.all([
        client.query(todayQuery, [workspaceId]),
        client.query(weekQuery, [workspaceId]),
        client.query(overdueQuery, [workspaceId]),
      ]);

      return {
        today: todayResult.rows,
        thisWeek: weekResult.rows,
        overdue: overdueResult.rows,
      };
    } finally {
      client.release();
    }
  }

  // 🔄 Advanced progress tracking
  async updateTaskProgress(
    taskId: string,
    progressData: {
      status?: 'todo' | 'in_progress' | 'review' | 'done' | 'archived';
      actual_time?: number;
      notes?: string;
      completed_at?: Date;
    }
  ): Promise<Task> {
    const client = await pgPool.connect();
    try {
      await client.query('BEGIN');

      // Update task
      const updateFields = [];
      const values = [];
      let paramCount = 1;

      if (progressData.status) {
        updateFields.push(`status = $${paramCount++}`);
        values.push(progressData.status);
      }

      if (progressData.actual_time !== undefined) {
        updateFields.push(`actual_time = $${paramCount++}`);
        values.push(progressData.actual_time);
      }

      if (progressData.completed_at) {
        updateFields.push(`completed_at = $${paramCount++}`);
        values.push(progressData.completed_at);
      }

      updateFields.push(`updated_at = NOW()`);
      values.push(taskId);

      const updateQuery = `
                UPDATE tasks
                SET ${updateFields.join(', ')}
                WHERE id = $${paramCount} RETURNING *
            `;

      const result = await client.query(updateQuery, values);

      if (result.rows.length === 0) {
        throw new Error('Task not found');
      }

      // Add progress note if provided
      if (progressData.notes) {
        await client.query(
          `
                        UPDATE tasks
                        SET metadata = COALESCE(metadata, '{}'::jsonb) || $1::jsonb
                        WHERE id = $2
                    `,
          [JSON.stringify({ progress_notes: progressData.notes, updated_at: new Date() }), taskId]
        );
      }

      await client.query('COMMIT');

      const updatedTask = result.rows[0];
      await this.cacheTask(updatedTask);

      return updatedTask;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // 🏷️ Advanced tag management
  async getPopularTags(
    workspaceId: string,
    limit: number = 10
  ): Promise<Array<{ tag: string; count: number }>> {
    const client = await pgPool.connect();
    try {
      const query = `
                SELECT unnest(tags) as tag, COUNT(*) as count
                FROM tasks
                WHERE workspace_id = $1
                GROUP BY tag
                ORDER BY count DESC
                    LIMIT $2
            `;

      const result = await client.query(query, [workspaceId, limit]);
      return result.rows;
    } finally {
      client.release();
    }
  }

  // Check task access
  async hasTaskAccess(taskId: string, userId: string): Promise<boolean> {
    const client = await pgPool.connect();
    try {
      const result = await client.query(
        `
                    SELECT 1
                    FROM tasks t
                             JOIN workspace_members wm ON t.workspace_id = wm.workspace_id
                    WHERE t.id = $1
                      AND wm.user_id = $2`,
        [taskId, userId]
      );

      return result.rows.length > 0;
    } finally {
      client.release();
    }
  }

  // Utility method to build filter conditions
  private buildFilterConditions(filter?: TaskFilter, startParamCount: number = 2) {
    let conditions = '';
    const values: any[] = [];
    let paramCount = startParamCount;

    if (filter?.status && filter.status.length > 0) {
      conditions += ` AND t.status = ANY($${paramCount})`;
      values.push(filter.status);
      paramCount++;
    }

    if (filter?.priority && filter.priority.length > 0) {
      conditions += ` AND t.priority = ANY($${paramCount})`;
      values.push(filter.priority);
      paramCount++;
    }

    if (filter?.assigned_to) {
      conditions += ` AND t.assigned_to = $${paramCount}`;
      values.push(filter.assigned_to);
      paramCount++;
    }

    if (filter?.tags && filter.tags.length > 0) {
      conditions += ` AND t.tags && $${paramCount}`;
      values.push(filter.tags);
      paramCount++;
    }

    if (filter?.due_date_from) {
      conditions += ` AND t.due_date >= $${paramCount}`;
      values.push(filter.due_date_from);
      paramCount++;
    }

    if (filter?.due_date_to) {
      conditions += ` AND t.due_date <= $${paramCount}`;
      values.push(filter.due_date_to);
      paramCount++;
    }

    if (filter?.created_by) {
      conditions += ` AND t.created_by = $${paramCount}`;
      values.push(filter.created_by);
      paramCount++;
    }

    if (filter?.search) {
      conditions += ` AND (t.title ILIKE $${paramCount} OR t.description ILIKE $${paramCount})`;
      values.push(`%${filter.search}%`);
      paramCount++;
    }

    return { conditions, values };
  }

  // Cache management
  private async cacheTask(task: Task): Promise<void> {
    try {
      await redisClient.setex(`task:${task.id}`, 1800, JSON.stringify(task)); // 30 minutes
    } catch (error) {
      console.warn('Failed to cache task:', error);
    }
  }
}

export default new TaskService();
