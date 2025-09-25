import { Router } from 'express';
import { AIController } from '../controllers/ai.controller';
import { authenticateToken, requireWorkspaceAccess } from '../middlewares/auth';
import { validateQuery, validateRequest } from '../middlewares/validation';
import { aiSchemas } from '../validators/schemas';
import { asyncWrapper } from '../middlewares/errorHandler';

const router = Router();

// Routes pour le statut du service IA (pas d'authentification requise)
router.get('/status', asyncWrapper(AIController.getAIStatus));

// Middleware d'authentification pour toutes les autres routes
router.use(authenticateToken);

// Routes pour l'analyse des patterns de productivité
router.post(
  '/analyze/:userId/:workspaceId',
  requireWorkspaceAccess,
  validateRequest(aiSchemas.analyze),
  asyncWrapper(AIController.analyzeProductivityPatterns)
);

// Routes pour la génération de suggestions
router.post(
  '/suggestions',
  validateRequest(aiSchemas.suggestions),
  asyncWrapper(AIController.generateSuggestions)
);

// Routes pour l'analyse de l'efficacité de collaboration
router.get(
  '/collaboration/:workspaceId',
  requireWorkspaceAccess,
  validateQuery(aiSchemas.analyze),
  asyncWrapper(AIController.analyzeCollaborationEffectiveness)
);

// Routes pour les recommandations personnalisées
router.get(
  '/recommendations/:userId/:workspaceId',
  requireWorkspaceAccess,
  validateQuery(aiSchemas.analyze),
  asyncWrapper(AIController.getPersonalizedRecommendations)
);

// Routes pour l'analyse de sentiment des messages
router.post(
  '/sentiment',
  validateRequest(aiSchemas.suggestions),
  asyncWrapper(AIController.analyzeMessageSentiment)
);

// Routes pour l'optimisation du planning de travail
router.post(
  '/schedule/:userId/:workspaceId',
  requireWorkspaceAccess,
  validateRequest(aiSchemas.analyze),
  asyncWrapper(AIController.optimizeWorkSchedule)
);

// Routes pour la détection d'anomalies
router.get(
  '/anomalies/:userId/:workspaceId',
  requireWorkspaceAccess,
  validateQuery(aiSchemas.analyze),
  asyncWrapper(AIController.detectWorkPatternAnomalies)
);

// AI Chat Assistant
router.post(
  '/chat-assistant',
  validateRequest(aiSchemas.chatAssistant),
  asyncWrapper(AIController.chatAssistant)
);

// Auto-summaries
router.post(
  '/auto-summary',
  validateRequest(aiSchemas.autoSummary),
  asyncWrapper(AIController.generateAutoSummary)
);

// Smart Suggestions
router.post(
  '/smart-suggestions/:workspaceId/:userId',
  requireWorkspaceAccess,
  validateRequest(aiSchemas.smartSuggestions),
  asyncWrapper(AIController.getSmartSuggestions)
);

router.get('/insights/:userId/:workspaceId/cached', asyncWrapper(AIController.getCachedInsights));

router.post('/insights/:userId/:workspaceId/cache', asyncWrapper(AIController.cacheInsights));

router.post('/suggestions/generate', asyncWrapper(AIController.generateAISuggestions));

router.post('/message/analyze-intent', asyncWrapper(AIController.analyzeMessageIntent));

router.post('/message/extract-entities', asyncWrapper(AIController.extractEntities));

router.post('/suggestions/contextual', asyncWrapper(AIController.generateContextualSuggestions));

export default router;
