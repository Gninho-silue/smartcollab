import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import taskService from '../services/taskService';
import workspaceService from '../services/workspaceService';
import { extractPaginationParams } from '../utils/pagination';
import { TaskFilter } from '../types/task';
import loggerService from '../services/loggerService';

export class TaskController {
  // Create a new task
  static async createTask(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const {
        title,
        description,
        workspace_id,
        assigned_to,
        priority,
        estimated_time,
        due_date,
        tags,
      } = req.body;

      if (!title || !workspace_id) {
        res.status(400).json({
          success: false,
          error: 'Title and workspace_id are required',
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

      const task = await taskService.createTask({
        title,
        description,
        workspace_id,
        created_by: req.user.id,
        assigned_to,
        priority,
        estimated_time,
        due_date,
        tags,
      });

      res.status(201).json({
        success: true,
        data: { task },
        message: 'Task created successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, { method: 'POST', url: '/api/tasks', userId: req.user?.id });
      res.status(500).json({
        success: false,
        error: 'Failed to create task',
        timestamp: new Date(),
      });
    }
  }

  // Get task by ID
  static async getTaskById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { taskId } = req.params;

      // Check task access
      const hasAccess = await taskService.checkTaskAccess(taskId, req.user.id);
      if (!hasAccess) {
        res.status(403).json({
          success: false,
          error: 'Access denied to task',
          timestamp: new Date(),
        });
        return;
      }

      const task = await taskService.getTaskById(taskId);

      if (!task) {
        res.status(404).json({
          success: false,
          error: 'Task not found',
          timestamp: new Date(),
        });
        return;
      }

      res.json({
        success: true,
        data: { task },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/tasks/${req.params.taskId}`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get task',
        timestamp: new Date(),
      });
    }
  }

  // Get all workspace tasks
  static async getWorkspaceTasks(req: AuthenticatedRequest, res: Response): Promise<void> {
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
      const { status, priority, assigned_to, tags, due_date_from, due_date_to, created_by } =
        req.query;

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

      const filter = {
        status: status
          ? Array.isArray(status)
            ? status.map(s => String(s))
            : [String(status)]
          : undefined,
        priority: priority
          ? Array.isArray(priority)
            ? priority.map(p => String(p))
            : [String(priority)]
          : undefined,
        assigned_to: assigned_to ? [String(assigned_to)] : undefined,
        tags: tags ? (Array.isArray(tags) ? tags.map(t => String(t)) : [String(tags)]) : undefined,
        due_date_from: due_date_from ? new Date(String(due_date_from)) : undefined,
        due_date_to: due_date_to ? new Date(String(due_date_to)) : undefined,
        created_by: created_by ? [String(created_by)] : undefined,
      };

      const tasks = await taskService.getWorkspaceTasks(workspaceId, filter);

      res.json({
        success: true,
        data: { tasks },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/tasks/workspace/${req.params.workspaceId}`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get workspace tasks',
        timestamp: new Date(),
      });
    }
  }

  // Get user tasks
  static async getUserTasks(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { workspaceId } = req.query;

      const tasks = await taskService.getUserTasks(req.user.id, workspaceId as string);

      res.json({
        success: true,
        data: { tasks },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: '/api/tasks/user',
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get user tasks',
        timestamp: new Date(),
      });
    }
  }

  // Update task
  static async updateTask(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { taskId } = req.params;
      const updates = req.body;

      // Check task access
      const hasAccess = await taskService.checkTaskAccess(taskId, req.user.id);
      if (!hasAccess) {
        res.status(403).json({
          success: false,
          error: 'Access denied to task',
          timestamp: new Date(),
        });
        return;
      }

      const task = await taskService.updateTask(taskId, req.user.id, updates);

      res.json({
        success: true,
        data: { task },
        message: 'Task updated successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PUT',
        url: `/api/tasks/${req.params.taskId}`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to update task',
        timestamp: new Date(),
      });
    }
  }

  // Change task status
  static async changeTaskStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      loggerService.info('changeTaskStatus called', {
        method: 'PATCH',
        url: `/api/tasks/${req.params.taskId}/status`,
        userId: req.user?.id,
        metadata: { body: req.body },
      });

      if (!req.user) {
        loggerService.warn('Not authenticated on changeTaskStatus', {
          method: 'PATCH',
          url: `/api/tasks/${req.params.taskId}/status`,
        });
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { taskId } = req.params;
      const { status } = req.body;

      if (!status) {
        loggerService.warn('Status is required', {
          method: 'PATCH',
          url: `/api/tasks/${req.params.taskId}/status`,
        });
        res.status(400).json({
          success: false,
          error: 'Status is required',
          timestamp: new Date(),
        });
        return;
      }

      // Check task access
      loggerService.debug('Checking task access', {
        method: 'PATCH',
        url: `/api/tasks/${req.params.taskId}/status`,
      });
      const hasAccess = await taskService.checkTaskAccess(taskId, req.user.id);
      loggerService.debug('Access result', {
        method: 'PATCH',
        url: `/api/tasks/${req.params.taskId}/status`,
        metadata: { hasAccess },
      });

      if (!hasAccess) {
        loggerService.warn('Access denied to task', {
          method: 'PATCH',
          url: `/api/tasks/${req.params.taskId}/status`,
          userId: req.user.id,
        });
        res.status(403).json({
          success: false,
          error: 'Access denied to task',
          timestamp: new Date(),
        });
        return;
      }

      const task = await taskService.changeTaskStatus(taskId, req.user.id, status);

      res.json({
        success: true,
        data: { task },
        message: 'Task status changed successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PATCH',
        url: `/api/tasks/${req.params.taskId}/status`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to change task status',
        timestamp: new Date(),
      });
    }
  }

  // Assign task
  static async assignTask(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { taskId } = req.params;
      const { assigned_to } = req.body;

      if (!assigned_to) {
        res.status(400).json({
          success: false,
          error: 'assigned_to is required',
          timestamp: new Date(),
        });
        return;
      }

      // Check task access
      const hasAccess = await taskService.checkTaskAccess(taskId, req.user.id);
      if (!hasAccess) {
        res.status(403).json({
          success: false,
          error: 'Access denied to task',
          timestamp: new Date(),
        });
        return;
      }

      const task = await taskService.assignTask(taskId, assigned_to, req.user.id);

      res.json({
        success: true,
        data: { task },
        message: 'Task assigned successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PATCH',
        url: `/api/tasks/${req.params.taskId}/assign`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to assign task',
        timestamp: new Date(),
      });
    }
  }

  // Delete task
  static async deleteTask(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { taskId } = req.params;

      // Check task access
      const hasAccess = await taskService.checkTaskAccess(taskId, req.user.id);
      if (!hasAccess) {
        res.status(403).json({
          success: false,
          error: 'Access denied to task',
          timestamp: new Date(),
        });
        return;
      }

      await taskService.deleteTask(taskId, req.user.id);

      res.json({
        success: true,
        message: 'Task deleted successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'DELETE',
        url: `/api/tasks/${req.params.taskId}`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to delete task',
        timestamp: new Date(),
      });
    }
  }

  // Get task statistics
  static async getTaskStats(req: AuthenticatedRequest, res: Response): Promise<void> {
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

      const stats = await taskService.getTaskStats(workspaceId);

      res.json({
        success: true,
        data: { stats },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/tasks/workspace/${req.params.workspaceId}/stats`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get task stats',
        timestamp: new Date(),
      });
    }
  }

  // Search tasks
  static async searchTasks(req: AuthenticatedRequest, res: Response): Promise<void> {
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
      const { q } = req.query;

      if (!q) {
        res.status(400).json({
          success: false,
          error: 'Search query is required',
          timestamp: new Date(),
        });
        return;
      }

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

      const tasks = await taskService.searchTasks(workspaceId, q as string);

      res.json({
        success: true,
        data: { tasks },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/tasks/workspace/${req.params.workspaceId}/search`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to search tasks',
        timestamp: new Date(),
      });
    }
  }

  // 🚀 ADVANCED FEATURES

  // 📊 Task analytics
  static async getTaskAnalytics(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { workspaceId } = req.params;
      const { userId } = req.query;

      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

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

      const analytics = await taskService.getTaskAnalytics(workspaceId, userId as string);

      res.json({
        success: true,
        data: analytics,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/tasks/workspace/${req.params.workspaceId}/analytics`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // 🎯 Intelligent task suggestions
  static async getTaskSuggestions(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { workspaceId, userId } = req.params;

      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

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

      const suggestions = await taskService.getTaskSuggestions(workspaceId, userId);

      res.json({
        success: true,
        data: suggestions,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/tasks/workspace/${req.params.workspaceId}/suggestions/${req.params.userId}`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // 📅 Deadlines and reminders
  static async getUpcomingDeadlines(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { workspaceId } = req.params;
      const { days = 7 } = req.query;

      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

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

      const deadlines = await taskService.getUpcomingDeadlines(workspaceId, Number(days));

      res.json({
        success: true,
        data: deadlines,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/tasks/workspace/${req.params.workspaceId}/deadlines`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // 🔄 Advanced progress update
  static async updateTaskProgress(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { taskId } = req.params;
      const { status, actual_time, notes, completed_at } = req.body;

      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      // Check task access
      const hasAccess = await taskService.hasTaskAccess(taskId, req.user.id);
      if (!hasAccess) {
        res.status(403).json({
          success: false,
          error: 'Access denied to task',
          timestamp: new Date(),
        });
        return;
      }

      const updatedTask = await taskService.updateTaskProgress(taskId, {
        status,
        actual_time,
        notes,
        completed_at: completed_at ? new Date(completed_at) : undefined,
      });

      res.json({
        success: true,
        data: updatedTask,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PATCH',
        url: `/api/tasks/${req.params.taskId}/progress`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // 🏷️ Popular tags
  static async getPopularTags(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { workspaceId } = req.params;
      const { limit = 10 } = req.query;

      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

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

      const tags = await taskService.getPopularTags(workspaceId, Number(limit));

      res.json({
        success: true,
        data: tags,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/tasks/workspace/${req.params.workspaceId}/tags`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // 🚀 NEW METHODS WITH PAGINATION

  // Get workspace tasks with pagination
  static async getWorkspaceTasksPaginated(req: AuthenticatedRequest, res: Response): Promise<void> {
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
      const {
        status,
        priority,
        assigned_to,
        tags,
        due_date_from,
        due_date_to,
        created_by,
        search,
      } = req.query;

      // Extract pagination parameters
      const paginationParams = extractPaginationParams(req);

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

      // Build filter
      const filter = {
        status: status ? (Array.isArray(status) ? status : [status]) : undefined,
        priority: priority ? (Array.isArray(priority) ? priority : [priority]) : undefined,
        assigned_to: assigned_to as string,
        tags: tags ? (Array.isArray(tags) ? tags : [tags]) : undefined,
        due_date_from: due_date_from ? new Date(due_date_from as string) : undefined,
        due_date_to: due_date_to ? new Date(due_date_to as string) : undefined,
        created_by: created_by as string,
        search: search as string,
      };

      const result = await taskService.getWorkspaceTasksPaginated(
        workspaceId,
        paginationParams,
        filter as unknown as TaskFilter
      );

      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Get workspace tasks paginated error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get workspace tasks',
        timestamp: new Date(),
      });
    }
  }

  // Get user tasks with pagination
  static async getUserTasksPaginated(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { workspaceId } = req.query;

      // Extract pagination parameters
      const paginationParams = extractPaginationParams(req);

      const result = await taskService.getUserTasksPaginated(
        req.user.id,
        paginationParams,
        workspaceId as string
      );

      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Get user tasks paginated error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get user tasks',
        timestamp: new Date(),
      });
    }
  }
}
