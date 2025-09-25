import React, { useState, useEffect } from 'react';
import { User, Users, Crown, Shield, UserCheck, UserX } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import  chatService  from '../../services/chatService';

interface ChatMember {
  id: string;
  username: string;
  email: string;
  avatar?: string;
  role: 'owner' | 'admin' | 'member';
  status: 'online' | 'away' | 'offline';
  lastSeen?: Date;
}

interface ChatMembersProps {
  roomId: string;
  workspaceId: string;
  onMemberClick?: (member: ChatMember) => void;
}

export const ChatMembers: React.FC<ChatMembersProps> = ({
  roomId,
  workspaceId,
  onMemberClick
}) => {
  const [members, setMembers] = useState<ChatMember[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { currentUser } = useAuth();

  // Charger les vrais membres depuis l'API
  useEffect(() => {
    const loadMembers = async () => {
      if (!isOpen) return;
      
      setIsLoading(true);
      try {
        const members = await chatService.getChatRoomMembers(roomId);
        
        // Transformer les données de l'API en format local
        const transformedMembers: ChatMember[] = members.map((member: any) => ({
          id: member.id,
          username: member.username || member.email?.split('@')[0] || 'Utilisateur',
          email: member.email || '',
          avatar: member.avatar_url,
          role: member.role || 'member',
          status: member.status || 'offline',
          lastSeen: member.last_seen ? new Date(member.last_seen) : undefined
        }));
        
        setMembers(transformedMembers);
      } catch (error) {
        console.error('Erreur lors du chargement des membres:', error);
        // En cas d'erreur, afficher un message d'erreur
        setMembers([]);
      } finally {
        setIsLoading(false);
      }
    };

    loadMembers();
  }, [isOpen, roomId, workspaceId]);

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'owner':
        return <Crown className="w-4 h-4 text-yellow-500" />;
      case 'admin':
        return <Shield className="w-4 h-4 text-blue-500" />;
      default:
        return <User className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'online':
        return <UserCheck className="w-4 h-4 text-green-500" />;
      case 'away':
        return <UserX className="w-4 h-4 text-yellow-500" />;
      default:
        return <UserX className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online':
        return 'bg-green-500';
      case 'away':
        return 'bg-yellow-500';
      default:
        return 'bg-gray-400';
    }
  };

  return (
    <div className="relative">
      {/* Bouton pour ouvrir/fermer la liste */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
      >
        <Users className="w-4 h-4" />
        <span>Membres ({members.length})</span>
      </button>

      {/* Liste des membres */}
      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg z-50">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Membres du Chat
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {members.length} membre(s) dans cette salle
            </p>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {isLoading ? (
              <div className="p-4 text-center text-gray-500 dark:text-gray-400">
                Chargement des membres...
              </div>
            ) : members.length === 0 ? (
              <div className="p-4 text-center text-gray-500 dark:text-gray-400">
                Aucun membre trouvé
              </div>
            ) : (
              <div className="divide-y divide-gray-200 dark:divide-gray-700">
                {members.map((member) => (
                  <div
                    key={member.id}
                    onClick={() => onMemberClick?.(member)}
                    className="flex items-center gap-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer transition-colors"
                  >
                    {/* Avatar */}
                    <div className="relative">
                      <div className="w-10 h-10 bg-gray-300 dark:bg-gray-600 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          {member.username.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      {/* Indicateur de statut */}
                      <div className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-white dark:border-gray-800 ${getStatusColor(member.status)}`} />
                    </div>

                    {/* Informations du membre */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {member.username}
                        </span>
                        {getRoleIcon(member.role)}
                        {getStatusIcon(member.status)}
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                        {member.email}
                      </p>
                    </div>

                    {/* Actions (si admin/owner) */}
                    {currentUser && (currentUser.id === member.id || ['owner', 'admin'].includes(currentUser.role || '')) && (
                      <div className="flex items-center gap-1">
                        <button className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
                          <Shield className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
