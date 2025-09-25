import { Document, CreateDocumentData, UpdateDocumentData, DocumentOperation } from '../types';

class DocumentService {
  private API_BASE_URL = 'http://localhost:3001';

  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('smartcollab_token');  
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  // Créer un nouveau document
  async createDocument(data: CreateDocumentData): Promise<Document> {
    try {
      
      const response = await fetch(`${this.API_BASE_URL}/api/documents`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { message: errorText || `Erreur ${response.status}` };
        }
        
        throw new Error(errorData.message || `Erreur ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      return result.data.document;
    } catch (error) {
      console.error('Erreur lors de la création du document:', error);
      throw error;
    }
  }

  // Récupérer tous les documents d'un workspace
  async getWorkspaceDocuments(workspaceId: string): Promise<Document[]> {
    try {
      
      const response = await fetch(`${this.API_BASE_URL}/api/documents/workspace/${workspaceId}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { message: errorText || `Erreur ${response.status}` };
        }
        
        throw new Error(errorData.message || `Erreur ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      return result.data.documents || [];
    } catch (error) {
      console.error('Erreur lors de la récupération des documents:', error);
      throw error;
    }
  }

  // Récupérer un document par ID
  async getDocumentById(documentId: string): Promise<Document> {
    try {
      
      const response = await fetch(`${this.API_BASE_URL}/api/documents/${documentId}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorText = await response.text();
        
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { message: errorText || `Erreur ${response.status}` };
        }
        
        throw new Error(errorData.message || `Erreur ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      return result.data.document;
    } catch (error) {
      console.error('Erreur lors de la récupération du document:', error);
      throw error;
    }
  }

  // Mettre à jour un document
  async updateDocument(documentId: string, data: UpdateDocumentData): Promise<Document> {
    try {
      
      const response = await fetch(`${this.API_BASE_URL}/api/documents/${documentId}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { message: errorText || `Erreur ${response.status}` };
        }
        
        throw new Error(errorData.message || `Erreur ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      return result.data.document;
    } catch (error) {
      console.error('Erreur lors de la mise à jour du document:', error);
      throw error;
    }
  }

  // Supprimer un document
  async deleteDocument(documentId: string): Promise<void> {
    try {      
      const response = await fetch(`${this.API_BASE_URL}/api/documents/${documentId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { message: errorText || `Erreur ${response.status}` };
        }
        
        throw new Error(errorData.message || `Erreur ${response.status}: ${errorText}`);
      }

     
    } catch (error) {
      console.error('Erreur lors de la suppression du document:', error);
      throw error;
    }
  }

  // Appliquer une opération OT
  async applyOperation(documentId: string, operation: DocumentOperation): Promise<void> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/documents/${documentId}/operations`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(operation)
      });

      if (!response.ok) {
        const errorText = await response.text();
        
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { message: errorText || `Erreur ${response.status}` };
        }
        
        throw new Error(errorData.message || `Erreur ${response.status}: ${errorText}`);
      }

    } catch (error) {
      console.error('Erreur lors de l\'application de l\'opération OT:', error);
      throw error;
    }
  }

  // Récupérer les opérations d'un document
  async getDocumentOperations(documentId: string): Promise<DocumentOperation[]> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/documents/${documentId}/operations`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorText = await response.text();
        
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { message: errorText || `Erreur ${response.status}` };
        }
        
        throw new Error(errorData.message || `Erreur ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      return result.data.operations || [];
    } catch (error) {
      console.error('Erreur lors de la récupération des opérations:', error);
      throw error;
    }
  }

  // Rechercher des documents
  async searchDocuments(workspaceId: string, query: string): Promise<Document[]> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/documents/search?workspaceId=${workspaceId}&q=${encodeURIComponent(query)}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorText = await response.text();
        
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { message: errorText || `Erreur ${response.status}` };
        }
        
        throw new Error(errorData.message || `Erreur ${response.status}: ${errorText}`);
      }

      const result = await response.json();
      
      return result.data.documents || [];
    } catch (error) {
      console.error('Erreur lors de la recherche des documents:', error);
      throw error;
    }
  }

  // Obtenir les statistiques des documents
  async getDocumentStats(workspaceId: string): Promise<{
    total: number;
    byType: Record<string, number>;
    recentActivity: number;
  }> {
    try {
      
      
      const response = await fetch(`${this.API_BASE_URL}/api/documents/stats/${workspaceId}`, {
        headers: this.getAuthHeaders()
      });

      
      if (!response.ok) {
        const errorText = await response.text();
        
        
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { message: errorText || `Erreur ${response.status}` };
        }
        
        throw new Error(errorData.message || `Erreur ${response.status}: ${errorText}`);
      }

      const result = await response.json(); 
      return result.data;
    } catch (error) {
      console.error('Erreur lors de la récupération des statistiques:', error);
      throw error;
    }
  }
}

export default new DocumentService();
