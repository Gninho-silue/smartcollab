import { UpdateStatusData, UserStatus, UserStatusWithUser } from '../types/chat';

class StatusService {
  private API_BASE_URL = 'http://localhost:3001/api/status';

  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('smartcollab_token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  // Mettre à jour le statut d'un utilisateur
  async updateUserStatus(workspaceId: string, statusData: UpdateStatusData): Promise<UserStatus> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/workspace/${workspaceId}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(statusData)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error updating user status:', error);
      throw error;
    }
  }

  // Obtenir le statut d'un utilisateur
  async getUserStatus(userId: string, workspaceId: string): Promise<UserStatus> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/user/${userId}/workspace/${workspaceId}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error getting user status:', error);
      throw error;
    }
  }

  // Obtenir tous les statuts d'un workspace
  async getWorkspaceStatuses(workspaceId: string): Promise<UserStatusWithUser[]> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/workspace/${workspaceId}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      const result = await response.json();
      return result.data.statuses;
    } catch (error) {
      console.error('Error getting workspace statuses:', error);
      throw error;
    }
  }

  // Mettre à jour l'activité d'un utilisateur
  async updateUserActivity(workspaceId: string): Promise<void> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/workspace/${workspaceId}/activity`, {
        method: 'POST',
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }
    } catch (error) {
      console.error('Error updating user activity:', error);
      throw error;
    }
  }

  // Marquer un utilisateur comme absent
  async markUserAway(workspaceId: string): Promise<void> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/workspace/${workspaceId}/away`, {
        method: 'POST',
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }
    } catch (error) {
      console.error('Error marking user away:', error);
      throw error;
    }
  }

  // Marquer un utilisateur comme occupé
  async markUserBusy(workspaceId: string): Promise<void> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/workspace/${workspaceId}/busy`, {
        method: 'POST',
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }
    } catch (error) {
      console.error('Error marking user busy:', error);
      throw error;
    }
  }

  // Marquer un utilisateur comme "ne pas déranger"
  async markUserDnd(workspaceId: string): Promise<void> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/workspace/${workspaceId}/dnd`, {
        method: 'POST',
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }
    } catch (error) {
      console.error('Error marking user DND:', error);
      throw error;
    }
  }

  // Marquer un utilisateur comme hors ligne
  async markUserOffline(workspaceId: string): Promise<void> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/workspace/${workspaceId}/offline`, {
        method: 'POST',
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }
    } catch (error) {
      console.error('Error marking user offline:', error);
      throw error;
    }
  }

  // Obtenir les utilisateurs en ligne d'un workspace
  async getOnlineUsers(workspaceId: string): Promise<UserStatusWithUser[]> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/workspace/${workspaceId}/online`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error getting online users:', error);
      throw error;
    }
  }

  // Obtenir les utilisateurs absents d'un workspace
  async getAwayUsers(workspaceId: string): Promise<UserStatusWithUser[]> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/workspace/${workspaceId}/away`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error getting away users:', error);
      throw error;
    }
  }

  // Obtenir les statistiques des statuts pour un workspace
  async getWorkspaceStatusStats(workspaceId: string): Promise<any> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/workspace/${workspaceId}/stats`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error getting status stats:', error);
      throw error;
    }
  }

  // Définir un statut personnalisé
  async setCustomStatus(workspaceId: string, customStatus: string): Promise<UserStatus> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/workspace/${workspaceId}/custom`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ custom_status: customStatus })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error setting custom status:', error);
      throw error;
    }
  }

  // Obtenir le statut actuel de l'utilisateur connecté
  async getCurrentUserStatus(workspaceId: string): Promise<UserStatus | null> {
    try {
      const token = localStorage.getItem('smartcollab_token');
      if (!token) return null;

      // Décoder le token pour obtenir l'ID utilisateur
      const payload = this.decodeToken(token);
      if (!payload || !payload.userId) return null;

      return await this.getUserStatus(payload.userId, workspaceId);
    } catch (error) {
      console.error('Error getting current user status:', error);
      return null;
    }
  }

  // Décoder un token JWT (sans vérification de signature)
  private decodeToken(token: string): any {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      return JSON.parse(jsonPayload);
    } catch {
      return null;
    }
  }
}

export default new StatusService();
