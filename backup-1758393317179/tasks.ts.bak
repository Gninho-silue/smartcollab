// Types pour les tâches
export interface Task {
  id: string;
  workspace_id: string;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'review' | 'done' | 'archived';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assigned_to?: string;
  created_by: string;
  estimated_time?: number;
  actual_time: number;
  due_date?: Date;
  tags: string[];
  metadata: Record<string, any>;
  created_at: Date;
  updated_at: Date;
  completed_at?: Date;
}

// Types pour les membres du workspace
export interface WorkspaceMember {
  id: string;
  username: string;
  email: string;
}

// Types pour les données de création de tâche
export interface CreateTaskData {
  title: string;
  description?: string;
  workspace_id: string;
  created_by: string;
  assigned_to?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  estimated_time?: number;
  due_date?: Date;
  tags?: string[];
  metadata?: Record<string, any>;
}

// Types pour les données de mise à jour de tâche
export interface UpdateTaskData {
  title?: string;
  description?: string;
  status?: 'todo' | 'in_progress' | 'review' | 'done' | 'archived';
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  assigned_to?: string;
  estimated_time?: number;
  actual_time?: number;
  due_date?: Date;
  completed_at?: Date;
  metadata?: Record<string, any>;
}

// Types pour les filtres de tâches
export interface TaskFilter {
  status?: string[];
  priority?: string[];
  assigned_to?: string[];
  created_by?: string[];
  workspace_id?: string;
  tags?: string[];
  due_date_from?: Date;
  due_date_to?: Date;
  created_from?: Date;
  created_to?: Date;
  completed_from?: Date;
  completed_to?: Date;
  search?: string;
}

// Types pour les analytics de tâches
export interface TaskAnalytics {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
  averageCompletionTime: number;
  productivityScore: number;
  taskDistribution: { status: string; count: number }[];
  priorityDistribution: { priority: string; count: number }[];
  completionTrend: { date: string; completed: number }[];
}

// Types pour les suggestions de tâches
export interface TaskSuggestions {
  suggestedAssignments: Array<{ taskId: string; reason: string }>;
  overdueTasks: Task[];
  highPriorityTasks: Task[];
  similarTasks: Array<{ task: Task; similarity: number }>;
}

// Types pour les deadlines à venir
export interface UpcomingDeadlines {
  today: Task[];
  thisWeek: Task[];
  overdue: Task[];
}