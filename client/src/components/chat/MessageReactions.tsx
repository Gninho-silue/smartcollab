import React, { useState } from 'react';
import { Heart, ThumbsUp, ThumbsDown, Smile, Plus } from 'lucide-react';
import { EmojiPickerCustom } from './EmojiPicker';

interface Reaction {
  id: string;
  emoji: string;
  count: number;
  users: string[];
  currentUserReacted: boolean;
}

interface MessageReactionsProps {
  messageId: string;
  reactions: Reaction[];
  onReactionAdd: (messageId: string, emoji: string) => void;
  onReactionRemove: (messageId: string, emoji: string) => void;
  currentUserId: string;
}

export const MessageReactions: React.FC<MessageReactionsProps> = ({
  messageId,
  reactions,
  onReactionAdd,
  onReactionRemove,
  currentUserId
}) => {
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const handleReactionClick = (emoji: string) => {
    const reaction = reactions.find(r => r.emoji === emoji);
    
    if (reaction && reaction.currentUserReacted) {
      onReactionRemove(messageId, emoji);
    } else {
      onReactionAdd(messageId, emoji);
    }
  };

  const handleEmojiSelect = (emoji: string) => {
    onReactionAdd(messageId, emoji);
    setShowEmojiPicker(false);
  };

  // Réactions populaires prédéfinies
  const popularEmojis = ['👍', '❤️', '😊', '🎉', '🔥', '👏'];

  return (
    <div className="flex items-center gap-1 mt-2">
      {/* Réactions existantes */}
      {reactions.map((reaction) => {
        console.log('🔍 Affichage réaction:', { emoji: reaction.emoji, type: typeof reaction.emoji, length: reaction.emoji?.length });
        return (
          <button
            key={reaction.id}
            onClick={() => handleReactionClick(reaction.emoji)}
            className={`flex items-center gap-1 px-2 py-1 rounded-full text-xs transition-colors ${
              reaction.currentUserReacted
                ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-700'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
            title={`${reaction.count} réaction${reaction.count > 1 ? 's' : ''}`}
          >
            <span className="text-sm">{reaction.emoji}</span>
            <span className="font-medium">{reaction.count}</span>
          </button>
        );
      })}

      {/* Réactions rapides populaires */}
      {reactions.length === 0 && (
        <div className="flex items-center gap-1">
          {popularEmojis.map((emoji) => (
            <button
              key={emoji}
              onClick={() => onReactionAdd(messageId, emoji)}
              className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
              title={`Réagir avec ${emoji}`}
            >
              <span className="text-sm">{emoji}</span>
            </button>
          ))}
        </div>
      )}

      {/* Bouton pour ajouter une réaction personnalisée */}
      <EmojiPickerCustom
        onEmojiSelect={handleEmojiSelect}
        isOpen={showEmojiPicker}
        onToggle={() => setShowEmojiPicker(!showEmojiPicker)}
        position="top"
      />
    </div>
  );
};
