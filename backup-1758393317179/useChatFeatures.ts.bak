import { useState, useCallback } from 'react';
import { useSocket } from './useSocket';
import reactionService from '../services/reactionService';
import fileService from '../services/fileService';
import statusService from '../services/statusService';
import { CreateReactionData, RemoveReactionData, UpdateStatusData, ChatFile } from '../types/chat';
import toast from 'react-hot-toast';

export const useChatFeatures = (workspaceId: string, roomId?: string) => {
  const { socket } = useSocket("http://localhost:3001");
  const [isUploading, setIsUploading] = useState(false);

  // Gestion des réactions
  const addReaction = useCallback(async (messageId: string, emoji: string) => {
    try {
      const reactionData: CreateReactionData = { message_id: messageId, emoji };
      const reaction = await reactionService.addReaction(reactionData);
      
      if (reaction === null) {
        // Réaction supprimée (toggle)
        toast.success('Réaction supprimée !');
        return null;
      }
      
      // Émettre l'événement WebSocket
      if (socket) {
        socket.emit('add_reaction', {
          messageId,
          emoji,
          workspaceId,
          roomId
        });
      }

      toast.success('Réaction ajoutée !');
      return reaction;
    } catch (error) {
      console.error('Error adding reaction:', error);
      toast.error('Erreur lors de l\'ajout de la réaction');
      throw error;
    }
  }, [socket, workspaceId, roomId]);

  const removeReaction = useCallback(async (messageId: string, emoji: string) => {
    try {
      const reactionData: RemoveReactionData = { message_id: messageId, emoji };
      const success = await reactionService.removeReaction(reactionData);
      
      if (success && socket) {
        socket.emit('remove_reaction', {
          messageId,
          emoji,
          workspaceId,
          roomId
        });
      }

      toast.success('Réaction supprimée !');
      return success;
    } catch (error) {
      console.error('Error removing reaction:', error);
      toast.error('Erreur lors de la suppression de la réaction');
      throw error;
    }
  }, [socket, workspaceId, roomId]);

  // Gestion des fichiers
  const uploadFile = useCallback(async (file: File, messageId: string): Promise<ChatFile | null> => {
    try {
      setIsUploading(true);
      const chatFile = await fileService.uploadFile(file, messageId);
      
      // Émettre l'événement WebSocket
      if (socket) {
        socket.emit('file_uploaded', {
          messageId,
          file: chatFile,
          workspaceId,
          roomId
        });
      }

      toast.success('Fichier uploadé avec succès !');
      return chatFile;
    } catch (error) {
      console.error('Error uploading file:', error);
      toast.error('Erreur lors de l\'upload du fichier');
      return null;
    } finally {
      setIsUploading(false);
    }
  }, [socket, workspaceId, roomId]);

  const deleteFile = useCallback(async (fileId: string, messageId: string): Promise<boolean> => {
    try {
      const success = await fileService.deleteFile(fileId);
      
      if (success && socket) {
        socket.emit('file_deleted', {
          fileId,
          messageId,
          workspaceId,
          roomId
        });
      }

      toast.success('Fichier supprimé !');
      return success;
    } catch (error) {
      console.error('Error deleting file:', error);
      toast.error('Erreur lors de la suppression du fichier');
      return false;
    }
  }, [socket, workspaceId, roomId]);

  // Gestion des statuts
  const updateStatus = useCallback(async (statusData: UpdateStatusData) => {
    try {
      const status = await statusService.updateUserStatus(workspaceId, statusData);
      
      // Émettre l'événement WebSocket
      if (socket) {
        socket.emit('status_update', {
          status: statusData.status,
          customStatus: statusData.custom_status,
          workspaceId
        });
      }

      toast.success('Statut mis à jour !');
      return status;
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Erreur lors de la mise à jour du statut');
      throw error;
    }
  }, [socket, workspaceId]);

  const updateActivity = useCallback(async () => {
    try {
      await statusService.updateUserActivity(workspaceId);
      
      // Émettre l'événement WebSocket
      if (socket) {
        socket.emit('activity_update', { workspaceId });
      }
    } catch (error) {
      console.error('Error updating activity:', error);
    }
  }, [socket, workspaceId]);

  const markAsAway = useCallback(async () => {
    try {
      await statusService.markUserAway(workspaceId);
      await updateStatus({ status: 'away' });
    } catch (error) {
      console.error('Error marking as away:', error);
    }
  }, [workspaceId, updateStatus]);

  const markAsBusy = useCallback(async () => {
    try {
      await statusService.markUserBusy(workspaceId);
      await updateStatus({ status: 'busy' });
    } catch (error) {
      console.error('Error marking as busy:', error);
    }
  }, [workspaceId, updateStatus]);

  const markAsDnd = useCallback(async () => {
    try {
      await statusService.markUserDnd(workspaceId);
      await updateStatus({ status: 'dnd' });
    } catch (error) {
      console.error('Error marking as DND:', error);
    }
  }, [workspaceId, updateStatus]);

  const markAsOffline = useCallback(async () => {
    try {
      await statusService.markUserOffline(workspaceId);
      await updateStatus({ status: 'offline' });
    } catch (error) {
      console.error('Error marking as offline:', error);
    }
  }, [workspaceId, updateStatus]);

  const setCustomStatus = useCallback(async (customStatus: string) => {
    try {
      const status = await statusService.setCustomStatus(workspaceId, customStatus);
      
      // Émettre l'événement WebSocket
      if (socket) {
        socket.emit('status_update', {
          status: status.status,
          customStatus: status.custom_status,
          workspaceId
        });
      }

      toast.success('Statut personnalisé défini !');
      return status;
    } catch (error) {
      console.error('Error setting custom status:', error);
      toast.error('Erreur lors de la définition du statut personnalisé');
      throw error;
    }
  }, [socket, workspaceId]);

  return {
    // Réactions
    addReaction,
    removeReaction,
    
    // Fichiers
    uploadFile,
    deleteFile,
    isUploading,
    
    // Statuts
    updateStatus,
    updateActivity,
    markAsAway,
    markAsBusy,
    markAsDnd,
    markAsOffline,
    setCustomStatus
  };
};
