import React, { useState, useEffect } from 'react';
import { ChatMessage } from '../../types';
import { ChatHeader } from './ChatHeader';
import ChatMessages from './ChatMessages';
import ChatInput from './ChatInput';
import { TypingIndicator } from './TypingIndicator';
import { useChatCollaboration } from '../../hooks/useChatCollaboration';
import { useChatFeatures } from '../../hooks/useChatFeatures';
import { useAuth } from '../../hooks/useAuth';
import { AIChatAssistant, AutoSummary, SmartSuggestions } from '../ai';
import toast from 'react-hot-toast';


interface ChatInterfaceProps {
  roomId: string;
  roomName: string;
  memberCount: number;
  workspaceId: string;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  roomId,
  roomName,
  memberCount,
  workspaceId
}) => {
  const [replyTo, setReplyTo] = useState<ChatMessage | undefined>();
  const [isTyping, setIsTyping] = useState(false);
  
  // 🤖 AI Features State
  const [showAIAssistant, setShowAIAssistant] = useState(false);
  const [showAutoSummary, setShowAutoSummary] = useState(false);
  const [showSmartSuggestions, setShowSmartSuggestions] = useState(false);
  
  // Get current user ID from auth context
  const { currentUser: user  } = useAuth();
  
  const {
    messages,
    sendMessage,
    editMessage,
    deleteMessage,
    typingUsers,
    handleTyping
  } = useChatCollaboration({ workspaceId, roomId });

  const {
    addReaction,
    removeReaction
  } = useChatFeatures(workspaceId, roomId);

  // Gérer la réponse à un message
  const handleReply = (messageId: string) => {
    const messageToReply = messages.find(msg => msg.id === messageId);
    if (messageToReply) {
      setReplyTo(messageToReply);
      toast.success(`Réponse à ${messageToReply.username || 'Utilisateur'}`);
    }
  };

  // Annuler la réponse
  const handleCancelReply = () => {
    setReplyTo(undefined);
  };

  // Envoyer un message
  const handleSendMessage = async (content: string, messageType: string = 'text', replyToId?: string) => {
    try {
      await sendMessage(content, messageType, replyToId);
      setReplyTo(undefined); // Réinitialiser la réponse après envoi
    } catch (error) {
      console.error('Erreur lors de l\'envoi du message:', error);
      throw error;
    }
  };

  // Modifier un message
  const handleEditMessage = async (messageId: string, newContent: string) => {
    try {
      await editMessage(messageId, newContent);
    } catch (error) {
      console.error('Erreur lors de la modification du message:', error);
      toast.error('Erreur lors de la modification du message');
    }
  };

  // Supprimer un message
  const handleDeleteMessage = async (messageId: string) => {
    try {
      await deleteMessage(messageId);
    } catch (error) {
      console.error('Erreur lors de la suppression du message:', error);
      toast.error('Erreur lors de la suppression du message');
    }
  };

  // Ajouter une réaction
  const handleReactionAdd = async (messageId: string, emoji: string) => {
    try {
      await addReaction(messageId, emoji);
    } catch (error) {
      console.error('Erreur lors de l\'ajout de la réaction:', error);
      toast.error('Erreur lors de l\'ajout de la réaction');
    }
  };

  // Supprimer une réaction
  const handleReactionRemove = async (messageId: string, emoji: string) => {
    try {
      await removeReaction(messageId, emoji);
    } catch (error) {
      console.error('Erreur lors de la suppression de la réaction:', error);
      toast.error('Erreur lors de la suppression de la réaction');
    }
  };

  // Gérer l'indicateur de frappe
  useEffect(() => {
    setIsTyping(typingUsers.length > 0);
  }, [typingUsers]);

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-900" style={{ height: '100vh', maxHeight: '100vh' }}>
      {/* En-tête du chat - FIXE en haut */}
      <div className="flex-shrink-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
      <ChatHeader
        roomName={roomName}
        userCount={memberCount}
        roomId={roomId}
        workspaceId={workspaceId}
        onAIAssistant={() => setShowAIAssistant(!showAIAssistant)}
        onAutoSummary={() => setShowAutoSummary(true)}
        onSmartSuggestions={() => setShowSmartSuggestions(true)}
      />
      </div>

      {/* Zone des messages - HAUTEUR FIXE avec SCROLL */}
      <div className="flex-1 overflow-hidden" style={{ height: 'calc(100vh - 180px)', minHeight: 'calc(100vh - 180px)' }}>
        <div className="h-full overflow-y-auto" style={{ scrollbarWidth: 'thin', scrollbarColor: '#d1d5db #f3f4f6' }}>
          <ChatMessages
            messages={messages}
            onEdit={handleEditMessage}
            onDelete={handleDeleteMessage}
            onReply={handleReply}
            onReactionAdd={handleReactionAdd}
            onReactionRemove={handleReactionRemove}
          />
        </div>
      </div>

      {/* Indicateur de frappe - FIXE */}
      {isTyping && (
        <div className="flex-shrink-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
          <TypingIndicator typingUsers={typingUsers} />
        </div>
      )}

      {/* Zone de saisie - FIXE en bas */}
      <div className="flex-shrink-0 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
        <ChatInput
          onSendMessage={handleSendMessage}
          onTyping={handleTyping}
          isTyping={isTyping}
          replyTo={replyTo}
          onCancelReply={handleCancelReply}
          disabled={false}
        />
      </div>

      {/* 🤖 AI Features */}
      <AIChatAssistant
        workspaceId={workspaceId}
        roomId={roomId}
        recentMessages={messages}
        isVisible={showAIAssistant}
        onToggle={() => setShowAIAssistant(!showAIAssistant)}
      />

      {showAutoSummary && (
        <AutoSummary
          workspaceId={workspaceId}
          roomId={roomId}
          messages={messages}
          onClose={() => setShowAutoSummary(false)}
        />
      )}

      <SmartSuggestions
        workspaceId={workspaceId}
        userId={user?.id || 'd4d1b4e8-2f9c-4a47-8a61-368a949f021b'} // ID utilisateur de démo
        isVisible={showSmartSuggestions}
        onClose={() => setShowSmartSuggestions(false)}
      />
    </div>
  );
};

export default ChatInterface;