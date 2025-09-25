import { useEffect, useRef, useCallback, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { ChatMessage, ChatRoom } from '../types';

export interface WebSocketMessage {
  type: 'message' | 'typing' | 'read' | 'reaction' | 'delete' | 'edit';
  data: any;
  timestamp: Date;
}

export interface TypingIndicator {
  userId: string;
  username: string;
  workspaceId: string;
  roomId?: string;
  isTyping: boolean;
}

export interface WebSocketUser {
  id: string;
  username: string;
  status: 'online' | 'away' | 'focus';
  lastActivity: Date;
}

interface UseWebSocketOptions {
  token: string;
  workspaceId?: string;
  roomId?: string;
  onMessage?: (message: ChatMessage) => void;
  onUserJoined?: (user: WebSocketUser) => void;
  onUserLeft?: (user: WebSocketUser) => void;
  onTyping?: (typing: TypingIndicator) => void;
  onError?: (error: string) => void;
}

export const useWebSocket = (options: UseWebSocketOptions) => {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectedUsers, setConnectedUsers] = useState<WebSocketUser[]>([]);
  const [workspaceUsers, setWorkspaceUsers] = useState<WebSocketUser[]>([]);
  const [isTyping, setIsTyping] = useState<Map<string, boolean>>(new Map());

  // Configuration de la connexion WebSocket
  const connect = useCallback(() => {
    if (socketRef.current?.connected) return;

    const socket = io(import.meta.env.VITE_WS_URL || 'http://localhost:3001', {
      auth: {
        token: options.token
      },
      transports: ['websocket', 'polling'],
      autoConnect: true
    });

    // Gestion des événements de connexion
    socket.on('connect', () => {
      console.log('🔌 WebSocket connected');
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('🔌 WebSocket disconnected');
      setIsConnected(false);
    });

    socket.on('connected', (data: { userId: string; username: string; timestamp: Date }) => {
      console.log('✅ Authenticated as:', data.username);
    });

    // Gestion des erreurs
    socket.on('error', (error: { message: string }) => {
      console.error('WebSocket error:', error.message);
      options.onError?.(error.message);
    });

    // Gestion des utilisateurs
    socket.on('users_list', (data: { users: WebSocketUser[]; timestamp: Date }) => {
      setConnectedUsers(data.users);
    });

    socket.on('workspace_users_list', (data: { users: WebSocketUser[]; timestamp: Date }) => {
      setWorkspaceUsers(data.users);
    });

    // Gestion des événements de workspace
    socket.on('user_joined_workspace', (user: WebSocketUser) => {
      console.log('👥 User joined workspace:', user.username);
      options.onUserJoined?.(user);
    });

    socket.on('user_left_workspace', (user: WebSocketUser) => {
      console.log('👥 User left workspace:', user.username);
      options.onUserLeft?.(user);
    });

    // Gestion des événements de salle de chat
    socket.on('user_joined_room', (user: WebSocketUser) => {
      console.log('🚪 User joined chat room:', user.username);
      options.onUserJoined?.(user);
    });

    socket.on('user_left_room', (user: WebSocketUser) => {
      console.log('🚪 User left chat room:', user.username);
      options.onUserLeft?.(user);
    });

    // Gestion des messages
    socket.on('new_message', (message: ChatMessage & { username: string }) => {
      console.log('💬 New message:', message.content);
      options.onMessage?.(message);
    });

    socket.on('message_edited', (message: ChatMessage & { username: string }) => {
      console.log('✏️ Message edited:', message.content);
      // Émettre un événement personnalisé pour la modification
      window.dispatchEvent(new CustomEvent('message_edited', { detail: message }));
    });

    socket.on('message_deleted', (data: { messageId: string; deletedBy: string; timestamp: Date }) => {
      console.log('🗑️ Message deleted:', data.messageId);
      // Émettre un événement personnalisé pour la suppression
      window.dispatchEvent(new CustomEvent('message_deleted', { detail: data }));
    });

    // Gestion des indicateurs de frappe
    socket.on('user_typing', (typing: TypingIndicator) => {
      if (typing.isTyping) {
        setIsTyping(prev => new Map(prev).set(typing.userId, true));
      } else {
        setIsTyping(prev => {
          const newMap = new Map(prev);
          newMap.delete(typing.userId);
          return newMap;
        });
      }
      options.onTyping?.(typing);
    });

    // Gestion des mentions
    socket.on('mention', (data: {
      messageId: string;
      content: string;
      mentionedBy: string;
      workspaceId: string;
      roomId?: string;
      timestamp: Date;
    }) => {
      console.log('🔔 Mention received:', data.content);
      // Émettre un événement personnalisé pour les mentions
      window.dispatchEvent(new CustomEvent('mention', { detail: data }));
    });

    // Gestion de l'historique des messages
    socket.on('chat_history', (data: { messages: ChatMessage[] }) => {
      console.log('📚 Chat history received:', data.messages.length, 'messages');
      // Émettre un événement personnalisé pour l'historique
      window.dispatchEvent(new CustomEvent('chat_history', { detail: data.messages }));
    });

    socketRef.current = socket;
  }, [options.token]);

  // Déconnexion
  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
      setIsConnected(false);
      setConnectedUsers([]);
      setWorkspaceUsers([]);
      setIsTyping(new Map());
    }
  }, []);

  // Rejoindre un workspace
  const joinWorkspace = useCallback((workspaceId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('join_workspace', { workspaceId });
    }
  }, []);

  // Quitter un workspace
  const leaveWorkspace = useCallback((workspaceId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('leave_workspace', { workspaceId });
    }
  }, []);

  // Rejoindre une salle de chat
  const joinChatRoom = useCallback((roomId: string, workspaceId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('join_chat_room', { roomId, workspaceId });
    }
  }, []);

  // Envoyer un message
  const sendMessage = useCallback((content: string, workspaceId: string, roomId?: string, replyTo?: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('send_message', {
        content,
        workspaceId,
        roomId,
        replyTo
      });
    }
  }, []);

  // Modifier un message
  const editMessage = useCallback((messageId: string, content: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('edit_message', { messageId, content });
    }
  }, []);

  // Supprimer un message
  const deleteMessage = useCallback((messageId: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('delete_message', { messageId });
    }
  }, []);

  // Indicateurs de frappe
  const startTyping = useCallback((workspaceId: string, roomId?: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('typing_start', { workspaceId, roomId });
    }
  }, []);

  const stopTyping = useCallback((workspaceId: string, roomId?: string) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('typing_stop', { workspaceId, roomId });
    }
  }, []);

  // Connexion automatique au montage
  useEffect(() => {
    if (options.token) {
      connect();
    }

    return () => {
      disconnect();
    };
  }, [options.token, connect, disconnect]);

  // Rejoindre automatiquement le workspace si spécifié
  useEffect(() => {
    if (isConnected && options.workspaceId) {
      joinWorkspace(options.workspaceId);
    }
  }, [isConnected, options.workspaceId, joinWorkspace]);

  // Rejoindre automatiquement la salle de chat si spécifiée
  useEffect(() => {
    if (isConnected && options.roomId && options.workspaceId) {
      joinChatRoom(options.roomId, options.workspaceId);
    }
  }, [isConnected, options.roomId, options.workspaceId, joinChatRoom]);

  return {
    // État
    isConnected,
    connectedUsers,
    workspaceUsers,
    isTyping,
    
    // Méthodes
    connect,
    disconnect,
    joinWorkspace,
    leaveWorkspace,
    joinChatRoom,
    sendMessage,
    editMessage,
    deleteMessage,
    startTyping,
    stopTyping,
    
    // Référence au socket pour des opérations avancées
    socket: socketRef.current
  };
};
