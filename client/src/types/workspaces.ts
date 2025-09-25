// Types pour les workspaces
export interface Workspace {
  id: string;
  name: string;
  description?: string;
  members: User[];
  settings: {
    aiInsightsEnabled: boolean;
    notificationsEnabled: boolean;
    focusModeEnabled: boolean;
  };
}

// Import du type User depuis auth.ts
import { User } from './auth';
