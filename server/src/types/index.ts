// Types pour la validation
export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

// Types pour les middlewares
import { Request } from 'express';

// Mettre à jour AuthenticatedRequest pour inclure le membre workspace
export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    username: string;
    email: string;
  };
  workspaceMember?: {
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
  };
}
