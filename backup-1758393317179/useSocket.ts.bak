import { useEffect, useState, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { User, ChatMessage, CursorData, DocumentOperation } from '../types';


export const useSocket = (serverUrl: string) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [cursors, setCursors] = useState<Map<string, CursorData>>(new Map());
  const [documentState, setDocumentState] = useState<string>('');
  const [isReconnecting, setIsReconnecting] = useState(false);
  const reconnectAttempts = useRef(0);

  // Initialize socket connection
  useEffect(() => {
    const newSocket = io(serverUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
    });

    // Connection events
    newSocket.on('connect', () => {
      console.log('✅ Connected to server');
      
      // ✅ Authentifier automatiquement avec le token
      const token = localStorage.getItem('smartcollab_token');
      if (token) {
        newSocket.emit('auth', { token }); // Backend attend 'auth', pas 'authenticate'
        console.log('🔐 Sending authentication...');
      } else {
        console.log('⚠️ No token found, cannot authenticate');
      }
    });

    // Authentication events - Compatible avec le backend
    newSocket.on('authenticated', (data: { user_id: string; username: string; timestamp: Date }) => {
      console.log('✅ Authentication successful:', data.username);
      setConnected(true);
      setIsReconnecting(false);
      reconnectAttempts.current = 0;
    });

    newSocket.on('auth_error', (data: { error: string }) => {
      console.error('❌ Authentication failed:', data.error);
      setConnected(false);
    });

    newSocket.on('disconnect', (reason) => {
      console.log('❌ Disconnected from server:', reason);
      setConnected(false);
      setCursors(new Map());
    });

    newSocket.on('reconnect_attempt', () => {
      setIsReconnecting(true);
      reconnectAttempts.current++;
    });

    newSocket.on('reconnect_failed', () => {
      console.log('❌ Failed to reconnect after maximum attempts');
      setIsReconnecting(false);
    });

    // Room and user events
    newSocket.on('user-joined', (user: User) => {
      setUsers(prev => [...prev.filter(u => u.id !== user.id), user]);
    });

    newSocket.on('user-left', (user: User) => {
      setUsers(prev => prev.filter(u => u.id !== user.id));
      setCursors(prev => {
        const newCursors = new Map(prev);
        newCursors.delete(user.id);
        return newCursors;
      });
    });

    newSocket.on('users-updated', (userList: User[]) => {
      setUsers(userList);
    });

    // Message events - Compatible avec le backend
    newSocket.on('new_message', (message: ChatMessage) => {
      console.log('📨 New message received:', message);
      setMessages(prev => [...prev, message]);
    });

    newSocket.on('message_updated', (message: ChatMessage) => {
      console.log('✏️ Message updated:', message);
      setMessages(prev => prev.map(msg => msg.id === message.id ? message : msg));
    });

    newSocket.on('message_deleted', (messageId: string) => {
      console.log('🗑️ Message deleted:', messageId);
      setMessages(prev => prev.filter(msg => msg.id !== messageId));
    });

    newSocket.on('message_history', (messageHistory: ChatMessage[]) => {
      setMessages(messageHistory);
    });

    // Cursor events
    newSocket.on('cursor-updated', (cursorData: CursorData) => {
      setCursors(prev => {
        const newCursors = new Map(prev);
        newCursors.set(cursorData.userId, cursorData);
        return newCursors;
      });
    });

    // Document collaboration events
    newSocket.on('document-operation', (operation: DocumentOperation) => {
      // Apply operational transformation
      applyDocumentOperation(operation);
    });

    newSocket.on('document-sync', (content: string) => {
      setDocumentState(content);
    });

    // AI and productivity events
    newSocket.on('ai-suggestion', (suggestion: any) => {
      // Handle AI suggestions
      console.log('🤖 AI Suggestion:', suggestion);
    });

    newSocket.on('productivity-insight', (insight: any) => {
      // Handle productivity insights
      console.log('📊 Productivity Insight:', insight);
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, [serverUrl]);

  // Apply document operations (Operational Transformation)
  const applyDocumentOperation = useCallback((operation: DocumentOperation) => {
    setDocumentState(prev => {
      switch (operation.type) {
        case 'insert':
          return prev.slice(0, operation.position) + 
                 (operation.content || '') + 
                 prev.slice(operation.position);
        case 'delete':
          return prev.slice(0, operation.position) + 
                 prev.slice(operation.position + (operation.length || 0));
        default:
          return prev;
      }
    });
  }, []);

  // Socket event handlers - Compatible avec le backend
  const joinRoom = useCallback((roomId: string, workspaceId: string) => {
    if (socket && connected) {
      socket.emit('join_room', { roomId, workspaceId });
      console.log('🚪 Joining room:', roomId);
    }
  }, [socket, connected]);

  const leaveRoom = useCallback((roomId: string) => {
    if (socket && connected) {
      socket.emit('leave_room', { roomId });
      console.log('🚪 Leaving room:', roomId);
    }
  }, [socket, connected]);

  const sendMessage = useCallback((content: string, messageType: string = 'text', metadata?: any) => {
    if (socket && connected) {
      socket.emit('message_sent', { content, message_type: messageType, metadata });
      console.log('📤 Sending message:', content);
    }
  }, [socket, connected]);

  const updateCursor = useCallback((x: number, y: number) => {
    if (socket && connected) {
      socket.emit('cursor-move', { x, y });
    }
  }, [socket, connected]);

  const sendDocumentOperation = useCallback((operation: DocumentOperation) => {
    if (socket && connected) {
      socket.emit('document-operation', operation);
    }
  }, [socket, connected]);

  const updateUserStatus = useCallback((status: 'online' | 'away' | 'busy') => {
    if (socket && connected) {
      socket.emit('status-update', { status });
    }
  }, [socket, connected]);

  const requestAIAnalysis = useCallback((data: any) => {
    if (socket && connected) {
      socket.emit('request-ai-analysis', data);
    }
  }, [socket, connected]);

  return {
    socket,
    connected,
    isReconnecting,
    reconnectAttempts: reconnectAttempts.current,
    users,
    messages,
    cursors,
    documentState,
    joinRoom,
    leaveRoom,
    sendMessage,
    updateCursor,
    sendDocumentOperation,
    updateUserStatus,
    requestAIAnalysis,
    applyDocumentOperation,
  };
};
