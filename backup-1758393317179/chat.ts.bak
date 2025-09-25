// Types pour le chat
export interface ChatMessage {
  id: string;
  workspace_id: string;
  room_id: string;
  user_id: string;
  content: string;
  message_type: 'text' | 'file' | 'system' | 'mention';
  reply_to?: string;
  metadata: Record<string, any>;
  created_at: Date;
  username?: string;
  email?: string;
  avatar_url?: string;
}

export interface CreateChatMessageData {
  content: string;
  messageType?: 'text' | 'file' | 'system' | 'mention';
  replyTo?: string;
  metadata?: Record<string, any>;
}

export interface UpdateMessageData {
  content: string;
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

// Types pour les réactions
export interface MessageReaction {
  id: string;
  message_id: string;
  user_id: string;
  emoji: string;
  created_at: Date;
  updated_at: Date;
  username?: string;
}

export interface CreateReactionData {
  message_id: string;
  emoji: string;
}

export interface RemoveReactionData {
  message_id: string;
  emoji: string;
}

export interface MessageReactionSummary {
  emoji: string;
  count: number;
  unique_users: number;
}

// Types pour les fichiers
export interface ChatFile {
  id: string;
  message_id: string;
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

// Types pour les statuts utilisateur
export interface UserStatus {
  id: string;
  user_id: string;
  workspace_id: string;
  status: 'online' | 'away' | 'busy' | 'dnd' | 'offline';
  custom_status?: string;
  last_activity: Date;
  created_at: Date;
  updated_at: Date;
}

export interface UpdateStatusData {
  status: 'online' | 'away' | 'busy' | 'dnd' | 'offline';
  custom_status?: string;
}

export interface UserStatusWithUser extends UserStatus {
  username: string;
  email: string;
  avatar_url?: string;
}
