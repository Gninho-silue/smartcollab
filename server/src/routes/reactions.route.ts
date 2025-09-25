import { Router } from 'express';
import { ReactionController } from '../controllers/reaction.controller';
import { authenticateToken } from '../middlewares/auth';
import { asyncWrapper } from '../middlewares/errorHandler';

const router = Router();

// Middleware d'authentification pour toutes les routes
router.use(authenticateToken);

// Routes pour les réactions
router.post('/add', asyncWrapper(ReactionController.addReaction));
router.delete('/remove', asyncWrapper(ReactionController.removeReaction));
router.get('/message/:messageId', asyncWrapper(ReactionController.getMessageReactions));
router.get('/user/:messageId', asyncWrapper(ReactionController.getUserReactionsOnMessage));
router.get('/count/:messageId', asyncWrapper(ReactionController.getMessageReactionCount));
router.get(
  '/workspace/:workspaceId/popular',
  asyncWrapper(ReactionController.getWorkspacePopularReactions)
);
router.get(
  '/workspace/:workspaceId/stats',
  asyncWrapper(ReactionController.getWorkspaceReactionStats)
);

export default router;
