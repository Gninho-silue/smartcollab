import { 
  ApiResponse, 
  Task, 
  CreateTaskData, 
  UpdateTaskData, 
  TaskFilter, 
  TaskAnalytics, 
  TaskSuggestions, 
  UpcomingDeadlines 
} from '../types';

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

class TaskService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('smartcollab_token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  // Créer une nouvelle tâche
  async createTask(data: CreateTaskData): Promise<Task> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        throw new Error('Failed to create task');
      }

      const result: ApiResponse<Task> = await response.json();
      return result.data!;
    } catch (error) {
      console.error('Error creating task:', error);
      throw error;
    }
  }

  // Obtenir une tâche par ID
  async getTaskById(taskId: string): Promise<Task> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks/${taskId}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to get task');
      }

      const result: ApiResponse<Task> = await response.json();
      return result.data!;
    } catch (error) {
      console.error('Error getting task:', error);
      throw error;
    }
  }

  // Obtenir toutes les tâches d'un workspace
  async getWorkspaceTasks(workspaceId: string, filter?: TaskFilter): Promise<Task[]> {
    try {
      const queryParams = new URLSearchParams();
      if (filter) {
        Object.entries(filter).forEach(([key, value]) => {
          if (value !== undefined && value !== null) {
            if (Array.isArray(value)) {
              queryParams.append(key, value.join(','));
            } else {
              queryParams.append(key, value.toString());
            }
          }
        });
      }

      const url = `${API_BASE_URL}/api/workspace/${workspaceId}/tasks${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
      
      const response = await fetch(url, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to get workspace tasks');
      }

      const result: ApiResponse<Task[]> = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error getting workspace tasks:', error);
      throw error;
    }
  }

  // Obtenir les tâches de l'utilisateur connecté
  async getUserTasks(): Promise<Task[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks/user`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to get user tasks');
      }

      const result: ApiResponse<Task[]> = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error getting user tasks:', error);
      throw error;
    }
  }

  // Mettre à jour une tâche
  async updateTask(taskId: string, data: UpdateTaskData): Promise<Task> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        throw new Error('Failed to update task');
      }

      const result: ApiResponse<Task> = await response.json();
      return result.data!;
    } catch (error) {
      console.error('Error updating task:', error);
      throw error;
    }
  }

  // Supprimer une tâche
  async deleteTask(taskId: string): Promise<void> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks/${taskId}`, {
        method: 'DELETE',
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.error || `HTTP ${response.status}: ${response.statusText}`;
        throw new Error(errorMessage);
      }
    } catch (error) {
      console.error('Error deleting task:', error);
      throw error;
    }
  }

  // Changer le statut d'une tâche
  async changeTaskStatus(taskId: string, status: string): Promise<Task> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks/${taskId}/status`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ status })
      });

      if (!response.ok) {
        throw new Error('Failed to change task status');
      }

      const result: ApiResponse<Task> = await response.json();
      return result.data!;
    } catch (error) {
      console.error('Error changing task status:', error);
      throw error;
    }
  }

  // Assigner une tâche
  async assignTask(taskId: string, assignedTo: string): Promise<Task> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks/${taskId}/assign`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ assigned_to: assignedTo })
      });

      if (!response.ok) {
        throw new Error('Failed to assign task');
      }

      const result: ApiResponse<Task> = await response.json();
      return result.data!;
    } catch (error) {
      console.error('Error assigning task:', error);
      throw error;
    }
  }

  // Rechercher des tâches
  async searchTasks(workspaceId: string, query: string): Promise<Task[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks/workspace/${workspaceId}/search?q=${encodeURIComponent(query)}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to search tasks');
      }

      const result: ApiResponse<{ tasks: Task[] }> = await response.json();
      return result.data?.tasks || [];
    } catch (error) {
      console.error('Error searching tasks:', error);
      throw error;
    }
  }

  // 🚀 NOUVELLES FONCTIONNALITÉS AVANCÉES

  // Obtenir les analytics des tâches
  async getTaskAnalytics(workspaceId: string, userId?: string): Promise<TaskAnalytics> {
    try {
      const url = userId 
        ? `${API_BASE_URL}/api/tasks/workspace/${workspaceId}/analytics?userId=${userId}`
        : `${API_BASE_URL}/api/tasks/workspace/${workspaceId}/analytics`;
      
      const response = await fetch(url, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to get task analytics');
      }

      const result: ApiResponse<TaskAnalytics> = await response.json();
      return result.data!;
    } catch (error) {
      console.error('Error getting task analytics:', error);
      throw error;
    }
  }

  // Obtenir les suggestions de tâches
  async getTaskSuggestions(workspaceId: string, userId: string): Promise<TaskSuggestions> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks/workspace/${workspaceId}/suggestions/${userId}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to get task suggestions');
      }

      const result: ApiResponse<TaskSuggestions> = await response.json();
      return result.data!;
    } catch (error) {
      console.error('Error getting task suggestions:', error);
      throw error;
    }
  }

  // Obtenir les deadlines à venir
  async getUpcomingDeadlines(workspaceId: string, days: number = 7): Promise<UpcomingDeadlines> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks/workspace/${workspaceId}/deadlines?days=${days}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to get upcoming deadlines');
      }

      const result: ApiResponse<UpcomingDeadlines> = await response.json();
      return result.data!;
    } catch (error) {
      console.error('Error getting upcoming deadlines:', error);
      throw error;
    }
  }

  // Mettre à jour la progression d'une tâche
  async updateTaskProgress(taskId: string, progressData: {
    status?: string;
    actual_time?: number;
    notes?: string;
    completed_at?: Date;
  }): Promise<Task> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks/${taskId}/progress`, {
        method: 'PATCH',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(progressData)
      });

      if (!response.ok) {
        throw new Error('Failed to update task progress');
      }

      const result: ApiResponse<Task> = await response.json();
      return result.data!;
    } catch (error) {
      console.error('Error updating task progress:', error);
      throw error;
    }
  }

  // Obtenir les tags populaires
  async getPopularTags(workspaceId: string, limit: number = 10): Promise<Array<{ tag: string; count: number }>> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks/workspace/${workspaceId}/tags?limit=${limit}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to get popular tags');
      }

      const result: ApiResponse<Array<{ tag: string; count: number }>> = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error getting popular tags:', error);
      throw error;
    }
  }
}

export default new TaskService();
