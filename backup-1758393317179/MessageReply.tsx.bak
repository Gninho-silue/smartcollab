import React from 'react';
import { ChatMessage } from '../../types';

interface MessageReplyProps {
  replyTo: ChatMessage;
  onReplyClick?: (messageId: string) => void;
}

const MessageReply: React.FC<MessageReplyProps> = ({ replyTo, onReplyClick }) => {
  if (!replyTo) return null;

  return (
    <div 
      className="bg-gray-100 dark:bg-gray-800 rounded-lg p-2 mb-2 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
      onClick={() => onReplyClick?.(replyTo.id)}
    >
      <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
        <span className="font-medium">↩️ Réponse à {replyTo.username || 'Utilisateur'}:</span>
        <span className="truncate max-w-[200px]">
          {replyTo.content.length > 50 
            ? `${replyTo.content.substring(0, 50)}...` 
            : replyTo.content
          }
        </span>
      </div>
    </div>
  );
};

export default MessageReply;
