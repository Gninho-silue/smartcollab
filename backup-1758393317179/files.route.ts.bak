import { Router } from 'express';
import { FileController } from '../controllers/file.controller';
import { authenticateToken } from '../middlewares/auth';

const router = Router();

// Middleware d'authentification pour toutes les routes
router.use(authenticateToken);

// Routes pour les fichiers
router.post('/upload', FileController.getUploadMiddleware(), FileController.uploadFile);
router.get('/message/:messageId', FileController.getMessageFiles);
router.get('/:fileId', FileController.getFileById);
router.get('/:fileId/download', FileController.downloadFile);
router.delete('/:fileId', FileController.deleteFile);
router.get('/workspace/:workspaceId/stats', FileController.getWorkspaceFileStats);
router.post('/cleanup', FileController.cleanupOrphanedFiles);

export default router;
