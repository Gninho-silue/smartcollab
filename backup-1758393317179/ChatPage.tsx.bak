import React, { useState, useEffect } from 'react';
import { Plus, MessageCircle, Hash, Lock, Users, Edit3, Trash2, LogIn, LogOut } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import chatService from '../services/chatService';
import { ChatInterface } from '../components/chat';
import { ChatRoom } from '../types';
import toast from 'react-hot-toast';

interface ChatPageProps {
  workspaceId: string;
}

export const ChatPage: React.FC<ChatPageProps> = ({ workspaceId }) => {
  const { currentUser: user } = useAuth();
  const [rooms, setRooms] = useState<ChatRoom[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<ChatRoom | null>(null);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [showEditRoom, setShowEditRoom] = useState(false);
  const [showDeleteRoom, setShowDeleteRoom] = useState(false);
  const [editingRoom, setEditingRoom] = useState<ChatRoom | null>(null);
  const [deletingRoom, setDeletingRoom] = useState<ChatRoom | null>(null);
  const [loading, setLoading] = useState(true);
  const [newRoomData, setNewRoomData] = useState({
    name: '',
    description: '',
    type: 'general' as const
  });

  const [editRoomData, setEditRoomData] = useState({
    name: '',
    description: '',
    type: 'general' as 'general' | 'project' | 'private' | 'announcement'
  });

  // ✅ Obtenir l'icône du type de salle
  const getRoomIcon = (type: string) => {
    switch (type) {
      case 'general':
        return <Hash className="w-4 h-4" />;
      case 'project':
        return <MessageCircle className="w-4 h-4" />;
      case 'private':
        return <Lock className="w-4 h-4" />;
      case 'announcement':
        return <Users className="w-4 h-4" />;
      default:
        return <MessageCircle className="w-4 h-4" />;
    }
  };

  // ✅ Ouvrir le modal d'édition
  const openEditModal = (room: ChatRoom) => {
    setEditingRoom(room);
    setEditRoomData({
      name: room.name,
      description: room.description || '',
      type: room.type || 'general'
    });
    setShowEditRoom(true);
  };

  // ✅ Ouvrir le modal de suppression
  const openDeleteModal = (room: ChatRoom) => {
    setDeletingRoom(room);
    setShowDeleteRoom(true);
  };

  // Charger les salles de chat
  const loadRooms = async () => {
    try {
      console.log('🔍 Loading chat rooms for workspace:', workspaceId);
      setLoading(true);
      const result = await chatService.getWorkspaceChatRooms(workspaceId);
      
      console.log('🔍 Chat rooms API response:', result);
      
      // ✅ Le service retourne directement un tableau, pas un objet avec data
      if (Array.isArray(result)) {
        console.log('🔍 Found rooms array:', result);
        const chatRooms = result;
        
        // ✅ Créer une salle "Général" par défaut si aucune n'existe
        if (chatRooms.length === 0) {
          try {
            const defaultRoom = await chatService.createChatRoom({
              name: 'Général',
              description: 'Salle de chat générale du workspace',
              type: 'general',
              workspace_id: workspaceId,
              created_by: user?.id || 'system',
              members: [user?.id || 'system'],
              settings: {
                allowFiles: true,
                allowMentions: true,
                moderationEnabled: false,
                maxMessageLength: 2000
              }
            });
            console.log('✅ Default room created:', defaultRoom);
            setRooms([defaultRoom]);
            setSelectedRoom(defaultRoom);
          } catch (error) {
            console.error('❌ Failed to create default room:', error);
            toast.error('Impossible de créer la salle générale par défaut');
            setRooms([]);
          }
        } else {
          // ✅ Filtrer et traiter les salles existantes
          const roomsArray = chatRooms.map(room => ({
            ...room,
            id: room.id || `room-${Date.now()}`,
            name: room.name || 'Salle sans nom',
            type: room.type || 'general'
          }));

          console.log('🔍 Valid rooms after filtering:', roomsArray);
          setRooms(roomsArray);
          
          // Sélectionner la première salle par défaut
          if (!selectedRoom && roomsArray.length > 0) {
            setSelectedRoom(roomsArray[0]);
          }
        }
      } else {
        console.log('❌ Result is not an array:', result);
        toast.error('Format de données invalide reçu du serveur');
        setRooms([]);
      }
    } catch (error) {
      console.error('❌ Error loading chat rooms:', error);
      toast.error('Erreur lors du chargement des salles de chat');
      setRooms([]);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Rejoindre une salle
  const handleJoinRoom = async (room: ChatRoom) => {
    try {
      const success = await chatService.joinChatRoom(room.id);
      if (success) {
        toast.success(`Vous avez rejoint la salle "${room.name}"`);
        loadRooms(); // Recharger pour mettre à jour l'état
      } else {
        toast.error('Impossible de rejoindre la salle');
      }
    } catch (error) {
      toast.error('Erreur lors de la jointure à la salle');
    }
  };

  // ✅ Quitter une salle
  const handleLeaveRoom = async (room: ChatRoom) => {
    try {
      const success = await chatService.leaveChatRoom(room.id);
      if (success) {
        toast.success(`Vous avez quitté la salle "${room.name}"`);
        if (selectedRoom?.id === room.id) {
          setSelectedRoom(null);
        }
        loadRooms(); // Recharger pour mettre à jour l'état
      } else {
        toast.error('Impossible de quitter la salle');
      }
    } catch (error) {
      toast.error('Erreur lors de la sortie de la salle');
    }
  };

  // ✅ Éditer une salle
  const handleEditRoom = async () => {
    if (!editingRoom || !editRoomData.name.trim()) {
      toast.error('Le nom de la salle est requis');
      return;
    }

    try {
      const updatedRoom = await chatService.updateChatRoom(editingRoom.id, {
        name: editRoomData.name.trim(),
        description: editRoomData.description.trim(),
        type: editRoomData.type
      });
      
      toast.success('Salle mise à jour avec succès');
      setShowEditRoom(false);
      setEditingRoom(null);
      loadRooms(); // Recharger pour mettre à jour l'état
      
      if (selectedRoom?.id === editingRoom.id) {
        setSelectedRoom(updatedRoom);
      }
    } catch (error) {
      toast.error('Erreur lors de la mise à jour de la salle');
    }
  };

  // ✅ Supprimer une salle
  const handleDeleteRoom = async () => {
    if (!deletingRoom) return;

    try {
      const success = await chatService.deleteChatRoom(deletingRoom.id);
      if (success) {
        toast.success('Salle supprimée avec succès');
        setShowDeleteRoom(false);
        setDeletingRoom(null);
        
        if (selectedRoom?.id === deletingRoom.id) {
          setSelectedRoom(null);
        }
        loadRooms(); // Recharger pour mettre à jour l'état
      } else {
        toast.error('Impossible de supprimer la salle');
      }
    } catch (error) {
      toast.error('Erreur lors de la suppression de la salle');
    }
  };

  // Créer une nouvelle salle
  const handleCreateRoom = async () => {
    if (!newRoomData.name.trim()) {
      toast.error('Le nom de la salle est requis');
      return;
    }

    if (newRoomData.name.length > 50) {
      toast.error('Le nom de la salle est trop long (max 50 caractères)');
      return;
    }

    try {
      const newRoom = await chatService.createChatRoom({
        name: newRoomData.name.trim(),
        description: newRoomData.description.trim(),
        type: newRoomData.type,
        workspace_id: workspaceId,
        created_by: user?.id || 'system',
        members: [user?.id || 'system'],
        settings: {
          allowFiles: true,
          allowMentions: true,
          moderationEnabled: false,
          maxMessageLength: 2000
        }
      });

      setRooms(prev => [...prev, newRoom]);
      setSelectedRoom(newRoom);
      setShowCreateRoom(false);
      setNewRoomData({ name: '', description: '', type: 'general' });
      toast.success(`Salle "${newRoom.name}" créée avec succès !`);
    } catch (error) {
      toast.error('Erreur lors de la création de la salle');
    }
  };

  // Vérifier si l'utilisateur est membre d'une salle
  const isMember = (room: ChatRoom) => {
    return room.members && room.members.includes(user?.id || '');
  };

  // Vérifier si l'utilisateur peut modifier/supprimer une salle
  const canManage = (room: ChatRoom) => {
    return room.created_by === user?.id;
  };

  useEffect(() => {
    loadRooms();
  }, [workspaceId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement des salles de chat...</div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="flex-shrink-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <MessageCircle className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            <div>
              <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Chat</h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Communiquez avec votre équipe en temps réel
              </p>
            </div>
          </div>
          
          <button
            onClick={() => setShowCreateRoom(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-5 w-5" />
            Nouvelle Salle
          </button>
        </div>
      </div>

      {/* Contenu principal avec sidebar et chat */}
      <div className="flex-1 flex min-h-0">
        {/* Liste des salles */}
        <div className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col flex-shrink-0">
          {/* En-tête de la liste */}
          <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Salles de Chat</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {rooms.length} salle{rooms.length !== 1 ? 's' : ''}
            </p>
          </div>

          {/* Liste des salles */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-2 text-gray-600 dark:text-gray-400">Chargement...</span>
              </div>
            ) : rooms.length === 0 ? (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <MessageCircle className="w-12 h-12 mx-auto mb-2 text-gray-300 dark:text-gray-600" />
                <p>Aucune salle de chat</p>
                <p className="text-sm">Créez votre première salle pour commencer</p>
              </div>
            ) : (
              <div className="p-2 space-y-1">
                {rooms.map((room) => (
                  <div
                    key={room.id}
                    className={`p-3 rounded-lg cursor-pointer transition-colors ${
                      selectedRoom?.id === room.id
                        ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border-r-2 border-blue-500'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'
                    }`}
                    onClick={() => setSelectedRoom(room)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {getRoomIcon(room.type)}
                        <span className="font-medium truncate">{room.name}</span>
                      </div>
                      
                      <div className="flex items-center gap-1">
                        {room.members?.includes(user?.id || '') ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleLeaveRoom(room);
                            }}
                            className="p-1 text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                            title="Quitter la salle"
                          >
                            <LogOut className="w-3 h-3" />
                          </button>
                        ) : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleJoinRoom(room);
                            }}
                            className="p-1 text-gray-400 hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 rounded transition-colors"
                            title="Rejoindre la salle"
                          >
                            <LogIn className="w-3 h-3" />
                          </button>
                        )}
                        
                        {room.created_by === user?.id && (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditModal(room);
                              }}
                              className="p-1 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                              title="Modifier la salle"
                            >
                              <Edit3 className="w-3 h-3" />
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                openDeleteModal(room);
                              }}
                              className="p-1 text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-900/20 rounded transition-colors"
                              title="Supprimer la salle"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                    
                    {room.description && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 truncate">
                        {room.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Interface de chat */}
        <div className="flex-1 min-w-0">
          {selectedRoom ? (
            <ChatInterface
              workspaceId={workspaceId}
              roomId={selectedRoom.id}
              roomName={selectedRoom.name}
              memberCount={selectedRoom.members?.length || 0}
            />
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500 dark:text-gray-400">
              <div className="text-center">
                <MessageCircle className="w-16 h-16 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
                <h3 className="text-lg font-medium mb-2">Sélectionnez une salle de chat</h3>
                <p className="text-sm">Choisissez une salle dans la liste pour commencer à discuter</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal de création de salle */}
      {showCreateRoom && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96">
            <h3 className="text-lg font-semibold mb-4">Créer une nouvelle salle</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom de la salle
                </label>
                <input
                  type="text"
                  value={newRoomData.name}
                  onChange={(e) => setNewRoomData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Nom de la salle"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={newRoomData.description}
                  onChange={(e) => setNewRoomData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Description de la salle"
                  rows={3}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type
                </label>
                <select
                  value={newRoomData.type}
                  onChange={(e) => setNewRoomData(prev => ({ ...prev, type: e.target.value as any }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="general">Général</option>
                  <option value="project">Projet</option>
                  <option value="private">Privé</option>
                  <option value="announcement">Annonce</option>
                </select>
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <button
                onClick={handleCreateRoom}
                className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
              >
                Créer
              </button>
              <button
                onClick={() => setShowCreateRoom(false)}
                className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal d'édition de salle */}
      {showEditRoom && editingRoom && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96">
            <h3 className="text-lg font-semibold mb-4">Modifier la salle</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom de la salle
                </label>
                <input
                  type="text"
                  value={editRoomData.name}
                  onChange={(e) => setEditRoomData(prev => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Nom de la salle"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={editRoomData.description}
                  onChange={(e) => setEditRoomData(prev => ({ ...prev, description: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Description de la salle"
                  rows={3}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type
                </label>
                <select
                  value={editRoomData.type}
                  onChange={(e) => setEditRoomData(prev => ({ ...prev, type: e.target.value as any }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="general">Général</option>
                  <option value="project">Projet</option>
                  <option value="private">Privé</option>
                  <option value="announcement">Annonce</option>
                </select>
              </div>
            </div>
            
            <div className="flex gap-3 mt-6">
              <button
                onClick={handleEditRoom}
                className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
              >
                Enregistrer
              </button>
              <button
                onClick={() => setShowEditRoom(false)}
                className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de suppression de salle */}
      {showDeleteRoom && deletingRoom && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96">
            <h3 className="text-lg font-semibold mb-4">Supprimer la salle</h3>
            <p className="text-sm text-gray-700 mb-4">
              Êtes-vous sûr de vouloir supprimer la salle "{deletingRoom.name}"? Cette action est irréversible.
            </p>
            
            <div className="flex gap-3">
              <button
                onClick={handleDeleteRoom}
                className="flex-1 px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600"
              >
                Supprimer
              </button>
              <button
                onClick={() => setShowDeleteRoom(false)}
                className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
