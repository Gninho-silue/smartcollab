class WorkspaceService {
  private API_BASE_URL = 'http://localhost:3001';

  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('smartcollab_token');
    return {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  }

  // Récupérer tous les workspaces de l'utilisateur
  async getUserWorkspaces(): Promise<any> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/workspace/user`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Erreur inconnue' }));
        throw new Error(errorData.message || `Erreur ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Erreur lors de la récupération des workspaces:', error);
      throw error;
    }
  }

  // Créer un nouveau workspace
  async createWorkspace(workspaceData: { name: string; description?: string }): Promise<any> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/workspace`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(workspaceData)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Erreur inconnue' }));
        throw new Error(errorData.message || `Erreur ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Erreur lors de la création du workspace:', error);
      throw error;
    }
  }

  // Mettre à jour un workspace
  async updateWorkspace(workspaceId: string, workspaceData: { name?: string; description?: string }): Promise<any> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/workspace/${workspaceId}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(workspaceData)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Erreur inconnue' }));
        throw new Error(errorData.message || `Erreur ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Erreur lors de la mise à jour du workspace:', error);
      throw error;
    }
  }

  // Supprimer un workspace
  async deleteWorkspace(workspaceId: string): Promise<any> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/workspace/${workspaceId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Erreur inconnue' }));
        throw new Error(errorData.message || `Erreur ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Erreur lors de la suppression du workspace:', error);
      throw error;
    }
  }

  // Récupérer les membres d'un workspace
  async getWorkspaceMembers(workspaceId: string): Promise<any> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/workspace/${workspaceId}/members`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Erreur inconnue' }));
        throw new Error(errorData.message || `Erreur ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Erreur lors de la récupération des membres:', error);
      throw error;
    }
  }

  // Inviter un nouveau membre
  async inviteMember(workspaceId: string, memberData: { email: string; role: string }): Promise<any> {
    try {
      console.log('🔍 Debug: Invitation data:', { workspaceId, memberData });
      
      // D'abord, récupérer l'ID de l'utilisateur à partir de l'email
      const userResponse = await fetch(`${this.API_BASE_URL}/api/users/by-email/${encodeURIComponent(memberData.email)}`, {
        headers: this.getAuthHeaders()
      });

      if (!userResponse.ok) {
        if (userResponse.status === 404) {
          throw new Error(`Aucun utilisateur trouvé avec l'email ${memberData.email}`);
        }
        const errorData = await userResponse.json().catch(() => ({ message: 'Erreur lors de la recherche de l\'utilisateur' }));
        throw new Error(errorData.message || 'Erreur lors de la recherche de l\'utilisateur');
      }

      const userData = await userResponse.json();
      const userId = userData.data?.user?.id;

      if (!userId) {
        throw new Error('ID utilisateur non trouvé');
      }

      console.log('🔍 Debug: User ID trouvé:', userId);
      
      // Maintenant envoyer l'invitation avec userId
      const response = await fetch(`${this.API_BASE_URL}/api/workspace/${workspaceId}/members`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          userId: userId,
          role: memberData.role
        })
      });

      console.log('🔍 Debug: Response status:', response.status);
      console.log('🔍 Debug: Response ok:', response.ok);

      if (!response.ok) {
        const errorText = await response.text();
        console.log('🔍 Debug: Error response text:', errorText);
        
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { message: errorText || `Erreur ${response.status}` };
        }
        
        throw new Error(errorData.message || `Erreur ${response.status}: ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Erreur lors de l\'invitation:', error);
      throw error;
    }
  }

  // Changer le rôle d'un membre
  async changeMemberRole(workspaceId: string, userId: string, newRole: string): Promise<any> {
    try {
      console.log('🔍 Debug: changeMemberRole appelé avec:', { workspaceId, userId, newRole });
      
      const response = await fetch(`${this.API_BASE_URL}/api/workspace/${workspaceId}/members/${userId}/role`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ role: newRole })
      });

      console.log('🔍 Debug: Response status:', response.status);
      console.log('🔍 Debug: Response ok:', response.ok);

      if (!response.ok) {
        const errorText = await response.text();
        console.log('🔍 Debug: Error response text:', errorText);
        
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { message: errorText || `Erreur ${response.status}` };
        }
        
        throw new Error(errorData.message || `Erreur ${response.status}: ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Erreur lors du changement de rôle:', error);
      throw error;
    }
  }

  // Retirer un membre
  async removeMember(workspaceId: string, userId: string): Promise<any> {
    try {
      const response = await fetch(`${this.API_BASE_URL}/api/workspace/${workspaceId}/members/${userId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: 'Erreur inconnue' }));
        throw new Error(errorData.message || `Erreur ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Erreur lors de la suppression du membre:', error);
      throw error;
    }
  }
}

export default new WorkspaceService();
