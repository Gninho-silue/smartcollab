import { ChatFile, CreateFileData } from '../types/chat';

class FileService {
  private API_BASE_URL = 'http://localhost:3001/api/files';

  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('smartcollab_token');
    return {
      'Authorization': `Bearer ${token}`
    };
  }

  // Uploader un fichier
  async uploadFile(file: File, messageId: string): Promise<ChatFile> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('message_id', messageId);

      const response = await fetch(`${this.API_BASE_URL}/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('smartcollab_token')}`
        },
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error uploading file:', error);
      throw error;
    }
  }

  // Obtenir les fichiers d'un message
  async getMessageFiles(messageId: string): Promise<ChatFile[]> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/message/${messageId}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      const result = await response.json();
      return result.data.files;
    } catch (error) {
      console.error('Error getting message files:', error);
      throw error;
    }
  }

  // Obtenir un fichier par son ID
  async getFileById(fileId: string): Promise<ChatFile> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/${fileId}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error getting file by ID:', error);
      throw error;
    }
  }

  // Télécharger un fichier
  async downloadFile(fileId: string): Promise<Blob> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/${fileId}/download`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      return await response.blob();
    } catch (error) {
      console.error('Error downloading file:', error);
      throw error;
    }
  }

  // Supprimer un fichier
  async deleteFile(fileId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/${fileId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      const result = await response.json();
      return result.success;
    } catch (error) {
      console.error('Error deleting file:', error);
      throw error;
    }
  }

  // Obtenir les statistiques des fichiers pour un workspace
  async getWorkspaceFileStats(workspaceId: string): Promise<any> {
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
      console.error('Error getting file stats:', error);
      throw error;
    }
  }

  // Nettoyer les fichiers orphelins
  async cleanupOrphanedFiles(workspaceId: string): Promise<any> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/cleanup`, {
        method: 'POST',
        headers: {
          ...this.getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ workspaceId })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Unknown error' }));
        throw new Error(errorData.error || errorData.message || `Error ${response.status}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('Error cleaning up orphaned files:', error);
      throw error;
    }
  }

  // Créer un lien de téléchargement direct
  getDownloadUrl(fileId: string): string {
    const token = localStorage.getItem('smartcollab_token');
    return `${this.API_BASE_URL}/${fileId}/download?token=${token}`;
  }

  // Obtenir l'URL d'affichage pour les images
  getImageUrl(fileId: string): string {
    const token = localStorage.getItem('smartcollab_token');
    return `${this.API_BASE_URL}/${fileId}/view?token=${token}`;
  }
}

export default new FileService();
