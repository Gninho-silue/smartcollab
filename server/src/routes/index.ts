import { Router } from 'express';
import analyticsRoutes from './analytics.route';
import aiRoutes from './ai.route';
import notificationRoutes from './notifications.route';
import authRoutes from './auth.route';
import workspaceRoutes from './workspace.route';
import documentRoutes from './documents.route';
import taskRoutes from './tasks.route';
import chatRoutes from './chat.route';
import reactionRoutes from './reactions.route';
import fileRoutes from './files.route';
import statusRoutes from './status.route';

const router = Router();

// Routes d'authentification (publiques)
router.use('/auth', authRoutes);

// Routes principales de l'API (protégées)
router.use('/analytics', analyticsRoutes);
router.use('/workspace', workspaceRoutes);
router.use('/documents', documentRoutes);
router.use('/tasks', taskRoutes);
router.use('/chat', chatRoutes);
router.use('/ai', aiRoutes);
router.use('/notifications', notificationRoutes);

// Nouvelles routes pour les fonctionnalités avancées du chat
router.use('/reactions', reactionRoutes);
router.use('/files', fileRoutes);
router.use('/status', statusRoutes);

// Route de santé globale
router.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    services: {
      analytics: 'active',
      ai: 'active',
      notifications: 'active',
      chat: {
        reactions: 'active',
        files: 'active',
        status: 'active',
      },
    },
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development',
  });
});

// Route des métriques Prometheus
router.get('/metrics', (req, res) => {
  // Cette route sera gérée par le middleware Prometheus
  res.status(404).json({
    success: false,
    error: 'Metrics endpoint not found',
    timestamp: new Date(),
  });
});

// Route 404 pour les endpoints non trouvés
router.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    path: req.originalUrl,
    method: req.method,
    timestamp: new Date(),
  });
});

export default router;
