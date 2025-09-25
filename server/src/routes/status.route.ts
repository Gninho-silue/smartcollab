import { Router } from 'express';
import { StatusController } from '../controllers/status.controller';
import { authenticateToken } from '../middlewares/auth';
import { asyncWrapper } from '../middlewares/errorHandler';

const router = Router();

// Middleware d'authentification pour toutes les routes
router.use(authenticateToken);

// Routes pour les statuts
router.put('/workspace/:workspaceId', asyncWrapper(StatusController.updateUserStatus));
router.get('/user/:userId/workspace/:workspaceId', asyncWrapper(StatusController.getUserStatus));
router.get('/workspace/:workspaceId', asyncWrapper(StatusController.getWorkspaceStatuses));
router.post('/workspace/:workspaceId/activity', asyncWrapper(StatusController.updateUserActivity));

// Routes pour les statuts spécifiques
router.post('/workspace/:workspaceId/away', asyncWrapper(StatusController.markUserAway));
router.post('/workspace/:workspaceId/busy', asyncWrapper(StatusController.markUserBusy));
router.post('/workspace/:workspaceId/dnd', asyncWrapper(StatusController.markUserDnd));
router.post('/workspace/:workspaceId/offline', asyncWrapper(StatusController.markUserOffline));

// Routes pour obtenir les utilisateurs par statut
router.get('/workspace/:workspaceId/online', asyncWrapper(StatusController.getOnlineUsers));
router.get('/workspace/:workspaceId/away', asyncWrapper(StatusController.getAwayUsers));

// Routes pour les statistiques
router.get('/workspace/:workspaceId/stats', asyncWrapper(StatusController.getWorkspaceStatusStats));

// Route pour le statut personnalisé
router.post('/workspace/:workspaceId/custom', asyncWrapper(StatusController.setCustomStatus));

export default router;
