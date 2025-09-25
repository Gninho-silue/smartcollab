import { ChatRoom } from "../types";

class ChatService {
  private API_BASE_URL = 'http://localhost:3001/api/chat';  

  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('smartcollab_token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  // ✅ Créer une salle de chat
  async createChatRoom(data: {
    name: string;
    description?: string;
    type: string;
    workspace_id: string;
    created_by: string;
    members: string[];
    settings?: any;
  }): Promise<ChatRoom> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/rooms`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        throw new Error('Failed to create chat room');
      }

      const result = await response.json();
      return result.data.chatRoom;
    } catch (error) {
      console.error('Error creating chat room:', error);
      throw error;
    }
  }

  // ✅ Récupérer les salles de chat d'un workspace
  async getWorkspaceChatRooms(workspaceId: string): Promise<ChatRoom[]> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/workspaces/${workspaceId}/rooms`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to get workspace chat rooms');
      }

      const result = await response.json();
      return result.data.chatRooms;
    } catch (error) {
      console.error('Error getting workspace chat rooms:', error);
      throw error;
    }
  }

  // ✅ Rejoindre une salle de chat
  async joinChatRoom(roomId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/rooms/${roomId}/join`, {
        method: 'POST',
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to join chat room');
      }

      const result = await response.json();
      return result.success;
    } catch (error) {
      console.error('Error joining chat room:', error);
      throw error;
    }
  }

  // ✅ Quitter une salle de chat
  async leaveChatRoom(roomId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/rooms/${roomId}/leave`, {
        method: 'POST',
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to leave chat room');
      }

      const result = await response.json();
      return result.success;
    } catch (error) {
      console.error('Error leaving chat room:', error);
      throw error;
    }
  }

  // ✅ Modifier une salle de chat
  async updateChatRoom(roomId: string, updates: Partial<ChatRoom>): Promise<ChatRoom> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/rooms/${roomId}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(updates)
      });

      if (!response.ok) {
        throw new Error('Failed to update chat room');
      }

      const result = await response.json();
      return result.data.chatRoom;
    } catch (error) {
      console.error('Error updating chat room:', error);
      throw error;
    }
  }

  // ✅ Supprimer une salle de chat
  async deleteChatRoom(roomId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/rooms/${roomId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to delete chat room');
      }

      const result = await response.json();
      return result.success;
    } catch (error) {
      console.error('Error deleting chat room:', error);
      throw error;
    }
  }

  // 📝 MESSAGES DE CHAT
  // ✅ Envoyer un message
  async sendMessage(roomId: string, content: string, messageType: string = 'text', replyTo?: string): Promise<any> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/rooms/${roomId}/messages`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          content,
          message_type: messageType, // ✅ snake_case pour correspondre au backend
          reply_to: replyTo,         // ✅ snake_case pour correspondre au backend
          metadata: {}
        })
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const result = await response.json();
      return result.data.message;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }

  // ✅ Récupérer les messages d'une salle
  async getRoomMessages(roomId: string, limit: number = 50, offset: number = 0): Promise<any[]> {
    try {
      const response = await fetch(
        `${this.API_BASE_URL}/rooms/${roomId}/messages?limit=${limit}&offset=${offset}`,
        {
          method: 'GET',
          headers: this.getAuthHeaders()
        }
      );

      if (!response.ok) {
        throw new Error('Failed to get room messages');
      }

      const result = await response.json();
      return result.data.messages;
    } catch (error) {
      console.error('Error getting room messages:', error);
      throw error;
    }
  }

  // ✅ Modifier un message
  async editMessage(messageId: string, newContent: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/messages/${messageId}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ content: newContent })
      });

      if (!response.ok) {
        throw new Error('Failed to edit message');
      }

      const result = await response.json();
      return result.success;
    } catch (error) {
      console.error('Error editing message:', error);
      throw error;
    }
  }

  // ✅ Supprimer un message
  async deleteMessage(messageId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/messages/${messageId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to delete message');
      }

      const result = await response.json();
      return result.success;
    } catch (error) {
      console.error('Error deleting message:', error);
      throw error;
    }
  }

  // ✅ Récupérer les membres d'une salle de chat
  async getChatRoomMembers(roomId: string): Promise<any[]> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/rooms/${roomId}/members`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to get chat room members');
      }

      const result = await response.json();
      return result.data.members || [];
    } catch (error) {
      console.error('Error getting chat room members:', error);
      throw error;
    }
  }
}

export default new ChatService();
