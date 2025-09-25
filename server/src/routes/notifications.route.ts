import { Router } from 'express';
import { NotificationController } from '../controllers/notification.controller';
import { authenticateToken } from '../middlewares/auth';
import { validateParams, validateQuery, validateRequest } from '../middlewares/validation';
import { filterSchemas, notificationSchemas, paginationSchemas } from '../validators/schemas';
import { asyncWrapper } from '../middlewares/errorHandler';

const router = Router();

// Middleware d'authentification pour toutes les routes
router.use(authenticateToken);

// Routes pour obtenir les notifications d'un utilisateur
router.get(
  '/:userId',
  validateParams(notificationSchemas.getById),
  validateQuery(notificationSchemas.getUserNotifications),
  asyncWrapper(NotificationController.getUserNotifications)
);

// Routes pour marquer une notification comme lue
router.put(
  '/:notificationId/read',
  validateRequest(notificationSchemas.markAsRead),
  asyncWrapper(NotificationController.markNotificationAsRead)
);

// Routes pour marquer toutes les notifications comme lues
router.put(
  '/read-all/:userId',
  validateRequest(notificationSchemas.markAllAsRead),
  asyncWrapper(NotificationController.markAllNotificationsAsRead)
);

// Routes pour créer une nouvelle notification
router.post(
  '/',
  validateRequest(notificationSchemas.create),
  asyncWrapper(NotificationController.createNotification)
);

// Routes pour supprimer une notification
router.delete(
  '/:notificationId',
  validateRequest(notificationSchemas.delete),
  asyncWrapper(NotificationController.deleteNotification)
);

// Routes pour obtenir les statistiques des notifications
router.get(
  '/stats/:userId',
  validateQuery(filterSchemas.query),
  asyncWrapper(NotificationController.getNotificationStats)
);

// Routes pour mettre à jour les préférences de notification
router.put(
  '/preferences/:userId',
  validateRequest(notificationSchemas.updatePreferences),
  asyncWrapper(NotificationController.updateNotificationPreferences)
);

// Routes pour obtenir les préférences de notification
router.get(
  '/preferences/:userId',
  validateParams(notificationSchemas.getById),
  asyncWrapper(NotificationController.getNotificationPreferences)
);

// Routes pour envoyer des notifications push
router.post(
  '/push',
  validateRequest(notificationSchemas.pushNotification),
  asyncWrapper(NotificationController.sendPushNotification)
);

// Routes pour obtenir l'historique des notifications
router.get(
  '/history/:userId',
  validateParams(notificationSchemas.getById),
  validateQuery(paginationSchemas.query),
  validateQuery(filterSchemas.query),
  asyncWrapper(NotificationController.getNotificationHistory)
);

// Routes pour créer une notification intelligente
router.post(
  '/smart',
  validateRequest(notificationSchemas.smartNotification),
  asyncWrapper(NotificationController.createSmartNotification)
);

// Routes pour générer un digest quotidien
router.post(
  '/digest/:userId/:workspaceId',
  validateParams(notificationSchemas.generateDigest),
  asyncWrapper(NotificationController.generateDailyDigest)
);

// Routes pour rechercher dans les notifications
router.get(
  '/search/:userId',
  validateParams(notificationSchemas.getById),
  validateQuery(notificationSchemas.search),
  asyncWrapper(NotificationController.searchNotifications)
);

export default router;
