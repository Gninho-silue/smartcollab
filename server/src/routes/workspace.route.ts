import { Router } from 'express';
import { WorkspaceController } from '../controllers/workspace.controller';
import { authenticateToken } from '../middlewares/auth';
import {
  requireAdminAccess,
  requireMemberManagement,
  requireOwnerAccess,
  requireSettingsManagement,
  requireWorkspaceRead,
} from '../middlewares/permissions';
import { validateParams, validateRequest } from '../middlewares/validation';
import { workspaceSchemas } from '../validators/schemas';
import { asyncWrapper } from '../middlewares/errorHandler';

const router = Router();

// All workspace routes require authentication
router.use(authenticateToken);

// Basic workspace routes
router.post('/', asyncWrapper(WorkspaceController.createWorkspace)); // Creator automatically becomes owner
router.get('/user', asyncWrapper(WorkspaceController.getUserWorkspaces)); // User's own workspaces

// 🚀 NEW ROUTE WITH PAGINATION
// Get user workspaces with pagination
router.get('/user/paginated', asyncWrapper(WorkspaceController.getUserWorkspacesPaginated));

// Routes with specific permissions
router.get(
  '/:workspaceId',
  requireWorkspaceRead,
  validateParams(workspaceSchemas.getById),
  asyncWrapper(WorkspaceController.getWorkspaceById)
);

router.put(
  '/:workspaceId',
  requireSettingsManagement,
  validateRequest(workspaceSchemas.update),
  validateParams(workspaceSchemas.getById),
  asyncWrapper(WorkspaceController.updateWorkspace)
);

router.delete(
  '/:workspaceId',
  requireOwnerAccess,
  validateParams(workspaceSchemas.getById),
  asyncWrapper(WorkspaceController.deleteWorkspace)
);

// Member management routes
router.post(
  '/:workspaceId/members',
  requireMemberManagement,
  validateRequest(workspaceSchemas.addMember),
  validateParams(workspaceSchemas.getById),
  asyncWrapper(WorkspaceController.addMember)
);

router.delete(
  '/:workspaceId/members/:userId',
  requireMemberManagement,
  validateParams(workspaceSchemas.removeMember),
  asyncWrapper(WorkspaceController.removeMember)
);

router.put(
  '/:workspaceId/members/:userId/role',
  requireAdminAccess,
  validateRequest(workspaceSchemas.updateMemberRole),
  validateParams(workspaceSchemas.updateMemberRoleParams),
  asyncWrapper(WorkspaceController.updateMemberRole)
);

router.get(
  '/:workspaceId/members',
  requireWorkspaceRead,
  validateParams(workspaceSchemas.getById),
  asyncWrapper(WorkspaceController.getWorkspaceMembers)
);

// Workspace tasks routes
router.get(
  '/:workspaceId/tasks',
  requireWorkspaceRead,
  validateParams(workspaceSchemas.getById),
  asyncWrapper(WorkspaceController.getWorkspaceTasks)
);

export default router;
