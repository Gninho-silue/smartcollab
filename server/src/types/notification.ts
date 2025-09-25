export interface Notification {
  id: string;
  userId: string;
  workspaceId: string;
  type:
    | 'info'
    | 'warning'
    | 'success'
    | 'error'
    | 'ai_insight'
    | 'task_reminder'
    | 'collaboration_request';
  title: string;
  content: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  read: boolean;
  actionRequired: boolean;
  actionUrl?: string;
  metadata: any;
  createdAt: Date;
  expiresAt?: Date;
}

export interface NotificationPreferences {
  userId: string;
  emailNotifications: boolean;
  pushNotifications: boolean;
  desktopNotifications: boolean;
  aiInsights: boolean;
  taskReminders: boolean;
  collaborationRequests: boolean;
  quietHours: {
    enabled: boolean;
    start: string; // HH:MM format
    end: string; // HH:MM format
  };
  frequency: 'immediate' | 'batched' | 'daily_digest';
}

export interface NotificationFilter {
  workspaceId?: string;
  unreadOnly?: boolean;
  limit?: number;
  offset?: number;
  type?: string[];
  priority?: string[];
  dateFrom?: Date;
  dateTo?: Date;
}

export interface SmartNotificationContext {
  userActivity: any;
  currentFocus: boolean;
  teamActivity: any;
  urgencyLevel: number;
  personalizedTiming: any;
}
