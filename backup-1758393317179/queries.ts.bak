import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

// API Client Configuration
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor for auth tokens
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Add response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Types
interface ProductivityMetrics {
  userId: string;
  workspaceId: string;
  date: Date;
  focusTime: number;
  interruptions: number;
  tasksCompleted: number;
  collaborationScore: number;
  productivityScore: number;
  moodScore: number;
  energyLevel: number;
}

interface TeamAnalytics {
  workspaceId: string;
  period: 'daily' | 'weekly' | 'monthly';
  teamProductivity: number;
  collaborationIndex: number;
  focusTime: number;
  taskCompletionRate: number;
  memberEngagement: number;
  trends: {
    productivity: 'up' | 'down' | 'stable';
    collaboration: 'up' | 'down' | 'stable';
    engagement: 'up' | 'down' | 'stable';
  };
}

interface AIInsight {
  id: string;
  type: 'productivity' | 'collaboration' | 'focus' | 'recommendation';
  title: string;
  description: string;
  confidence: number;
  actionable: boolean;
  data: any;
  createdAt: Date;
}

interface Notification {
  id: string;
  userId: string;
  workspaceId: string;
  type: 'info' | 'warning' | 'success' | 'error' | 'ai_insight';
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  read: boolean;
  actionRequired: boolean;
  actionUrl?: string;
  createdAt: Date;
}

// Query Keys
export const queryKeys = {
  productivity: {
    metrics: (userId: string, workspaceId: string, date?: string) => 
      ['productivity', 'metrics', userId, workspaceId, date],
    teamAnalytics: (workspaceId: string, period: string) => 
      ['productivity', 'team', workspaceId, period],
    realtimeStats: (workspaceId: string) => 
      ['productivity', 'realtime', workspaceId],
  },
  ai: {
    insights: (userId: string, workspaceId: string) => 
      ['ai', 'insights', userId, workspaceId],
    collaboration: (workspaceId: string) => 
      ['ai', 'collaboration', workspaceId],
    suggestions: (context: any) => 
      ['ai', 'suggestions', JSON.stringify(context)],
  },
  notifications: {
    list: (userId: string, workspaceId?: string) => 
      ['notifications', userId, workspaceId],
  },
} as const;

// API Functions
const productivityApi = {
  getMetrics: async (userId: string, workspaceId: string, date?: string): Promise<ProductivityMetrics> => {
    const response = await apiClient.get(`/analytics/metrics/${userId}/${workspaceId}`, {
      params: date ? { date } : undefined,
    });
    return response.data.data;
  },

  getTeamAnalytics: async (workspaceId: string, period: string = 'weekly'): Promise<TeamAnalytics> => {
    const response = await apiClient.get(`/analytics/team/${workspaceId}`, {
      params: { period },
    });
    return response.data.data;
  },

  getRealtimeStats: async (workspaceId: string) => {
    const response = await apiClient.get(`/analytics/realtime/${workspaceId}`);
    return response.data.data;
  },
};

const aiApi = {
  analyzeProductivity: async (userId: string, workspaceId: string): Promise<AIInsight[]> => {
    const response = await apiClient.post(`/ai/analyze/${userId}/${workspaceId}`);
    return response.data.data;
  },

  analyzeCollaboration: async (workspaceId: string): Promise<AIInsight[]> => {
    const response = await apiClient.get(`/ai/collaboration/${workspaceId}`);
    return response.data.data;
  },

  generateSuggestions: async (context: any): Promise<string> => {
    const response = await apiClient.post('/ai/suggestions', { context });
    return response.data.data;
  },
};

const notificationApi = {
  getNotifications: async (
    userId: string, 
    options: {
      workspaceId?: string;
      unreadOnly?: boolean;
      limit?: number;
      offset?: number;
    } = {}
  ): Promise<{ notifications: Notification[]; total: number }> => {
    const response = await apiClient.get(`/notifications/${userId}`, {
      params: options,
    });
    return response.data.data;
  },

  markAsRead: async (notificationId: string, userId: string): Promise<boolean> => {
    const response = await apiClient.put(`/notifications/${notificationId}/read`, { userId });
    return response.data.success;
  },

  markAllAsRead: async (userId: string, workspaceId?: string): Promise<boolean> => {
    const response = await apiClient.put(`/notifications/read-all/${userId}`, { workspaceId });
    return response.data.success;
  },
};

// React Query Hooks

// Productivity Hooks
export const useProductivityMetrics = (userId: string, workspaceId: string, date?: string) => {
  return useQuery({
    queryKey: queryKeys.productivity.metrics(userId, workspaceId, date),
    queryFn: () => productivityApi.getMetrics(userId, workspaceId, date),
    enabled: !!(userId && workspaceId),
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
  });
};

export const useTeamAnalytics = (workspaceId: string, period: string = 'weekly') => {
  return useQuery({
    queryKey: queryKeys.productivity.teamAnalytics(workspaceId, period),
    queryFn: () => productivityApi.getTeamAnalytics(workspaceId, period),
    enabled: !!workspaceId,
    staleTime: 10 * 60 * 1000, // 10 minutes
    retry: 2,
  });
};

export const useRealtimeStats = (workspaceId: string, enabled: boolean = true) => {
  return useQuery({
    queryKey: queryKeys.productivity.realtimeStats(workspaceId),
    queryFn: () => productivityApi.getRealtimeStats(workspaceId),
    enabled: enabled && !!workspaceId,
    refetchInterval: 30000, // Refetch every 30 seconds
    staleTime: 0, // Always consider stale for real-time data
    retry: 1,
  });
};

// AI Hooks
export const useProductivityInsights = (userId: string, workspaceId: string) => {
  return useQuery({
    queryKey: queryKeys.ai.insights(userId, workspaceId),
    queryFn: () => aiApi.analyzeProductivity(userId, workspaceId),
    enabled: !!(userId && workspaceId),
    staleTime: 15 * 60 * 1000, // 15 minutes
    retry: 1,
  });
};

export const useCollaborationInsights = (workspaceId: string) => {
  return useQuery({
    queryKey: queryKeys.ai.collaboration(workspaceId),
    queryFn: () => aiApi.analyzeCollaboration(workspaceId),
    enabled: !!workspaceId,
    staleTime: 20 * 60 * 1000, // 20 minutes
    retry: 1,
  });
};

export const useAISuggestions = (context: any, enabled: boolean = true) => {
  return useQuery({
    queryKey: queryKeys.ai.suggestions(context),
    queryFn: () => aiApi.generateSuggestions(context),
    enabled: enabled && !!context,
    staleTime: 30 * 60 * 1000, // 30 minutes
    retry: 1,
  });
};

// Notification Hooks
export const useNotifications = (
  userId: string,
  options: {
    workspaceId?: string;
    unreadOnly?: boolean;
    limit?: number;
    offset?: number;
  } = {}
) => {
  return useQuery({
    queryKey: queryKeys.notifications.list(userId, options.workspaceId),
    queryFn: () => notificationApi.getNotifications(userId, options),
    enabled: !!userId,          
    staleTime: 2 * 60 * 1000, // 2 minutes
    retry: 2,
  });
};

// Mutation Hooks
export const useMarkNotificationRead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ notificationId, userId }: { notificationId: string; userId: string }) =>
      notificationApi.markAsRead(notificationId, userId),
    onSuccess: (_, { userId }) => {
      // Invalidate notifications queries
      queryClient.invalidateQueries({
        queryKey: ['notifications', userId],
      });
    },
  });
};

export const useMarkAllNotificationsRead = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, workspaceId }: { userId: string; workspaceId?: string }) =>
      notificationApi.markAllAsRead(userId, workspaceId),
    onSuccess: (_, { userId }) => {
      // Invalidate notifications queries
      queryClient.invalidateQueries({
        queryKey: ['notifications', userId],
      });
    },
  });
};

export const useRequestAIAnalysis = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, workspaceId, type }: { userId: string; workspaceId: string; type: 'productivity' | 'collaboration' }) => {
      if (type === 'productivity') {
        return aiApi.analyzeProductivity(userId, workspaceId);
      } else {
        return aiApi.analyzeCollaboration(workspaceId);
      }
    },
    onSuccess: (data, variables) => {
      // Update the relevant cache
      if (variables.type === 'productivity') {
        queryClient.setQueryData(
          queryKeys.ai.insights(variables.userId, variables.workspaceId),
          data
        );
      } else {
        queryClient.setQueryData(
          queryKeys.ai.collaboration(variables.workspaceId),
          data
        );
      }
    },
  });
};

// Prefetch Utilities
export const prefetchProductivityData = (queryClient: any, userId: string, workspaceId: string) => {
  // Prefetch today's metrics
  queryClient.prefetchQuery({
    queryKey: queryKeys.productivity.metrics(userId, workspaceId),
    queryFn: () => productivityApi.getMetrics(userId, workspaceId),
    staleTime: 5 * 60 * 1000,
  });

  // Prefetch team analytics
  queryClient.prefetchQuery({
    queryKey: queryKeys.productivity.teamAnalytics(workspaceId, 'weekly'),
    queryFn: () => productivityApi.getTeamAnalytics(workspaceId, 'weekly'),
    staleTime: 10 * 60 * 1000,
  });

  // Prefetch AI insights
  queryClient.prefetchQuery({
    queryKey: queryKeys.ai.insights(userId, workspaceId),
    queryFn: () => aiApi.analyzeProductivity(userId, workspaceId),
    staleTime: 15 * 60 * 1000,
  });
};

// Error Boundaries
export const handleApiError = (error: any) => {
  if (error.response) {
    // Server responded with error status
    console.error('API Error:', error.response.data);
    return error.response.data.message || 'An error occurred';
  } else if (error.request) {
    // Request was made but no response
    console.error('Network Error:', error.request);
    return 'Network error. Please check your connection.';
  } else {
    // Something else happened
    console.error('Error:', error.message);
    return error.message || 'An unexpected error occurred';
  }
};

// Real-time data sync utilities
export const syncRealtimeData = (queryClient: any, workspaceId: string) => {
  // Invalidate real-time sensitive queries
  queryClient.invalidateQueries({
    queryKey: queryKeys.productivity.realtimeStats(workspaceId),
  });
  
  queryClient.invalidateQueries({
    queryKey: ['notifications'],
  });
};

export { apiClient };
