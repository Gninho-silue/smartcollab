import { Notification, NotificationPreferences, NotificationFilter } from '../types';

class NotificationService {
    private API_BASE_URL = 'http://localhost:3001';

  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('smartcollab_token');
    console.log('🔍 Debug: Token récupéré:', token ? `${token.substring(0, 20)}...` : 'AUCUN TOKEN');
    
    if (!token) {
      console.error('❌ Aucun token trouvé dans localStorage');
    }
    
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  // Récupérer les notifications d'un utilisateur
  async getUserNotifications(userId: string, filters: NotificationFilter = {}): Promise<Notification[]> {
    try {
      console.log('🔍 Debug: getUserNotifications appelé avec userId:', userId);
      console.log('🔍 Debug: API_BASE_URL:', this.API_BASE_URL);
      
      const queryParams = new URLSearchParams();
      if (filters.workspaceId) queryParams.append('workspaceId', filters.workspaceId);
      if (filters.unreadOnly) queryParams.append('unreadOnly', 'true');
      if (filters.limit) queryParams.append('limit', filters.limit.toString());
      if (filters.offset) queryParams.append('offset', filters.offset.toString());
      if (filters.type?.length) queryParams.append('type', filters.type.join(','));
      if (filters.priority?.length) queryParams.append('priority', filters.priority.join(','));
      if (filters.dateFrom) queryParams.append('dateFrom', filters.dateFrom.toISOString());
      if (filters.dateTo) queryParams.append('dateTo', filters.dateTo.toISOString());

      const url = `${this.API_BASE_URL}/api/notifications/${userId}?${queryParams}`;
      console.log('🔍 Debug: URL appelée:', url);

      const response = await fetch(url, {
        headers: this.getAuthHeaders()
      });

      console.log('🔍 Debug: Response status:', response.status);
      console.log('🔍 Debug: Response ok:', response.ok);

      if (!response.ok) {
        const errorData = await response.json();
        console.error('🔍 Debug: Error response:', errorData);
        throw new Error(errorData.message || 'Erreur lors du chargement des notifications');
      }

      const data = await response.json();
      console.log('🔍 Debug: Response data:', data);
      
      // Le backend retourne { notifications, total }, on veut juste le tableau
      return data.data?.notifications || [];
    } catch (error) {
      console.error('Error fetching user notifications:', error);
      throw error;
    }
  }

  // Récupérer les préférences d'un utilisateur
  async getUserPreferences(userId: string): Promise<NotificationPreferences> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/notifications/preferences/${userId}`, {
        headers: this.getAuthHeaders()
      });

      if (response.ok) {
        const data = await response.json();
        return data.data;
      } else {
        // Si pas de préférences, retourner les valeurs par défaut
        return this.getDefaultPreferences(userId);
      }
    } catch (error) {
      console.error('Error fetching user preferences:', error);
      // Fallback aux préférences par défaut
      return this.getDefaultPreferences(userId);
    }
  }

  // Mettre à jour les préférences d'un utilisateur
  async updateUserPreferences(userId: string, preferences: NotificationPreferences): Promise<NotificationPreferences> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/notifications/preferences/${userId}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ preferences })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Erreur lors de la mise à jour des préférences');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error updating user preferences:', error);
      throw error;
    }
  }

  // Marquer une notification comme lue
  async markNotificationAsRead(notificationId: string, userId: string): Promise<void> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/notifications/${notificationId}/read`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ userId })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Erreur lors du marquage comme lu');
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  }

  // Marquer toutes les notifications comme lues
  async markAllNotificationsAsRead(userId: string, workspaceId?: string): Promise<void> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/notifications/read-all/${userId}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ userId, workspaceId })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Erreur lors du marquage comme lu');
      }
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }
  }

  // Supprimer une notification
  async deleteNotification(notificationId: string, userId: string): Promise<void> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/notifications/${notificationId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ userId })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Erreur lors de la suppression');
      }
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw error;
    }
  }

  // Rechercher des notifications
  async searchNotifications(userId: string, query: string, filters: NotificationFilter = {}): Promise<Notification[]> {
    try {
      const queryParams = new URLSearchParams();
      queryParams.append('q', query);
      if (filters.workspaceId) queryParams.append('workspaceId', filters.workspaceId);
      if (filters.unreadOnly) queryParams.append('unreadOnly', 'true');
      if (filters.limit) queryParams.append('limit', filters.limit.toString());
      if (filters.offset) queryParams.append('offset', filters.offset.toString());

      const response = await fetch(`${this.API_BASE_URL}/api/notifications/search/${userId}?${queryParams}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Erreur lors de la recherche');
      }

      const data = await response.json();
      return data.data || [];
    } catch (error) {
      console.error('Error searching notifications:', error);
      throw error;
    }
  }

  // Obtenir les statistiques des notifications
  async getNotificationStats(userId: string, workspaceId?: string): Promise<{
    total: number;
    unread: number;
    byType: Record<string, number>;
    byPriority: Record<string, number>;
  }> {
    try {
      const queryParams = new URLSearchParams();
      if (workspaceId) queryParams.append('workspaceId', workspaceId);

      const response = await fetch(`${this.API_BASE_URL}/api/notifications/stats/${userId}?${queryParams}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Erreur lors du chargement des statistiques');
      }

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('Error fetching notification stats:', error);
      throw error;
    }
  }

  // Préférences par défaut
  private getDefaultPreferences(userId: string): NotificationPreferences {
    return {
      userId,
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
  }
}

export const notificationService = new NotificationService();
export default notificationService;
