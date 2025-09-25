import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import createPrometheusMiddleware from 'express-prometheus-middleware';

// Configuration et services
import { appConfig, validateConfig } from './config/app';
import { closeDatabase, initializeDatabase } from './config/database';
import WebSocketService from './services/websocketService';
import loggerService from './services/loggerService';

// Routes
import apiRoutes from './routes';

// Middlewares
import { errorHandler, notFoundHandler, requestTracker } from './middlewares/errorHandler';
import { corsConfig, securityMiddleware } from './middlewares/security';

// Validation de la configuration
validateConfig();

const app = express();
// Trust reverse proxy headers (needed for correct IPs and HTTPS behind proxies)
app.set('trust proxy', 1);
// Remove Express signature header (defense-in-depth)
app.disable('x-powered-by');
const server = createServer(app);

// Initialisation du service WebSocket
let websocketService: WebSocketService;

// Request tracking (must be first)
app.use(requestTracker);

// Security middlewares
app.use(securityMiddleware);

// CORS
app.use(cors(corsConfig));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Prometheus metrics
if (appConfig.metrics.enabled) {
  const prometheusMetrics = createPrometheusMiddleware({
    metricsPath: appConfig.metrics.path,
    collectDefaultMetrics: appConfig.metrics.collectDefaultMetrics,
    requestDurationBuckets: [0.1, 0.5, 1, 1.5, 2, 3, 5, 10],
  });

  app.use(prometheusMetrics);
}

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0',
    environment: appConfig.server.environment,
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    requestId: (req as any).requestId,
  });
});

// API routes
app.use('/api', apiRoutes);

// 404 handler for unmatched routes
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(errorHandler);

// Initialize WebSocket service
websocketService = new WebSocketService(server);

// Make WebSocket service globally available
declare global {
  var websocketService: WebSocketService;
}
global.websocketService = websocketService;

// Graceful shutdown handlers
const gracefulShutdown = async (signal: string) => {
  loggerService.info(`${signal} received, shutting down gracefully...`);

  try {
    // Close database connections
    await closeDatabase();
    loggerService.info('Database connections closed');

    // Close HTTP server
    server.close(() => {
      loggerService.info('HTTP server closed');
      process.exit(0);
    });

    // Force exit after 30 seconds
    setTimeout(() => {
      loggerService.error('Forced shutdown due to timeout');
      process.exit(1);
    }, 30000);
  } catch (error) {
    loggerService.error('Error during shutdown', {
      error: error instanceof Error ? error : new Error(String(error)),
    });
    process.exit(1);
  }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions and rejections
process.on('uncaughtException', (error: Error) => {
  loggerService.error('Uncaught Exception', { error });
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
  loggerService.error('Unhandled Rejection', {
    error: reason,
    promise: promise.toString(),
  });
  gracefulShutdown('unhandledRejection');
});

// Start server
async function startServer() {
  try {
    // Initialize database
    await initializeDatabase();
    loggerService.info('Database initialized');

    // Start HTTP server
    server.listen(appConfig.server.port, () => {
      loggerService.info(`Server started successfully`, {
        port: appConfig.server.port,
        environment: appConfig.server.environment,
        nodeVersion: process.version,
        pid: process.pid,
      });
    });
  } catch (error) {
    loggerService.error('Failed to start server', {
      error: error instanceof Error ? error : new Error(String(error)),
    });
    process.exit(1);
  }
}

// Start the server
startServer();
