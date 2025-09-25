import { useState, useEffect, useCallback, useRef } from 'react';
import { useSocket } from './useSocket';
import { useAuth } from './useAuth';
import { ChatMessage } from '../types';
import chatService from '../services/chatService';
import toast from 'react-hot-toast';

interface UseChatCollaborationProps {
  workspaceId: string;
  roomId: string;
}

interface TypingUser {
  userId: string;
  username: string;
  timestamp: Date;
}

export const useChatCollaboration = ({ workspaceId, roomId }: UseChatCollaborationProps) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [roomUsers, setRoomUsers] = useState<string[]>([]);
  const { socket, connected } = useSocket(import.meta.env.VITE_SERVER_URL || 'http://localhost:3001');
  const { currentUser } = useAuth();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Charger les messages existants
  const loadMessages = useCallback(async () => {
    try {
      console.log('📥 Chargement des messages pour la salle:', roomId);
      const result = await chatService.getRoomMessages(roomId);
      if (result && Array.isArray(result)) {
        setMessages(result);
        console.log('✅ Messages chargés:', result.length);
      }
    } catch (error) {
      console.error('❌ Erreur lors du chargement des messages:', error);
      toast.error('Erreur lors du chargement des messages');
    }
  }, [roomId]);

  // Charger les messages au montage et changement de salle
  useEffect(() => {
    if (roomId) {
      loadMessages();
    }
  }, [roomId, loadMessages]);

  // ✅ OPTIMIZED : Real-time WebSocket events instead of polling
  useEffect(() => {
    if (!socket || !connected || !roomId || !workspaceId) return;

    console.log('🔗 Joining chat room for real-time updates:', roomId);
    
    // Join the chat room - Compatible avec le backend
    socket.emit('join_room', { roomId, workspaceId });

    // Listen for new messages
    const handleNewMessage = (message: ChatMessage) => {
      console.log('📨 New message received via WebSocket:', message);
      setMessages(prev => {
        // Check if message already exists to prevent duplicates
        const exists = prev.some(msg => msg.id === message.id);
        if (exists) return prev;
        return [...prev, message];
      });
    };

    // Listen for message updates
    const handleMessageUpdate = (updatedMessage: ChatMessage) => {
      console.log('✏️ Message updated via WebSocket:', updatedMessage);
      setMessages(prev => prev.map(msg => 
        msg.id === updatedMessage.id ? updatedMessage : msg
      ));
    };

    // Listen for message deletions
    const handleMessageDelete = (messageId: string) => {
      console.log('🗑️ Message deleted via WebSocket:', messageId);
      setMessages(prev => prev.filter(msg => msg.id !== messageId));
    };

    // Register event listeners
    socket.on('new_message', handleNewMessage);
    socket.on('message_updated', handleMessageUpdate);
    socket.on('message_deleted', handleMessageDelete);

    // Cleanup function - Compatible avec le backend
    return () => {
      console.log('🔌 Leaving chat room:', roomId);
      socket.emit('leave_room', { roomId });
      socket.off('new_message', handleNewMessage);
      socket.off('message_updated', handleMessageUpdate);
      socket.off('message_deleted', handleMessageDelete);
    };
  }, [socket, connected, roomId, workspaceId]);

  // Envoyer un message
  const sendMessage = useCallback(async (content: string, messageType: string = 'text', replyTo?: string) => {
    try {
      console.log('📤 Envoi du message:', { content, messageType, replyTo });
      const message = await chatService.sendMessage(roomId, content, messageType, replyTo);
      console.log('✅ Message envoyé avec succès:', message);
      
      // Message will be added via WebSocket event, no need for local state update
      // This prevents duplicate messages
      
      return message;
    } catch (error) {
      console.error('❌ Erreur lors de l\'envoi du message:', error);
      throw error;
    }
  }, [roomId, loadMessages]);

  // Modifier un message
  const editMessage = useCallback(async (messageId: string, newContent: string) => {
    try {
      console.log('✏️ Modification du message:', { messageId, newContent });
      const updatedMessage = await chatService.editMessage(messageId, newContent);
      console.log('✅ Message modifié avec succès:', updatedMessage);
      
      // Message update will be handled via WebSocket event
      // This prevents race conditions and ensures consistency
      
      return updatedMessage;
    } catch (error) {
      console.error('❌ Erreur lors de la modification du message:', error);
      throw error;
    }
  }, [loadMessages]);

  // Supprimer un message
  const deleteMessage = useCallback(async (messageId: string) => {
    try {
      console.log('🗑️ Suppression du message:', messageId);
      await chatService.deleteMessage(messageId);
      console.log('✅ Message supprimé avec succès');
      
      // Message deletion will be handled via WebSocket event
      // This ensures all clients are synchronized
      
    } catch (error) {
      console.error('❌ Erreur lors de la suppression du message:', error);
      throw error;
    }
  }, [loadMessages]);

  // Gérer la frappe (simulation locale pour l'instant)
  const handleTyping = useCallback(() => {
    if (!currentUser) return;

    // ✅ CORRIGÉ : Ne pas ajouter localement, laisser WebSocket gérer
    // L'utilisateur actuel sera ajouté via WebSocket quand il reçoit son propre événement

    // ✅ NOUVEAU : Émettre l'indicateur de frappe via WebSocket pour les autres
    if (socket && connected) {
      socket.emit('typing_indicator', {
        workspaceId,
        roomId,
        userId: currentUser.id,
        username: currentUser.username || currentUser.email || 'Utilisateur',
        isTyping: true
      });
    }

    // Arrêter la frappe après 3 secondes
    setTimeout(() => {
      // ✅ CORRIGÉ : Ne pas retirer localement, laisser WebSocket gérer
      
      // ✅ NOUVEAU : Arrêter l'indicateur de frappe via WebSocket
      if (socket && connected) {
        socket.emit('typing_indicator', {
          workspaceId,
          roomId,
          userId: currentUser.id,
          username: currentUser.username || currentUser.email || 'Utilisateur',
          isTyping: false
        });
      }
    }, 3000);
  }, [currentUser, socket, connected, workspaceId, roomId]);

  // ✅ NOUVEAU : Écouter les indicateurs de frappe des autres utilisateurs
  useEffect(() => {
    if (!socket || !connected) return;

    // Rejoindre automatiquement la salle de chat pour les indicateurs de frappe
    if (roomId && workspaceId) {
      console.log('🔗 Rejoindre la salle de chat pour les indicateurs de frappe:', roomId);
      socket.emit('join_chat_room', { workspaceId, roomId });
    }

    // Écouter l'indicateur de frappe des autres utilisateurs
    const handleTypingIndicator = (data: { userId: string; username: string; isTyping: boolean }) => {
      console.log('⌨️ Indicateur de frappe reçu:', data);
      
      // ✅ CORRIGÉ : Traiter TOUS les indicateurs de frappe
      setTypingUsers(prev => {
        if (data.isTyping) {
          // Ajouter ou mettre à jour l'utilisateur qui tape
          const existingUser = prev.find(user => user.userId === data.userId);
          if (existingUser) {
            return prev.map(user => 
              user.userId === data.userId 
                ? { ...user, timestamp: new Date() }
                : user
            );
          } else {
            return [...prev, {
              userId: data.userId,
              username: data.username,
              timestamp: new Date()
            }];
          }
        } else {
          // Retirer l'utilisateur qui ne tape plus
          return prev.filter(user => user.userId !== data.userId);
        }
      });
    };

    // Écouter l'événement
    socket.on('typing_indicator', handleTypingIndicator);

    // Nettoyer l'écouteur
    return () => {
      socket.off('typing_indicator', handleTypingIndicator);
      
      // Quitter la salle de chat
      if (roomId) {
        socket.emit('leave_chat_room', { roomId });
      }
    };
  }, [socket, connected, currentUser, roomId, workspaceId]);

  // Faire défiler vers le bas
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // Faire défiler vers le bas quand de nouveaux messages arrivent
  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  // Nettoyer les utilisateurs qui ne tapent plus (après 5 secondes)
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      setTypingUsers(prev => 
        prev.filter(user => now.getTime() - user.timestamp.getTime() < 5000)
      );
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // No polling cleanup needed anymore - WebSocket handles cleanup automatically

  return {
    messages,
    typingUsers,
    isTyping,
    roomUsers,
    sendMessage,
    editMessage,
    deleteMessage,
    handleTyping,
    scrollToBottom,
    messagesEndRef
  };
};
