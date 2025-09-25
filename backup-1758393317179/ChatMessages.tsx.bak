import React, { useRef, useEffect } from 'react';
import { ChatMessage } from '../../types';
import MessageItem from './MessageItem';

interface ChatMessagesProps {
  messages: ChatMessage[];
  onEdit: (messageId: string, newContent: string) => void;
  onDelete: (messageId: string) => void;
  onReply: (messageId: string) => void;
  onReactionAdd: (messageId: string, emoji: string) => void;
  onReactionRemove: (messageId: string, emoji: string) => void;
}

export const ChatMessages: React.FC<ChatMessagesProps> = ({
  messages,
  onEdit,
  onDelete,
  onReply,
  onReactionAdd,
  onReactionRemove
}) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fonction pour obtenir le message de réponse
  const getReplyToMessage = (replyToId: string): ChatMessage | undefined => {
    return messages.find(msg => msg.id === replyToId);
  };

  // Scroll automatique vers le bas
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-500 dark:text-gray-400">
        <div className="text-center">
          <div className="text-6xl mb-4">💬</div>
          <h3 className="text-lg font-medium mb-2">Aucun message</h3>
          <p className="text-sm">Soyez le premier à envoyer un message !</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 p-4 space-y-4">
      {messages.map((message) => (
        <MessageItem
          key={message.id}
          message={message}
          onEdit={onEdit}
          onDelete={onDelete}
          onReply={onReply}
          onReactionAdd={onReactionAdd}
          onReactionRemove={onReactionRemove}
          replyTo={message.reply_to ? getReplyToMessage(message.reply_to) : undefined}
        />
      ))}
      
      {/* Référence pour le scroll automatique */}
      <div ref={messagesEndRef} />
    </div>
  );
};

export default ChatMessages;
