import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Users, Calendar, Settings, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import workspaceService from '../../services/workspaceService';

interface WorkspaceListProps {
  onWorkspaceSelect: (workspace: any) => void;
  onCreateNew: () => void;
  onEditWorkspace: (workspace: any) => void;
  onManageMembers: (workspace: any) => void;
}

const WorkspaceList: React.FC<WorkspaceListProps> = ({
  onWorkspaceSelect,
  onCreateNew,
  onEditWorkspace,
  onManageMembers
}) => {
  const navigate = useNavigate();
  const [workspaces, setWorkspaces] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  
  // États pour le modal de confirmation de suppression
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [workspaceToDelete, setWorkspaceToDelete] = useState<any>(null);
  const [confirmationText, setConfirmationText] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchWorkspaces();
    // Récupérer les informations de l'utilisateur actuel
    const userData = localStorage.getItem('smartcollab_user');
    if (userData) {
      try {
        setCurrentUser(JSON.parse(userData));
      } catch (e) {
        console.error('Erreur parsing user data:', e);
      }
    }
  }, []);

  const fetchWorkspaces = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await workspaceService.getUserWorkspaces();
      console.log('🔍 Debug: Données reçues:', data);
      
      if (data.success && data.data?.workspaces) {
        const workspacesArray = Array.isArray(data.data.workspaces) ? data.data.workspaces : [];
        console.log('🔍 Debug: Workspaces array:', workspacesArray);
        console.log('🔍 Debug: Premier workspace:', workspacesArray[0]);
        setWorkspaces(workspacesArray);
      } else {
        setWorkspaces([]);
      }
    } catch (error: any) {
      setError(error.message || 'Erreur de connexion');
      toast.error(error.message || 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteWorkspace = async (workspace: any) => {
    // Vérifier les permissions
    if (!canDeleteWorkspace(workspace)) {
      toast.error('Vous n\'avez pas les permissions pour supprimer ce workspace');
      return;
    }

    // Ouvrir le modal de confirmation
    setWorkspaceToDelete(workspace);
    setDeleteModalOpen(true);
    setConfirmationText('');
  };

  const confirmDelete = async () => {
    if (!workspaceToDelete) return;

    // Vérifier que l'utilisateur a bien tapé le nom du workspace
    if (confirmationText !== workspaceToDelete.name) {
      toast.error(`Veuillez taper exactement "${workspaceToDelete.name}" pour confirmer la suppression`);
      return;
    }

    try {
      setDeleting(true);
      await workspaceService.deleteWorkspace(workspaceToDelete.id);
      toast.success('Workspace supprimé avec succès');
      setDeleteModalOpen(false);
      setWorkspaceToDelete(null);
      setConfirmationText('');
      fetchWorkspaces();
    } catch (error: any) {
      console.error('Erreur lors de la suppression:', error);
      if (error.message.includes('403') || error.message.includes('Insufficient permissions')) {
        toast.error('Vous n\'avez pas les permissions pour supprimer ce workspace');
      } else {
        toast.error(error.message || 'Erreur lors de la suppression');
      }
    } finally {
      setDeleting(false);
    }
  };

  const cancelDelete = () => {
    setDeleteModalOpen(false);
    setWorkspaceToDelete(null);
    setConfirmationText('');
  };

  const handleEditWorkspace = (workspace: any) => {
    // Vérifier les permissions
    if (!canEditWorkspace(workspace)) {
      toast.error('Vous n\'avez pas les permissions pour modifier ce workspace');
      return;
    }
    
    onEditWorkspace(workspace);
  };

  const handleManageMembers = (workspace: any) => {
    // Vérifier les permissions
    if (!canManageMembers(workspace)) {
      toast.error('Vous n\'avez pas les permissions pour gérer les membres de ce workspace');
      return;
    }
    
    onManageMembers(workspace);
  };

  const handleWorkspaceSelect = (workspace: any) => {
    // Naviguer vers la page de détails du workspace
    navigate(`/workspaces/${workspace.id}`);
  };

  // Fonctions de vérification des permissions
  const canEditWorkspace = (workspace: any) => {
    console.log('🔍 Debug: canEditWorkspace - workspace:', workspace);
    console.log('🔍 Debug: current_user_role:', workspace.current_user_role);
    console.log('🔍 Debug: role:', workspace.role);
    
    // Essayer différentes propriétés possibles
    const userRole = workspace.current_user_role || workspace.role || 'member';
    console.log('🔍 Debug: userRole final:', userRole);
    
    // Vérifier si l'utilisateur est owner ou admin
    const canEdit = userRole === 'owner' || userRole === 'admin';
    console.log('🔍 Debug: canEdit result:', canEdit);
    return canEdit;
  };

  const canDeleteWorkspace = (workspace: any) => {
    console.log('🔍 Debug: canDeleteWorkspace - workspace:', workspace);
    const userRole = workspace.current_user_role || workspace.role || 'member';
    console.log('🔍 Debug: userRole final:', userRole);
    
    // Seul le propriétaire peut supprimer un workspace
    const canDelete = userRole === 'owner';
    console.log('🔍 Debug: canDelete result:', canDelete);
    return canDelete;
  };

  const canManageMembers = (workspace: any) => {
    console.log('🔍 Debug: canManageMembers - workspace:', workspace);
    const userRole = workspace.current_user_role || workspace.role || 'member';
    console.log('🔍 Debug: userRole final:', userRole);
    
    // Vérifier si l'utilisateur peut gérer les membres
    const canManage = userRole === 'owner' || userRole === 'admin';
    console.log('🔍 Debug: canManage result:', canManage);
    return canManage;
  };

  const getRoleBadge = (role: string) => {
    const roleConfig = {
      owner: { label: 'Propriétaire', color: 'bg-yellow-100 dark:bg-yellow-900/20 text-yellow-800 dark:text-yellow-200 border-yellow-200 dark:border-yellow-800' },
      admin: { label: 'Admin', color: 'bg-blue-100 dark:bg-blue-900/20 text-blue-800 dark:text-blue-200 border-blue-200 dark:border-blue-800' },
      member: { label: 'Membre', color: 'bg-green-100 dark:bg-green-900/20 text-green-800 dark:text-green-200 border-green-200 dark:border-green-800' },
      viewer: { label: 'Observateur', color: 'bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 border-gray-200 dark:border-gray-600' }
    };

    const config = roleConfig[role as keyof typeof roleConfig] || roleConfig.member;

    return (
      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.color}`}>
        {config.label}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* En-tête avec bouton de création */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Mes Workspaces</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Gérez vos espaces de travail et collaborez avec votre équipe
          </p>
        </div>
        <button
          onClick={onCreateNew}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
        >
          <Plus className="w-5 h-5 mr-2" />
          Nouveau Workspace
        </button>
      </div>

      {/* Liste des workspaces */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Chargement des workspaces...</p>
        </div>
      ) : error ? (
        <div className="text-center py-12">
          <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 dark:text-red-400">{error}</p>
          <button
            onClick={fetchWorkspaces}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
          >
            Réessayer
          </button>
        </div>
      ) : workspaces.length === 0 ? (
        <div className="text-center py-12">
          <div className="w-24 h-24 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-12 h-12 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Aucun workspace</h3>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Commencez par créer votre premier workspace pour organiser votre travail
          </p>
          <button
            onClick={onCreateNew}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
          >
            <Plus className="w-5 h-5 mr-2" />
            Créer un Workspace
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {workspaces.map((workspace) => (
            <div
              key={workspace.id}
              className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => onWorkspaceSelect(workspace)}
            >
              {/* En-tête du workspace */}
              <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
                      {workspace.name}
                    </h3>
                    {workspace.description && (
                      <p className="mt-1 text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                        {workspace.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    {canEditWorkspace(workspace) && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditWorkspace(workspace);
                        }}
                        className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                        title="Modifier"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                    )}
                    {canDeleteWorkspace(workspace) && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteWorkspace(workspace);
                        }}
                        className="p-1 text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Informations du workspace */}
              <div className="p-6">
                <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-1">
                      <Users className="w-4 h-4" />
                      <span>{workspace.member_count || 0} membre(s)</span>
                    </div>
                    <div className="flex items-center space-x-1">
                      <Calendar className="w-4 h-4" />
                      <span>{new Date(workspace.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Settings className="w-4 h-4" />
                    <span className="capitalize">{workspace.type || 'general'}</span>
                  </div>
                </div>

                {/* Boutons d'action */}
                <div className="mt-4 flex items-center space-x-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onManageMembers(workspace);
                    }}
                    className="flex-1 px-3 py-2 text-sm font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20 rounded-md hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                  >
                    <Users className="w-4 h-4 mr-2" />
                    Membres
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/workspaces/${workspace.id}`);
                    }}
                    className="flex-1 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                  >
                    Ouvrir
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de Confirmation de Suppression */}
      {deleteModalOpen && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex justify-center items-center">
          <div className="relative bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md mx-4">
            {/* Modal Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="flex-shrink-0">
                <Trash2 className="w-8 h-8 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Supprimer le Workspace</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Êtes-vous sûr de vouloir supprimer "{workspaceToDelete?.name}" ?
                </p>
              </div>
            </div>

            {/* Modal Content */}
            <div className="space-y-4">
              {/* Informations du workspace */}
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                <h4 className="font-medium text-red-900 dark:text-red-100 mb-2">⚠️ Attention</h4>
                <ul className="text-sm text-red-800 dark:text-red-200 space-y-1">
                  <li>• Cette action est irréversible</li>
                  <li>• Tous les messages et fichiers seront supprimés</li>
                  <li>• Les membres perdront l'accès</li>
                </ul>
              </div>

              {/* Confirmation par texte */}
              <div>
                <label htmlFor="confirmation" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Tapez le nom du workspace pour confirmer
                </label>
                <input
                  type="text"
                  id="confirmation"
                  value={confirmationText}
                  onChange={(e) => setConfirmationText(e.target.value)}
                  placeholder={workspaceToDelete?.name}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => {
                  setDeleteModalOpen(false);
                  setWorkspaceToDelete(null);
                  setConfirmationText('');
                }}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleting || confirmationText !== workspaceToDelete?.name}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {deleting ? 'Suppression...' : 'Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkspaceList;
