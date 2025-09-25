import { Router } from 'express';
import { AnalyticsController } from '../controllers/analytics.controller';
import { authenticateToken, requireWorkspaceAccess } from '../middlewares/auth';
import { validateParams, validateQuery } from '../middlewares/validation';
import { analyticsSchemas, filterSchemas, paginationSchemas } from '../validators/schemas';

const router = Router();

// Middleware d'authentification pour toutes les routes
router.use(authenticateToken);

// Routes pour les métriques utilisateur
router.get(
  '/metrics/:userId/:workspaceId',
  validateParams(analyticsSchemas.metrics),
  validateQuery(filterSchemas.query),
  AnalyticsController.getUserMetrics
);

// Routes pour les analytics d'équipe
router.get(
  '/team/:workspaceId',
  requireWorkspaceAccess,
  validateQuery(analyticsSchemas.teamAnalytics),
  AnalyticsController.getTeamAnalytics
);

// Routes pour les statistiques temps réel
router.get('/realtime/:workspaceId', requireWorkspaceAccess, AnalyticsController.getRealTimeStats);

// Routes pour l'historique des activités
router.get(
  '/activities/:userId/:workspaceId',
  requireWorkspaceAccess,
  validateQuery(paginationSchemas.query),
  validateQuery(filterSchemas.query),
  AnalyticsController.getActivityHistory
);

// Routes pour les insights de productivité
router.get(
  '/productivity/:userId/:workspaceId',
  requireWorkspaceAccess,
  validateQuery(analyticsSchemas.metrics),
  AnalyticsController.getProductivityInsights
);

// Routes pour les métriques de collaboration
router.get(
  '/collaboration/:workspaceId',
  requireWorkspaceAccess,
  validateQuery(analyticsSchemas.teamAnalytics),
  AnalyticsController.getCollaborationMetrics
);

// Routes pour l'export des données
router.get(
  '/export/:workspaceId',
  requireWorkspaceAccess,
  validateQuery(analyticsSchemas.teamAnalytics),
  AnalyticsController.exportAnalytics
);

export default router;
