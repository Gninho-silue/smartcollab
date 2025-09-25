import { useState, useEffect, useCallback } from 'react';
import { reactionService } from '../services';
import { MessageReaction } from '../types/chat';
import { useAuth } from './useAuth';

interface UseReactionsProps {
  messageId: string;
}

export const useReactions = ({ messageId }: UseReactionsProps) => {
  const [reactions, setReactions] = useState<MessageReaction[]>([]);
  const [loading, setLoading] = useState(false);
  const { currentUser } = useAuth();

  // Récupérer les réactions d'un message
  const fetchReactions = useCallback(async () => {
    try {
      setLoading(true);
      const messageReactions = await reactionService.getMessageReactions(messageId);
      console.log('🔍 Réactions récupérées:', messageReactions);
      console.log('🔍 Emojis bruts:', messageReactions.map(r => ({ emoji: r.emoji, emojiLength: r.emoji.length, emojiBytes: Array.from(r.emoji).map(c => c.charCodeAt(0)) })));
      setReactions(messageReactions);
    } catch (error) {
      console.error('Error fetching reactions:', error);
    } finally {
      setLoading(false);
    }
  }, [messageId]);

  // Ajouter une réaction
  const addReaction = useCallback(async (emoji: string) => {
    try {
      const reaction = await reactionService.addReaction({ message_id: messageId, emoji });
      
      if (reaction === null) {
        // Réaction supprimée, rafraîchir la liste
        await fetchReactions();
        return null;
      }
      
      // Réaction ajoutée, rafraîchir la liste
      await fetchReactions();
      return reaction;
    } catch (error) {
      console.error('Error adding reaction:', error);
      throw error;
    }
  }, [messageId, fetchReactions]);

  // Supprimer une réaction
  const removeReaction = useCallback(async (emoji: string) => {
    try {
      const success = await reactionService.removeReaction({ message_id: messageId, emoji });
      if (success) {
        await fetchReactions();
      }
      return success;
    } catch (error) {
      console.error('Error removing reaction:', error);
      throw error;
    }
  }, [messageId, fetchReactions]);

  // Vérifier si l'utilisateur actuel a réagi avec un emoji
  const hasUserReacted = useCallback((emoji: string) => {
    if (!currentUser) return false;
    return reactions.some(reaction => 
      reaction.emoji === emoji && reaction.user_id === currentUser.id
    );
  }, [reactions, currentUser]);

  // Obtenir le nombre de réactions pour un emoji
  const getReactionCount = useCallback((emoji: string) => {
    return reactions.filter(reaction => reaction.emoji === emoji).length;
  }, [reactions]);

  // Grouper les réactions par emoji
  const groupedReactions = reactions.reduce((acc, reaction) => {
    console.log('🔍 Traitement emoji:', { emoji: reaction.emoji, type: typeof reaction.emoji, length: reaction.emoji?.length });
    
    const existing = acc.find(g => g.emoji === reaction.emoji);
    if (existing) {
      existing.count++;
      existing.users.push(reaction.user_id);
    } else {
      acc.push({
        emoji: reaction.emoji,
        count: 1,
        users: [reaction.user_id],
        currentUserReacted: hasUserReacted(reaction.emoji)
      });
    }
    return acc;
  }, [] as Array<{
    emoji: string;
    count: number;
    users: string[];
    currentUserReacted: boolean;
  }>);

  console.log('🔍 Réactions groupées:', groupedReactions);

  // Charger les réactions au montage du composant
  useEffect(() => {
    fetchReactions();
  }, [fetchReactions]);

  return {
    reactions,
    groupedReactions,
    loading,
    addReaction,
    removeReaction,
    hasUserReacted,
    getReactionCount,
    refreshReactions: fetchReactions
  };
};
