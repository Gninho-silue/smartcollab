export interface Workspace {
  id: string;
  name: string;
  description?: string;
  owner_id: string;
  settings: {
    aiInsightsEnabled: boolean;
    notificationsEnabled: boolean;
    focusModeEnabled: boolean;
    collaborationEnabled: boolean;
    maxMembers: number;
    privacy: 'public' | 'private' | 'invite_only';
  };
  ai_insights: any;
  created_at: Date;
  updated_at: Date;
}

export interface WorkspaceMember {
  workspace_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member' | 'viewer';
  permissions: {
    canEdit: boolean;
    canInvite: boolean;
    canDelete: boolean;
    canManageSettings: boolean;
  };
  joined_at: Date;
  invited_by?: string;
}

export interface CreateWorkspaceData {
  name: string;
  description?: string;
  owner_id: string;
  settings?: Partial<Workspace['settings']>;
}

export interface UpdateWorkspaceData {
  name?: string;
  description?: string;
  settings?: Partial<Workspace['settings']>;
}

export interface WorkspaceFilter {
  role?: string;
  privacy?: string;
  search?: string;
  created_from?: Date;
  created_to?: Date;
  updated_from?: Date;
  updated_to?: Date;
}
