import { useState, useEffect, useCallback } from 'react';
import { useSocket } from './useSocket';
import { useAppStore } from '../store/appStore';
import { Notification, NotificationPreferences, NotificationFilter } from '../types';
import { notificationService } from '../services/notificationService';

interface UseNotificationsReturn {
  // État
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  error: string | null;
  
  // Actions
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: (workspaceId?: string) => Promise<void>;
  deleteNotification: (notificationId: string) => Promise<void>;
  refreshNotifications: () => Promise<void>;
  
  // Préférences
  preferences: NotificationPreferences | null;
  updatePreferences: (prefs: Partial<NotificationPreferences>) => Promise<void>;
  
  // Filtres
  filters: NotificationFilter;
  updateFilters: (newFilters: Partial<NotificationFilter>) => void;
}

export const useNotifications = (): UseNotificationsReturn => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<NotificationFilter>({
    unreadOnly: false,
    limit: 20,
    offset: 0
  });

  const { currentUser } = useAppStore();
  const { socket, connected } = useSocket('http://localhost:3001');

  // Calculer le nombre de notifications non lues
  const unreadCount = Array.isArray(notifications) ? notifications.filter(n => !n.read).length : 0;

  // Récupérer les notifications depuis l'API
  const fetchNotifications = useCallback(async () => {
    if (!currentUser?.id) return;

    setIsLoading(true);
    setError(null);

    try {
      const notifications = await notificationService.getUserNotifications(currentUser.id, filters);
      // ✅ Vérifier que notifications est un tableau
      if (Array.isArray(notifications)) {
        setNotifications(notifications);
      } else {
        console.warn('Notifications is not an array:', notifications);
        setNotifications([]);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur lors du chargement des notifications';
      setError(errorMessage);
      console.error('Error fetching notifications:', err);
      // ✅ En cas d'erreur, initialiser avec un tableau vide
      setNotifications([]);
    } finally {
      setIsLoading(false);
    }
  }, [currentUser?.id, filters]);

  // Récupérer les préférences
  const fetchPreferences = useCallback(async () => {
    if (!currentUser?.id) return;

    try {
      const preferences = await notificationService.getUserPreferences(currentUser.id);
      setPreferences(preferences);
    } catch (err) {
      console.error('Failed to fetch preferences:', err);
      // Fallback aux préférences par défaut
      const defaultPreferences: NotificationPreferences = {
        userId: currentUser.id,
        emailNotifications: true,
        pushNotifications: true,
        desktopNotifications: true,
        aiInsights: true,
        taskReminders: true,
        collaborationRequests: true,
        quietHours: {
          enabled: false,
          start: '22:00',
          end: '08:00'
        },
        frequency: 'immediate'
      };
      setPreferences(defaultPreferences);
    }
  }, [currentUser?.id]);

  // Marquer une notification comme lue
  const markAsRead = useCallback(async (notificationId: string) => {
    if (!currentUser?.id) return;

    try {
      await notificationService.markNotificationAsRead(notificationId, currentUser.id);
      setNotifications(prev => 
        prev.map(n => 
          n.id === notificationId ? { ...n, read: true } : n
        )
      );
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  }, [currentUser?.id]);

  // Marquer toutes les notifications comme lues
  const markAllAsRead = useCallback(async (workspaceId?: string) => {
    if (!currentUser?.id) return;

    try {
      await notificationService.markAllNotificationsAsRead(currentUser.id, workspaceId);
      setNotifications(prev => 
        prev.map(n => ({ ...n, read: true }))
      );
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  }, [currentUser?.id]);

  // Supprimer une notification
  const deleteNotification = useCallback(async (notificationId: string) => {
    if (!currentUser?.id) return;

    try {
      await notificationService.deleteNotification(notificationId, currentUser.id);
      setNotifications(prev => 
        prev.filter(n => n.id !== notificationId)
      );
    } catch (err) {
      console.error('Failed to delete notification:', err);
    }
  }, [currentUser?.id]);

  // Mettre à jour les préférences
  const updatePreferences = useCallback(async (newPrefs: Partial<NotificationPreferences>) => {
    if (!currentUser?.id || !preferences) return;

    try {
      const updatedPreferences = await notificationService.updateUserPreferences(currentUser.id, {
        ...preferences,
        ...newPrefs
      });
      setPreferences(updatedPreferences);
    } catch (err) {
      console.error('Failed to update preferences:', err);
      throw err;
    }
  }, [currentUser?.id, preferences]);

  // Rafraîchir les notifications
  const refreshNotifications = useCallback(async () => {
    await fetchNotifications();
  }, [fetchNotifications]);

  // Mettre à jour les filtres
  const updateFilters = useCallback((newFilters: Partial<NotificationFilter>) => {
    setFilters(prev => ({ ...prev, ...newFilters, offset: 0 }));
  }, []);

  // Écouter les événements WebSocket
  useEffect(() => {
    if (!socket || !connected) return;

    // Demander les notifications au démarrage
    socket.emit('request_notifications', {
      userId: currentUser?.id,
      workspaceId: filters.workspaceId
    });

    // Écouter les mises à jour de notifications
    socket.on('notifications_update', (data: { notifications: Notification[] }) => {
      // ✅ Vérifier que data.notifications est un tableau
      if (Array.isArray(data.notifications)) {
        setNotifications(data.notifications);
      } else {
        console.warn('WebSocket notifications_update: notifications is not an array:', data.notifications);
      }
    });

    // Écouter les nouvelles notifications
    socket.on('new_notification', (data: { notification: Notification }) => {
      // ✅ Vérifier que data.notification existe
      if (data.notification) {
        setNotifications(prev => [data.notification, ...(Array.isArray(prev) ? prev : [])]);
      }
    });

    // Écouter les notifications marquées comme lues
    socket.on('notification_marked_read', (data: { notificationId: string }) => {
      setNotifications(prev => 
        prev.map(n => 
          n.id === data.notificationId ? { ...n, read: true } : n
        )
      );
    });

    // Écouter les erreurs
    socket.on('notification_error', (data: { error: string }) => {
      setError(data.error);
    });

    return () => {
      socket.off('notifications_update');
      socket.off('new_notification');
      socket.off('notification_marked_read');
      socket.off('notification_error');
    };
  }, [socket, connected, currentUser?.id, filters.workspaceId]);

  // Charger les données au démarrage
  useEffect(() => {
    if (currentUser?.id) {
      fetchNotifications();
      fetchPreferences();
    }
  }, [currentUser?.id, fetchNotifications, fetchPreferences]);

  // Rafraîchir quand les filtres changent
  useEffect(() => {
    if (currentUser?.id) {
      fetchNotifications();
    }
  }, [filters, currentUser?.id]);

  return {
    // État
    notifications,
    unreadCount,
    isLoading,
    error,
    
    // Actions
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refreshNotifications,
    
    // Préférences
    preferences,
    updatePreferences,
    
    // Filtres
    filters,
    updateFilters
  };
};
