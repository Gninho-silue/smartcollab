export interface SocketUser {
  id: string;
  username: string;
  socketId: string;
  workspaceId?: string;
  roomId?: string;
  status: 'online' | 'away' | 'focus';
  lastActivity: Date;
  joinedAt: Date;
}

export interface TypingIndicator {
  userId: string;
  username: string;
  workspaceId: string;
  roomId?: string;
  isTyping: boolean;
}
