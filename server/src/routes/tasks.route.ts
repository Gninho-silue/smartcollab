import { Router } from 'express';
import { TaskController } from '../controllers/task.controller';
import { authenticateToken } from '../middlewares/auth';
import { requireWorkspaceRead, requireWorkspaceWrite } from '../middlewares/permissions';
import { validateParams, validateRequest } from '../middlewares/validation';
import { taskSchemas } from '../validators/schemas';
import { asyncWrapper } from '../middlewares/errorHandler';

const router = Router();

// All task routes require authentication
router.use(authenticateToken);

// Basic task routes
router.post('/', validateRequest(taskSchemas.create), asyncWrapper(TaskController.createTask));

// Get current user's tasks
router.get('/user', asyncWrapper(TaskController.getUserTasks));

// 🚀 NEW ROUTES WITH PAGINATION
// Get user tasks with pagination
router.get('/user/paginated', asyncWrapper(TaskController.getUserTasksPaginated));

// Routes with specific permissions
router.get(
  '/workspace/:workspaceId',
  requireWorkspaceRead,
  validateParams(taskSchemas.getByWorkspace),
  asyncWrapper(TaskController.getWorkspaceTasks)
);

// Get workspace tasks with pagination
router.get(
  '/workspace/:workspaceId/paginated',
  requireWorkspaceRead,
  validateParams(taskSchemas.getByWorkspace),
  asyncWrapper(TaskController.getWorkspaceTasksPaginated)
);

router.get(
  '/workspace/:workspaceId/stats',
  requireWorkspaceRead,
  validateParams(taskSchemas.getByWorkspace),
  asyncWrapper(TaskController.getTaskStats)
);

router.get(
  '/workspace/:workspaceId/search',
  requireWorkspaceRead,
  validateParams(taskSchemas.getByWorkspace),
  asyncWrapper(TaskController.searchTasks)
);

router.get(
  '/:taskId',
  validateParams(taskSchemas.getById),
  asyncWrapper(TaskController.getTaskById)
);

router.put(
  '/:taskId',
  requireWorkspaceWrite,
  validateRequest(taskSchemas.update),
  validateParams(taskSchemas.getById),
  asyncWrapper(TaskController.updateTask)
);

router.delete(
  '/:taskId',
  validateParams(taskSchemas.getById),
  asyncWrapper(TaskController.deleteTask)
);

// Specialized routes
router.patch(
  '/:taskId/status',
  requireWorkspaceWrite,
  validateRequest(taskSchemas.changeStatus),
  validateParams(taskSchemas.getById),
  asyncWrapper(TaskController.changeTaskStatus)
);

router.patch(
  '/:taskId/assign',
  requireWorkspaceWrite,
  validateRequest(taskSchemas.assign),
  validateParams(taskSchemas.getById),
  asyncWrapper(TaskController.assignTask)
);

// 🚀 NEW ADVANCED ROUTES

// 📊 Task analytics
router.get(
  '/workspace/:workspaceId/analytics',
  requireWorkspaceRead,
  validateParams(taskSchemas.getByWorkspace),
  asyncWrapper(TaskController.getTaskAnalytics)
);

// 🎯 Intelligent suggestions
router.get(
  '/workspace/:workspaceId/suggestions/:userId',
  requireWorkspaceRead,
  validateParams(taskSchemas.getByWorkspace),
  asyncWrapper(TaskController.getTaskSuggestions)
);

// 📅 Deadlines and reminders
router.get(
  '/workspace/:workspaceId/deadlines',
  requireWorkspaceRead,
  validateParams(taskSchemas.getByWorkspace),
  asyncWrapper(TaskController.getUpcomingDeadlines)
);

// 🔄 Advanced progress tracking
router.patch(
  '/:taskId/progress',
  requireWorkspaceWrite,
  validateParams(taskSchemas.getById),
  asyncWrapper(TaskController.updateTaskProgress)
);

// 🏷️ Popular tags
router.get(
  '/workspace/:workspaceId/tags',
  requireWorkspaceRead,
  validateParams(taskSchemas.getByWorkspace),
  asyncWrapper(TaskController.getPopularTags)
);

export default router;
