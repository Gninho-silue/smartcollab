import React, { useState } from 'react';
import { ChatMessage } from '../../types';
import { Edit2, Trash2, Reply, MoreVertical } from 'lucide-react';
import MessageReply from './MessageReply';
import { MessageReactions } from './MessageReactions';
import { useAuth } from '../../hooks/useAuth';
import { useReactions } from '../../hooks/useReactions';
import toast from 'react-hot-toast';

interface MessageItemProps {
  message: ChatMessage;
  onEdit: (messageId: string, newContent: string) => void;
  onDelete: (messageId: string) => void;
  onReply: (messageId: string) => void;
  onReactionAdd: (messageId: string, emoji: string) => void;
  onReactionRemove: (messageId: string, emoji: string) => void;
  replyTo?: ChatMessage;
}

export const MessageItem: React.FC<MessageItemProps> = ({ 
  message, 
  onEdit, 
  onDelete, 
  onReply,
  onReactionAdd,
  onReactionRemove,
  replyTo 
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const [showActions, setShowActions] = useState(false);
  const { currentUser: user } = useAuth();

  const isOwner = user?.id === message.user_id;
  const canEdit = isOwner;
  const canDelete = isOwner;

  // Utiliser le hook pour les vraies réactions
  const {
    groupedReactions,
    addReaction,
    removeReaction,
    loading: reactionsLoading
  } = useReactions({ messageId: message.id });

  const handleEdit = () => {
    if (!canEdit) {
      toast.error("Vous ne pouvez pas modifier ce message");
      return;
    }
    setIsEditing(true);
    setEditContent(message.content);
  };

  const handleSave = () => {
    if (editContent.trim() === message.content) {
      setIsEditing(false);
      return;
    }

    if (editContent.trim().length === 0) {
      toast.error("Le message ne peut pas être vide");
      return;
    }

    onEdit(message.id, editContent.trim());
    setIsEditing(false);
    toast.success("Message modifié avec succès");
  };

  const handleCancel = () => {
    setIsEditing(false);
    setEditContent(message.content);
  };

  const handleDelete = () => {
    if (!canDelete) {
      toast.error("Vous ne pouvez pas supprimer ce message");
      return;
    }

    if (window.confirm("Êtes-vous sûr de vouloir supprimer ce message ?")) {
      onDelete(message.id);
      toast.success("Message supprimé");
    }
  };

  const handleReply = () => {
    onReply(message.id);
  };

  const formatDate = (date: Date) => {
      const messageDate = new Date(message.created_at);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - messageDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      // Si c'est aujourd'hui, afficher seulement l'heure
      if (diffDays === 1 && messageDate.toDateString() === now.toDateString()) {
        return messageDate.toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit'
        });
      }
      
      // Si c'est hier, afficher "Hier" + heure
      if (diffDays === 2 && messageDate.toDateString() === new Date(now.getTime() - 24 * 60 * 60 * 1000).toDateString()) {
        return `Hier ${messageDate.toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit'
        })}`;
      }
      
      // Si c'est dans la même semaine, afficher le jour + heure
      if (diffDays <= 7) {
        return `${messageDate.toLocaleDateString('fr-FR', { weekday: 'short' })} ${messageDate.toLocaleTimeString('fr-FR', {
          hour: '2-digit',
          minute: '2-digit'
        })}`;
      }
      
      // Sinon, afficher la date complète + heure
      return `${messageDate.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit'
      })} ${messageDate.toLocaleTimeString('fr-FR', {
        hour: '2-digit',
        minute: '2-digit'
      })}`;
    };

  return (
    <div className="group relative mb-4">
      {/* Affichage de la réponse */}
      {replyTo && (
        <MessageReply 
          replyTo={replyTo} 
          onReplyClick={onReply}
        />
      )}

      <div className="flex items-start gap-3 p-3 bg-white dark:bg-gray-800 rounded-lg shadow-sm hover:shadow-md transition-shadow">
        {/* Avatar */}
        <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium flex-shrink-0">
          {message.username?.charAt(0).toUpperCase() || 'U'}
        </div>

        {/* Contenu du message */}
        <div className="flex-1 min-w-0">
          {/* En-tête du message */}
          <div className="flex items-center gap-2 mb-1">
            <span className="font-medium text-gray-900 dark:text-white">
              {message.username || 'Utilisateur'}
            </span>
            <span className="text-xs text-gray-500">
              {formatDate(message.created_at)}
            </span>
            {message.message_type !== 'text' && (
              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full">
                {message.message_type}
              </span>
            )}
          </div>

          {/* Contenu du message */}
          {isEditing ? (
            <div className="space-y-2">
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white resize-none"
                rows={3}
                maxLength={2000}
                autoFocus
              />
              <div className="flex items-center gap-2">
                <button
                  onClick={handleSave}
                  className="px-3 py-1 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors text-sm"
                >
                  Sauvegarder
                </button>
                <button
                  onClick={handleCancel}
                  className="px-3 py-1 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors text-sm"
                >
                  Annuler
                </button>
                <span className="text-xs text-gray-500">
                  {editContent.length}/2000
                </span>
              </div>
            </div>
          ) : (
            <div className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap break-words">
              {message.content}
            </div>
          )}
        </div>

        {/* Actions du message */}
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {/* Bouton de réponse - visible pour tous */}
          <button
            onClick={handleReply}
            className="p-1 text-gray-500 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
            title="Répondre"
          >
            <Reply className="w-4 h-4" />
          </button>

          {/* Boutons d'édition/suppression - visibles seulement pour le propriétaire */}
          {canEdit && (
            <button
              onClick={handleEdit}
              className="p-1 text-gray-500 hover:text-yellow-500 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 rounded transition-colors"
              title="Modifier"
            >
              <Edit2 className="w-4 h-4" />
            </button>
          )}

          {canDelete && (
            <button
              onClick={handleDelete}
              className="p-1 text-gray-500 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
              title="Supprimer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}

          {/* Menu d'actions pour les autres utilisateurs */}
          {!canEdit && !canDelete && (
            <button
              onClick={() => setShowActions(!showActions)}
              className="p-1 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
              title="Plus d'actions"
            >
              <MoreVertical className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Menu d'actions déroulant */}
      {showActions && (
        <div className="absolute right-0 top-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-10 min-w-[150px]">
          <button
            onClick={handleReply}
            className="w-full px-4 py-2 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2"
          >
            <Reply className="w-4 h-4" />
            Répondre
          </button>
        </div>
      )}

      {/* Réactions aux messages */}
      <MessageReactions
        messageId={message.id}
        reactions={groupedReactions.map((r, index) => ({
          id: `${r.emoji}-${index}`,
          emoji: r.emoji,
          count: r.count,
          users: r.users,
          currentUserReacted: r.currentUserReacted
        }))}
        onReactionAdd={addReaction}
        onReactionRemove={removeReaction}
        currentUserId={user?.id || ''}
      />
    </div>
  );
};

export default MessageItem;
