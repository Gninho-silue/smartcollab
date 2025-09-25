export interface Task {
  id: string;
  workspace_id: string;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'review' | 'done' | 'archived';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  assigned_to?: string;
  created_by: string;
  estimated_time?: number; // en minutes
  actual_time: number; // en minutes
  due_date?: Date;
  tags: string[];
  metadata: Record<string, any>;
  created_at: Date;
  updated_at: Date;
  completed_at?: Date;
}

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
