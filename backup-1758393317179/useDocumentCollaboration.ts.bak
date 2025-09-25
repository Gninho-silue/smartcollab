import { useEffect, useState, useCallback } from 'react';
import { useSocket } from './useSocket';

export interface Collaborator {
  userId: string;
  username: string;
  isTyping: boolean;
  cursorPosition?: number;
  cursorSelection?: { start: number; end: number };
  lastActivity: Date;
}

export interface DocumentCollaborationData {
  documentId: string;
  workspaceId: string;
}

export const useDocumentCollaboration = ({ documentId, workspaceId }: DocumentCollaborationData) => {
  const { socket, connected } = useSocket('http://localhost:3001');
  const [collaborators, setCollaborators] = useState<Map<string, Collaborator>>(new Map());
  const [isTyping, setIsTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);

  // Rejoindre la salle du document
  const joinDocument = useCallback(() => {
    console.log('🔍 Debug joinDocument:', { socket: !!socket, connected, documentId, workspaceId });
    if (socket && connected && documentId && workspaceId) {
      socket.emit('join_document', { documentId, workspaceId });
      console.log('🔗 Joining document room:', documentId);
    } else {
      console.log('❌ Cannot join document:', { socket: !!socket, connected, documentId, workspaceId });
    }
  }, [socket, connected, documentId, workspaceId]);

  // Quitter la salle du document
  const leaveDocument = useCallback(() => {
    if (socket && connected && documentId && workspaceId) {
      socket.emit('leave_document', { documentId, workspaceId });
      console.log('🔗 Leaving document room:', documentId);
    }
  }, [socket, connected, documentId, workspaceId]);

  // Envoyer l'indicateur de frappe
  const sendTypingIndicator = useCallback((typing: boolean) => {
    if (socket && connected && documentId) {
      console.log('🔍 Sending typing indicator:', { documentId, isTyping: typing });
      socket.emit('document_typing', { documentId, isTyping: typing });
      setIsTyping(typing);
    }
  }, [socket, connected, documentId]);

  // Envoyer la position du curseur
  const sendCursorPosition = useCallback((position: number, selection?: { start: number; end: number }) => {
    if (socket && connected && documentId) {
      socket.emit('document_cursor', { documentId, position, selection });
    }
  }, [socket, connected, documentId]);

  // Gérer la frappe avec délai
  const handleTyping = useCallback(() => {
    if (!isTyping) {
      sendTypingIndicator(true);
    }

    // Réinitialiser le timeout
    if (typingTimeout) {
      clearTimeout(typingTimeout);
    }

    const timeout = setTimeout(() => {
      sendTypingIndicator(false);
    }, 1000);

    setTypingTimeout(timeout);
  }, [isTyping, sendTypingIndicator, typingTimeout]);

  // Écouter les événements WebSocket
  useEffect(() => {
    if (!socket || !connected) return;

    // Écouter quand quelqu'un rejoint le document
    const handleUserJoined = (data: { userId: string; username: string; timestamp: Date }) => {
      console.log('👤 User joined document:', data.username, 'with ID:', data.userId);
      setCollaborators(prev => {
        const newCollaborators = new Map(prev);
        newCollaborators.set(data.userId, {
          userId: data.userId,
          username: data.username,
          isTyping: false,
          lastActivity: data.timestamp
        });
        console.log('✅ Added collaborator:', data.username, 'Total collaborators:', newCollaborators.size);
        return newCollaborators;
      });
    };

    // Écouter quand quelqu'un quitte le document
    const handleUserLeft = (data: { userId: string; username: string; timestamp: Date }) => {
      console.log('👤 User left document:', data.username);
      setCollaborators(prev => {
        const newCollaborators = new Map(prev);
        newCollaborators.delete(data.userId);
        return newCollaborators;
      });
    };

    // Écouter les indicateurs de frappe
    const handleUserTyping = (data: { userId: string; username: string; isTyping: boolean; timestamp: Date }) => {
      console.log('🔍 User typing event received:', {
        ...data,
        isTypingValue: data.isTyping,
        isTypingType: typeof data.isTyping,
        isTypingBoolean: Boolean(data.isTyping)
      });
      setCollaborators(prev => {
        const newCollaborators = new Map(prev);
        const collaborator = newCollaborators.get(data.userId);
        if (collaborator) {
          newCollaborators.set(data.userId, {
            ...collaborator,
            isTyping: data.isTyping,
            lastActivity: data.timestamp
          });
          console.log('✅ Updated collaborator typing status:', data.username, data.isTyping);
          console.log('🔍 Updated collaborator in Map:', newCollaborators.get(data.userId));
        } else {
          console.log('❌ Collaborator not found for typing event:', data.userId);
        }
        return newCollaborators;
      });
    };

    // Écouter les mises à jour de curseur
    const handleCursorUpdate = (data: { 
      userId: string; 
      username: string; 
      position: number; 
      selection?: { start: number; end: number }; 
      timestamp: Date 
    }) => {
      setCollaborators(prev => {
        const newCollaborators = new Map(prev);
        const collaborator = newCollaborators.get(data.userId);
        if (collaborator) {
          newCollaborators.set(data.userId, {
            ...collaborator,
            cursorPosition: data.position,
            cursorSelection: data.selection,
            lastActivity: data.timestamp
          });
        }
        return newCollaborators;
      });
    };

    // Écouter les erreurs
    const handleError = (data: { error: string; timestamp: Date }) => {
      console.error('❌ Document collaboration error:', data.error);
    };

    // Ajouter les listeners
    socket.on('user_joined_document', handleUserJoined);
    socket.on('user_left_document', handleUserLeft);
    socket.on('document_user_typing', handleUserTyping);
    socket.on('document_cursor_update', handleCursorUpdate);
    socket.on('document_error', handleError);

    // Rejoindre le document
    joinDocument();
    
    // ✅ Ajouter l'utilisateur actuel comme collaborateur
    // (pour l'affichage local)
    const currentUser = (socket as any).data?.user;
    console.log('🔍 Current user from socket:', currentUser);
    
    if (currentUser && currentUser.id !== 'anonymous') {
      console.log('👤 Adding current user as collaborator:', currentUser.username);
      setCollaborators(prev => {
        const newCollaborators = new Map(prev);
        newCollaborators.set(currentUser.id, {
          userId: currentUser.id,
          username: currentUser.username,
          isTyping: false,
          lastActivity: new Date()
        });
        console.log('✅ Current user added to collaborators. New size:', newCollaborators.size);
        return newCollaborators;
      });
    } else {
      console.log('❌ Current user not available or anonymous:', currentUser);
    }

    // Cleanup
    return () => {
      socket.off('user_joined_document', handleUserJoined);
      socket.off('user_left_document', handleUserLeft);
      socket.off('document_user_typing', handleUserTyping);
      socket.off('document_cursor_update', handleCursorUpdate);
      socket.off('document_error', handleError);
      
      // Quitter le document
      leaveDocument();
      
      // Nettoyer le timeout
      if (typingTimeout) {
        clearTimeout(typingTimeout);
      }
    };
  }, [socket, connected, documentId, workspaceId, joinDocument, leaveDocument, typingTimeout]);

  // Log l'état des collaborateurs
  console.log('🔍 Current collaborators state:', {
    count: collaborators.size,
    collaborators: Array.from(collaborators.values()),
    documentId,
    workspaceId
  });
  
  // Log détaillé de la Map
  console.log('🔍 Collaborators Map details:', {
    size: collaborators.size,
    keys: Array.from(collaborators.keys()),
    values: Array.from(collaborators.values()),
    entries: Array.from(collaborators.entries())
  });
  
  const collaboratorsArray = Array.from(collaborators.values());
  
  console.log('🔍 useDocumentCollaboration - returning:', {
    collaboratorsArray,
    length: collaboratorsArray.length,
    isArray: Array.isArray(collaboratorsArray),
    collaboratorsMap: collaborators
  });
  
  return {
    collaborators: collaboratorsArray,
    isTyping,
    handleTyping,
    sendCursorPosition,
    joinDocument,
    leaveDocument
  };
};
