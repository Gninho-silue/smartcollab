import { Router } from 'express';
import { DocumentController } from '../controllers/document.controller';
import { authenticateToken } from '../middlewares/auth';
import { requireWorkspaceRead } from '../middlewares/permissions';
import { validateParams, validateRequest } from '../middlewares/validation';
import { documentSchemas } from '../validators/schemas';
import { asyncWrapper } from '../middlewares/errorHandler';

const router = Router();

// All document routes require authentication
router.use(authenticateToken);

// Basic document routes
router.post(
  '/',
  validateRequest(documentSchemas.create),
  asyncWrapper(DocumentController.createDocument)
);

// Routes with specific permissions
router.get(
  '/workspace/:workspaceId',
  requireWorkspaceRead,
  validateParams(documentSchemas.getByWorkspace),
  asyncWrapper(DocumentController.getWorkspaceDocuments)
);

// 🚀 NEW ROUTE WITH PAGINATION
// Get workspace documents with pagination
router.get(
  '/workspace/:workspaceId/paginated',
  requireWorkspaceRead,
  validateParams(documentSchemas.getByWorkspace),
  asyncWrapper(DocumentController.getWorkspaceDocumentsPaginated)
);

router.get(
  '/:documentId',
  validateParams(documentSchemas.getById),
  asyncWrapper(DocumentController.getDocumentById)
);

router.put(
  '/:documentId',
  // ✅ No need for requireWorkspaceWrite for document updates
  // Permissions are checked in the controller via checkDocumentAccess
  validateRequest(documentSchemas.update),
  validateParams(documentSchemas.getById),
  asyncWrapper(DocumentController.updateDocument)
);

router.delete(
  '/:documentId',
  // ✅ No need for requireWorkspaceWrite for document deletion
  // Permissions are checked in the controller via checkDocumentAccess
  validateParams(documentSchemas.getById),
  asyncWrapper(DocumentController.deleteDocument)
);

// Routes for OT operations
router.post(
  '/:documentId/operations',
  // ✅ No need for requireWorkspaceWrite for document operations
  // Permissions are checked in the controller via checkDocumentAccess
  validateRequest(documentSchemas.operation),
  validateParams(documentSchemas.getById),
  asyncWrapper(DocumentController.applyOperation)
);

router.get(
  '/:documentId/operations',
  validateParams(documentSchemas.getById),
  asyncWrapper(DocumentController.getDocumentOperations)
);

export default router;
