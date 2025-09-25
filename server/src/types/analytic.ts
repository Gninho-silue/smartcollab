export interface AnalyticsEvent {
  userId: string;
  workspaceId: string;
  eventType: string;
  metadata: any;
  timestamp: Date;
}

export interface ProductivityMetrics {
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

export interface TeamAnalytics {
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
