import { ApiResponse } from '../types';

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

class AIService {
  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('smartcollab_token');
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  }

  // 🤖 AI Chat Assistant
  async chatAssistant(data: {
    message: string;
    workspaceId: string;
    roomId: string;
    recentMessages?: any[];
  }): Promise<{
    response: string;
    suggestions?: string[];
    actionType?: 'summary' | 'suggestion' | 'analysis' | 'general';
    confidence: number;
  }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/ai/chat-assistant`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        throw new Error('Failed to get AI response');
      }

      const result: ApiResponse<{
        response: string;
        suggestions?: string[];
        actionType?: 'summary' | 'suggestion' | 'analysis' | 'general';
        confidence: number;
      }> = await response.json();

      return result.data!;
    } catch (error) {
      console.error('Error in AI chat assistant:', error);
      throw error;
    }
  }

  // 📝 Auto-summaries
  async generateAutoSummary(data: {
    workspaceId: string;
    roomId: string;
    messages: any[];
    summaryType?: 'daily' | 'weekly' | 'conversation' | 'meeting';
    timeRange?: string;
  }): Promise<{
    summary: string;
    keyPoints: string[];
    actionItems: string[];
    participants: string[];
    sentiment: 'positive' | 'neutral' | 'negative';
    confidence: number;
  }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/ai/auto-summary`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(data)
      });

      if (!response.ok) {
        throw new Error('Failed to generate auto-summary');
      }

      const result: ApiResponse<{
        summary: string;
        keyPoints: string[];
        actionItems: string[];
        participants: string[];
        sentiment: 'positive' | 'neutral' | 'negative';
        confidence: number;
      }> = await response.json();

      return result.data!;
    } catch (error) {
      console.error('Error generating auto-summary:', error);
      throw error;
    }
  }

  // 💡 Smart Suggestions
  async getSmartSuggestions(workspaceId: string, userId: string, data?: {
    recentActivity?: any[];
    currentTasks?: any[];
    teamMetrics?: any;
  }): Promise<{
    productivity: string[];
    collaboration: string[];
    tasks: string[];
    insights: string[];
    priority: 'high' | 'medium' | 'low';
  }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/ai/smart-suggestions/${workspaceId}/${userId}`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(data || {})
      });

      if (!response.ok) {
        throw new Error('Failed to get smart suggestions');
      }

      const result: ApiResponse<{
        productivity: string[];
        collaboration: string[];
        tasks: string[];
        insights: string[];
        priority: 'high' | 'medium' | 'low';
      }> = await response.json();

      return result.data!;
    } catch (error) {
      console.error('Error getting smart suggestions:', error);
      throw error;
    }
  }

  // 📊 Productivity Analysis
  async analyzeProductivityPatterns(userId: string, workspaceId: string): Promise<any[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/ai/analyze/${userId}/${workspaceId}`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ userId, workspaceId })
      });

      if (!response.ok) {
        throw new Error('Failed to analyze productivity patterns');
      }

      const result: ApiResponse<any[]> = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error analyzing productivity patterns:', error);
      throw error;
    }
  }

  // 🎯 Team Suggestions
  async generateTeamSuggestions(context: string): Promise<any[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/ai/suggestions`, {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ context })
      });

      if (!response.ok) {
        throw new Error('Failed to generate team suggestions');
      }

      const result: ApiResponse<any[]> = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error generating team suggestions:', error);
      throw error;
    }
  }

  // 📈 Collaboration Analysis
  async analyzeCollaborationEffectiveness(workspaceId: string): Promise<any[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/ai/collaboration/${workspaceId}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to analyze collaboration effectiveness');
      }

      const result: ApiResponse<any[]> = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error analyzing collaboration effectiveness:', error);
      throw error;
    }
  }

  // 🔍 Personalized Recommendations
  async getPersonalizedRecommendations(userId: string, workspaceId: string, category: string = 'productivity'): Promise<any[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/ai/recommendations/${userId}/${workspaceId}?category=${category}`, {
        headers: this.getAuthHeaders()
      });

      if (!response.ok) {
        throw new Error('Failed to get personalized recommendations');
      }

      const result: ApiResponse<any[]> = await response.json();
      return result.data || [];
    } catch (error) {
      console.error('Error getting personalized recommendations:', error);
      throw error;
    }
  }

  // 📊 AI Status
  async getAIStatus(): Promise<{
    status: 'online' | 'offline';
    services: string[];
    lastUpdate: Date;
  }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/ai/status`);

      if (!response.ok) {
        throw new Error('Failed to get AI status');
      }

      const result: ApiResponse<{
        status: 'online' | 'offline';
        services: string[];
        lastUpdate: Date;
      }> = await response.json();

      return result.data || {
        status: 'offline',
        services: [],
        lastUpdate: new Date()
      };
    } catch (error) {
      console.error('Error getting AI status:', error);
      return {
        status: 'offline',
        services: [],
        lastUpdate: new Date()
      };
    }
  }
}

export default new AIService();
