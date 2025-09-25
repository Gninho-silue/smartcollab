// =====================================================
// TYPES POUR LES FONCTIONNALITÉS AVANCÉES DU CHAT
// =====================================================

export interface MessageReaction {
  id: string;
  message_id: string;
  user_id: string;
  emoji: string;
  created_at: Date;
  updated_at: Date;
}

export interface MessageReactionSummary {
  message_id: string;
  emoji: string;
  reaction_count: number;
  user_ids: string[];
  last_reaction_at: Date;
}

export interface CreateReactionData {
  message_id: string;
  emoji: string;
}

export interface RemoveReactionData {
  message_id: string;
  emoji: string;
}

// Types pour les fichiers joints
export interface ChatFile {
  id: string;
  message_id: string;
  user_id: string;
  filename: string;
  original_name: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  thumbnail_path?: string;
  is_image: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface CreateFileData {
  message_id: string;
  filename: string;
  original_name: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  thumbnail_path?: string;
  is_image: boolean;
}

export interface FileUploadResponse {
  success: boolean;
  file?: ChatFile;
  error?: string;
}

// Types pour les statuts des utilisateurs
export type UserStatusType = 'online' | 'offline' | 'away' | 'busy' | 'dnd';

export interface UserStatus {
  id: string;
  user_id: string;
  workspace_id: string;
  status: UserStatusType;
  custom_status?: string;
  last_activity: Date;
  is_away: boolean;
  away_since?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface UpdateStatusData {
  status?: UserStatusType;
  custom_status?: string;
  is_away?: boolean;
}

export interface UserStatusWithUser extends UserStatus {
  user: {
    id: string;
    username: string;
    email: string;
    avatar_url?: string;
  };
}

// Types pour les réponses API
export interface ReactionsResponse {
  success: boolean;
  data: {
    reactions: MessageReactionSummary[];
    total: number;
  };
  timestamp: Date;
}

export interface FilesResponse {
  success: boolean;
  data: {
    files: ChatFile[];
    total: number;
  };
  timestamp: Date;
}

export interface StatusResponse {
  success: boolean;
  data: {
    status: UserStatus;
  };
  timestamp: Date;
}

export interface WorkspaceStatusesResponse {
  success: boolean;
  data: {
    statuses: UserStatusWithUser[];
    total: number;
  };
  timestamp: Date;
}

// Types pour les événements WebSocket
export interface ReactionEvent {
  type: 'reaction_added' | 'reaction_removed';
  message_id: string;
  emoji: string;
  user_id: string;
  reaction_count: number;
}

export interface FileEvent {
  type: 'file_uploaded' | 'file_deleted';
  message_id: string;
  file: ChatFile;
}

export interface StatusEvent {
  type: 'status_changed';
  user_id: string;
  workspace_id: string;
  status: UserStatusType;
  custom_status?: string;
}

// Types pour les validations
export interface ReactionValidation {
  message_id: string;
  emoji: string;
}

export interface FileValidation {
  message_id: string;
  file: Express.Multer.File;
}

export interface StatusValidation {
  status?: UserStatusType;
  custom_status?: string;
  is_away?: boolean;
}

export interface ChatMessage {
  id: string;
  workspace_id: string;
  user_id: string;
  content: string;
  message_type: 'text' | 'file' | 'system' | 'mention';
  reply_to?: string;
  metadata: Record<string, any>;
  created_at: Date;
}

export interface CreateMessageData {
  workspace_id: string;
  user_id: string;
  content: string;
  message_type?: 'text' | 'file' | 'system' | 'mention';
  reply_to?: string;
  metadata?: Record<string, any>;
}

export interface MessageFilter {
  before_date?: Date;
  after_date?: Date;
  user_id?: string;
  message_type?: string[];
  limit?: number;
  offset?: number;
}

export interface ChatRoom {
  id: string;
  workspace_id: string;
  name: string;
  description?: string;
  type: 'general' | 'project' | 'private' | 'announcement';
  created_by: string;
  members: string[];
  settings: {
    allowFiles: boolean;
    allowMentions: boolean;
    moderationEnabled: boolean;
    maxMessageLength: number;
  };
  created_at: Date;
  updated_at: Date;
}
