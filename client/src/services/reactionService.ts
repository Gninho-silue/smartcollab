import { CreateReactionData, RemoveReactionData, MessageReaction, MessageReactionSummary } from '../types/chat';

class ReactionService {
  private API_BASE_URL = 'http://localhost:3001/api/reactions';

  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('smartcollab_token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  // Ajouter une réaction à un message
  async addReaction(data: CreateReactionData): Promise<MessageReaction> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/add`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error adding reaction:', error);
      throw error;
    }
  }

  // Supprimer une réaction d'un message
  async removeReaction(data: RemoveReactionData): Promise<boolean> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/remove`, {
        method: 'DELETE',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      const result = await response.json();
      return result.success;
    } catch (error) {
      console.error('Error removing reaction:', error);
      throw error;
    }
  }

  // Obtenir toutes les réactions d'un message
  async getMessageReactions(messageId: string): Promise<MessageReaction[]> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/message/${messageId}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      const result = await response.json();
      return result.data.reactions;
    } catch (error) {
      console.error('Error getting message reactions:', error);
      throw error;
    }
  }

  // Obtenir les réactions d'un utilisateur sur un message
  async getUserReactionsOnMessage(messageId: string): Promise<MessageReaction[]> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/user/${messageId}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error getting user reactions:', error);
      throw error;
    }
  }

  // Obtenir le nombre total de réactions pour un message
  async getMessageReactionCount(messageId: string): Promise<number> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/count/${messageId}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      const result = await response.json();
      return result.data.count;
    } catch (error) {
      console.error('Error getting reaction count:', error);
      throw error;
    }
  }

  // Obtenir les réactions populaires d'un workspace
  async getWorkspacePopularReactions(workspaceId: string, limit: number = 10): Promise<MessageReactionSummary[]> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/workspace/${workspaceId}/popular?limit=${limit}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error getting popular reactions:', error);
      throw error;
    }
  }

  // Obtenir les statistiques des réactions pour un workspace
  async getWorkspaceReactionStats(workspaceId: string): Promise<any> {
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
      console.error('Error getting reaction stats:', error);
      throw error;
    }
  }
}

export default new ReactionService();
