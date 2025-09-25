import React, { useState, useRef, useEffect } from 'react';
import { Send, X, Reply } from 'lucide-react';
import { ChatMessage } from '../../types';
import toast from 'react-hot-toast';

interface ChatInputProps {
  onSendMessage: (content: string, messageType?: string, replyTo?: string) => void;
  onTyping?: () => void;
  isTyping?: boolean;
  replyTo?: ChatMessage;
  onCancelReply?: () => void;
  disabled?: boolean;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  onTyping,
  isTyping = false,
  replyTo,
  onCancelReply,
  disabled = false
}) => {
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localIsTyping, setLocalIsTyping] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Focus sur le textarea quand replyTo change
  useEffect(() => {
    if (replyTo && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [replyTo]);

  // Gérer la frappe
  const handleTyping = () => {
    if (!localIsTyping) {
      setLocalIsTyping(true);
      onTyping?.();
    }

    // Réinitialiser le timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Arrêter la frappe après 2 secondes d'inactivité
    typingTimeoutRef.current = setTimeout(() => {
      setLocalIsTyping(false);
    }, 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!message.trim() || isSubmitting || disabled) {
      return;
    }

    if (message.length > 2000) {
      toast.error('Le message est trop long (max 2000 caractères)');
      return;
    }

    setIsSubmitting(true);
    setLocalIsTyping(false);
    
    // Nettoyer le timeout de frappe
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    try {
      await onSendMessage(
        message.trim(), 
        'text', 
        replyTo?.id
      );
      setMessage('');
      toast.success('Message envoyé');
    } catch (error) {
      console.error('Erreur lors de l\'envoi du message:', error);
      toast.error('Erreur lors de l\'envoi du message');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleCancelReply = () => {
    if (onCancelReply) {
      onCancelReply();
    }
  };

  // Nettoyer le timeout au démontage
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
      {/* Indicateur de réponse */}
      {replyTo && (
        <div className="mb-3 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-blue-700 dark:text-blue-300">
              <Reply className="w-4 h-4" />
              <span className="font-medium">Répondre à {replyTo.username || 'Utilisateur'}:</span>
              <span className="truncate max-w-[300px]">
                {replyTo.content.length > 50 
                  ? `${replyTo.content.substring(0, 50)}...` 
                  : replyTo.content
                }
              </span>
            </div>
            <button
              onClick={handleCancelReply}
              className="p-1 text-blue-500 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-800 rounded transition-colors"
              title="Annuler la réponse"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Indicateur de frappe */}
      {isTyping && (
        <div className="mb-2 text-sm text-gray-500 dark:text-gray-400 italic">
          Quelqu'un est en train d'écrire...
        </div>
      )}

      {/* Formulaire d'envoi */}
      <form onSubmit={handleSubmit} className="flex items-end gap-3">
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              handleTyping();
            }}
            onKeyDown={handleKeyDown}
            placeholder={replyTo ? "Tapez votre réponse..." : "Tapez votre message..."}
            className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            rows={1}
            maxLength={2000}
            disabled={disabled || isSubmitting}
            style={{
              minHeight: '44px',
              maxHeight: '120px'
            }}
            onInput={(e) => {
              const target = e.target as HTMLTextAreaElement;
              target.style.height = 'auto';
              target.style.height = Math.min(target.scrollHeight, 120) + 'px';
            }}
          />
          
          {/* Compteur de caractères */}
          <div className="absolute bottom-2 right-2 text-xs text-gray-400">
            {message.length}/2000
          </div>
        </div>

        <button
          type="submit"
          disabled={!message.trim() || isSubmitting || disabled}
          className="px-4 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
        >
          <Send className="w-4 h-4" />
          {isSubmitting ? 'Envoi...' : 'Envoyer'}
        </button>
      </form>

      {/* Conseils d'utilisation */}
      <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        Appuyez sur <kbd className="px-1 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs">Entrée</kbd> pour envoyer, 
        <kbd className="px-1 py-0.5 bg-gray-200 dark:bg-gray-700 rounded text-xs ml-1">Shift + Entrée</kbd> pour une nouvelle ligne
      </div>
    </div>
  );
};

export default ChatInput;
