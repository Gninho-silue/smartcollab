import React, { useState, useEffect } from 'react';
import { Users, X, UserPlus, Crown, Shield, User, Eye, Mail, Calendar } from 'lucide-react';
import { toast } from 'react-hot-toast';
import workspaceService from '../../services/workspaceService';

interface WorkspaceMembersProps {
  workspaceId: string;
  isOpen: boolean;
  onClose: () => void;
}

const WorkspaceMembers: React.FC<WorkspaceMembersProps> = ({
  workspaceId,
  isOpen,
  onClose
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'member' | 'viewer'>('member');
  const [inviting, setInviting] = useState(false);
  const [currentUserMember, setCurrentUserMember] = useState<any>(null);

  useEffect(() => {
    if (isOpen && workspaceId) {
      fetchMembers();
    }
  }, [isOpen, workspaceId]);

  // Fonction pour décoder le JWT token et extraire l'ID utilisateur
  const decodeJWT = (token: string) => {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      return JSON.parse(jsonPayload);
    } catch (error) {
      console.error('Erreur décodage JWT:', error);
      return null;
    }
  };

  const fetchMembers = async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await workspaceService.getWorkspaceMembers(workspaceId);
      if (data.success && data.data?.members) {
        const membersArray = Array.isArray(data.data.members) ? data.data.members : [];
        setMembers(membersArray);
        
        // Debug: Vérifier ce qui est dans localStorage
        console.log('🔍 Debug: localStorage keys:', Object.keys(localStorage));
        console.log('🔍 Debug: smartcollab_user:', localStorage.getItem('smartcollab_user'));
        console.log('🔍 Debug: smartcollab_token:', localStorage.getItem('smartcollab_token'));
        
        // Récupérer l'ID utilisateur depuis le JWT token
        const token = localStorage.getItem('smartcollab_token');
        let currentUserId = null;
        
        if (token) {
          const decodedToken = decodeJWT(token);
          console.log('🔍 Debug: Decoded JWT:', decodedToken);
          currentUserId = decodedToken?.userId;
          console.log('🔍 Debug: User ID from JWT:', currentUserId);
        }
        
        // Fallback: essayer localStorage
        if (!currentUserId) {
          currentUserId = localStorage.getItem('smartcollab_user_id');
        }
        
        // Fallback: essayer smartcollab_user
        if (!currentUserId) {
          const userData = localStorage.getItem('smartcollab_user');
          if (userData) {
            try {
              const user = JSON.parse(userData);
              currentUserId = user.id;
              console.log('🔍 Debug: User ID from smartcollab_user:', currentUserId);
            } catch (e) {
              console.error('Erreur parsing user data:', e);
            }
          }
        }
        
        console.log('🔍 Debug: Current User ID final:', currentUserId);
        console.log('🔍 Debug: Members array:', membersArray);
        
        if (currentUserId) {
          const currentMember = membersArray.find((m: any) => m.user_id === currentUserId);
          console.log('🔍 Debug: Current Member found:', currentMember);
          setCurrentUserMember(currentMember);
        } else {
          console.error('🔍 Debug: Aucun ID utilisateur trouvé !');
          // Fallback: essayer de trouver par email depuis le JWT
          if (token) {
            const decodedToken = decodeJWT(token);
            const userEmail = decodedToken?.email;
            if (userEmail) {
              const currentMember = membersArray.find((m: any) => m.email === userEmail);
              console.log('🔍 Debug: Current Member found by email from JWT:', currentMember);
              setCurrentUserMember(currentMember);
            }
          }
        }
      } else {
        setMembers([]);
      }
    } catch (error: any) {
      console.error('Erreur lors de la récupération des membres:', error);
      setError(error.message || 'Erreur de connexion');
      toast.error(error.message || 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  const handleInviteMember = async () => {
    if (!inviteEmail.trim()) {
      toast.error('Veuillez saisir une adresse email');
      return;
    }

    try {
      setInviting(true);
      
      await workspaceService.inviteMember(workspaceId, {
        email: inviteEmail.trim(),
        role: inviteRole
      });

      toast.success('Invitation envoyée avec succès !');
      setInviteEmail('');
      setInviteRole('member');
      fetchMembers(); // Rafraîchir la liste
    } catch (error: any) {
      console.error('Erreur lors de l\'invitation:', error);
      toast.error(error.message || 'Erreur lors de l\'invitation');
    } finally {
      setInviting(false);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir retirer ce membre ?')) {
      return;
    }

    try {
      await workspaceService.removeMember(workspaceId, userId);
      toast.success('Membre retiré avec succès');
      fetchMembers(); // Rafraîchir la liste
    } catch (error: any) {
      console.error('Erreur lors de la suppression:', error);
      if (error.message.includes('403') || error.message.includes('Insufficient permissions')) {
        toast.error('Vous n\'avez pas les permissions pour retirer ce membre');
      } else {
        toast.error(error.message || 'Erreur lors de la suppression');
      }
    }
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      await workspaceService.changeMemberRole(workspaceId, userId, newRole);
      toast.success('Rôle modifié avec succès');
      fetchMembers(); // Rafraîchir la liste
    } catch (error: any) {
      console.error('Erreur lors de la modification du rôle:', error);
      if (error.message.includes('403') || error.message.includes('Insufficient permissions')) {
        toast.error('Vous n\'avez pas les permissions pour modifier les rôles');
      } else {
        toast.error(error.message || 'Erreur lors de la modification du rôle');
      }
    }
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'owner':
        return <Crown className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />;
      case 'admin':
        return <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400" />;
      case 'member':
        return <User className="w-4 h-4 text-green-600 dark:text-green-400" />;
      case 'viewer':
        return <Eye className="w-4 h-4 text-gray-600 dark:text-gray-400" />;
      default:
        return <User className="w-4 h-4 text-gray-600 dark:text-gray-400" />;
    }
  };

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'owner':
        return 'Propriétaire';
      case 'admin':
        return 'Administrateur';
      case 'member':
        return 'Membre';
      case 'viewer':
        return 'Observateur';
      default:
        return role;
    }
  };

  // Vérifier les permissions de l'utilisateur actuel
  const canManageMembers = currentUserMember?.permissions?.canInvite || 
                          currentUserMember?.role === 'owner' || 
                          currentUserMember?.role === 'admin';
  const canManageSettings = currentUserMember?.permissions?.canManageSettings || 
                           currentUserMember?.role === 'owner' || 
                           currentUserMember?.role === 'admin';
  const canChangeRoles = canManageSettings;
  const canRemoveMembers = canManageSettings;

  console.log('🔍 Debug: Permissions check:', {
    currentUserMember,
    canManageMembers,
    canManageSettings,
    canChangeRoles,
    canRemoveMembers
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex justify-center items-center">
      <div className="relative bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-4xl mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Gestion des Membres</h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Gérez les membres et leurs permissions dans ce workspace
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Liste des Membres */}
          <div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Membres Actuels</h3>
            
            {loading ? (
              <div className="flex items-center justify-center h-32">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <span className="ml-2 text-gray-600 dark:text-gray-400">Chargement...</span>
              </div>
            ) : error ? (
              <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                <p className="text-red-700 dark:text-red-400">{error}</p>
                <button
                  onClick={fetchMembers}
                  className="mt-2 px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition-colors"
                >
                  Réessayer
                </button>
              </div>
            ) : members.length === 0 ? (
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <Users className="w-12 h-12 mx-auto mb-2 text-gray-300 dark:text-gray-600" />
                <p>Aucun membre trouvé</p>
              </div>
            ) : (
              <div className="space-y-3">
                {members.map((member) => (
                  <div
                    key={member.id || member.user_id}
                    className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        {getRoleIcon(member.role)}
                        <span className="text-sm font-medium text-gray-900 dark:text-white">
                          {member.username || 'Utilisateur'}
                        </span>
                      </div>
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {getRoleLabel(member.role)}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {/* Changement de Rôle (sauf pour owner) */}
                      {member.role !== 'owner' && (
                        <select
                          value={member.role}
                          onChange={(e) => handleRoleChange(member.user_id, e.target.value)}
                          disabled={!canChangeRoles}
                          className={`text-xs border rounded px-2 py-1 ${
                            canChangeRoles 
                              ? 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500 dark:bg-gray-700 dark:text-white' 
                              : 'border-gray-200 dark:border-gray-600 bg-gray-100 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                          }`}
                          title={canChangeRoles ? 'Changer le rôle' : 'Permissions insuffisantes'}
                        >
                          <option value="admin">Admin</option>
                          <option value="member">Membre</option>
                          <option value="viewer">Observateur</option>
                        </select>
                      )}
                      
                      {/* Suppression (sauf pour owner) */}
                      {member.role !== 'owner' && (
                        <button
                          onClick={() => handleRemoveMember(member.user_id)}
                          disabled={!canRemoveMembers}
                          className={`p-1 transition-colors ${
                            canRemoveMembers
                              ? 'text-red-400 dark:text-red-500 hover:text-red-600 dark:hover:text-red-400'
                              : 'text-gray-300 dark:text-gray-600 cursor-not-allowed'
                          }`}
                          title={canRemoveMembers ? 'Retirer le membre' : 'Permissions insuffisantes'}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Formulaire d'invitation */}
          {currentUserMember && (currentUserMember.role === 'owner' || currentUserMember.role === 'admin') && (
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-6">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Inviter un nouveau membre</h3>
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <label htmlFor="inviteEmail" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Adresse email
                  </label>
                  <input
                    type="email"
                    id="inviteEmail"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                    placeholder="email@exemple.com"
                  />
                </div>
                <div className="sm:w-32">
                  <label htmlFor="inviteRole" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Rôle
                  </label>
                  <select
                    id="inviteRole"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as any)}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="member">Membre</option>
                    <option value="admin">Admin</option>
                    <option value="viewer">Observateur</option>
                  </select>
                </div>
                <div className="sm:w-auto">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    &nbsp;
                  </label>
                  <button
                    onClick={handleInviteMember}
                    disabled={inviting || !inviteEmail.trim()}
                    className="w-full sm:w-auto px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {inviting ? 'Invitation...' : 'Inviter'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Informations sur les Rôles */}
          <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
            <h4 className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-2">Rôles et Permissions</h4>
            <div className="space-y-2 text-xs text-blue-800 dark:text-blue-200">
              <div className="flex items-center gap-2">
                <Crown className="w-3 h-3 text-yellow-600 dark:text-yellow-400" />
                <span><strong>Propriétaire :</strong> Accès complet, ne peut pas être supprimé</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                <span><strong>Administrateur :</strong> Gestion des membres et paramètres</span>
              </div>
              <div className="flex items-center gap-2">
                <User className="w-3 h-3 text-green-600 dark:text-green-400" />
                <span><strong>Membre :</strong> Accès complet au contenu</span>
              </div>
              <div className="flex items-center gap-2">
                <Eye className="w-3 h-3 text-gray-600 dark:text-gray-400" />
                <span><strong>Observateur :</strong> Lecture seule</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkspaceMembers;
