import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, Calendar, Settings, FileText, CheckSquare, MessageSquare, BarChart3, Edit, Trash2, AlertTriangle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import workspaceService from '../services/workspaceService';
import WorkspaceMembers from '../components/workspaces/WorkspaceMembers';
import { DocumentsPage } from '../components/documents';
import { ChatPage } from './ChatPage';
import { TaskBoard } from '../components/tasks';

const WorkspaceDetailsPage: React.FC = () => {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const navigate = useNavigate();
  
  // ✅ Vérification de sécurité
  if (!workspaceId) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Workspace non trouvé</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-6">L'identifiant du workspace est manquant</p>
          <button
            onClick={() => navigate('/workspaces')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Retour aux Workspaces
          </button>
        </div>
      </div>
    );
  }
  
  const [workspace, setWorkspace] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'members' | 'documents' | 'tasks' | 'chat' | 'analytics'>('overview');
  const [isMembersModalOpen, setIsMembersModalOpen] = useState(false);
  
  // États pour le modal de suppression
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [confirmationText, setConfirmationText] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (workspaceId) {
      fetchWorkspaceDetails();
    }
  }, [workspaceId]);

  const fetchWorkspaceDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Pour l'instant, on utilise les données du workspace depuis la liste
      // Plus tard, on pourra créer un endpoint spécifique pour les détails
      const data = await workspaceService.getUserWorkspaces();
      if (data.success && data.data?.workspaces) {
        const foundWorkspace = data.data.workspaces.find((w: any) => w.id === workspaceId);
        if (foundWorkspace) {
          setWorkspace(foundWorkspace);
        } else {
          setError('Workspace non trouvé');
        }
      } else {
        setError('Erreur lors du chargement');
      }
    } catch (error: any) {
      setError(error.message || 'Erreur de connexion');
      toast.error(error.message || 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  const handleEditWorkspace = () => {
    // Rediriger vers la page des workspaces avec le mode édition
    navigate('/workspaces', { state: { editWorkspace: workspace } });
  };

  const handleDeleteWorkspace = () => {
    // Ouvrir le modal de suppression au lieu de rediriger
    setDeleteModalOpen(true);
    setConfirmationText('');
  };

  const confirmDelete = async () => {
    if (!workspace) return;
    
    if (confirmationText !== workspace.name) {
      toast.error(`Veuillez taper exactement "${workspace.name}" pour confirmer la suppression`);
      return;
    }

    try {
      setDeleting(true);
      await workspaceService.deleteWorkspace(workspace.id);
      toast.success('Workspace supprimé avec succès');
      setDeleteModalOpen(false);
      setConfirmationText('');
      // Rediriger vers la liste des workspaces
      navigate('/workspaces');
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
    setConfirmationText('');
  };

  const handleManageMembers = () => {
    setIsMembersModalOpen(true);
  };

  const handleCloseMembersModal = () => {
    setIsMembersModalOpen(false);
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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <span className="ml-3 text-lg text-gray-600 dark:text-gray-400">Chargement du workspace...</span>
      </div>
    );
  }

  if (error || !workspace) {
    return (
      <div className="text-center py-12">
        <div className="text-red-600 dark:text-red-400 mb-4">
          <Settings className="w-16 h-16 mx-auto mb-4 text-red-400 dark:text-red-500" />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Erreur de chargement</h3>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error || 'Workspace non trouvé'}</p>
        </div>
        <button
          onClick={() => navigate('/workspaces')}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
        >
          Retour aux Workspaces
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-6">
            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/workspaces')}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{workspace.name}</h1>
                <p className="text-gray-600 dark:text-gray-400">{workspace.description || 'Aucune description'}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {getRoleBadge(workspace.current_user_role || workspace.role || 'member')}
              
              {/* Actions rapides */}
              <button
                onClick={handleEditWorkspace}
                className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                <Edit className="w-4 h-4" />
                Modifier
              </button>
              
              <button
                onClick={handleDeleteWorkspace}
                className="inline-flex items-center gap-2 px-4 py-2 bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-md hover:bg-red-200 dark:hover:bg-red-900/30 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Supprimer
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation des onglets */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-8">
            {[
              { id: 'overview', name: 'Vue d\'ensemble', icon: Settings },
              { id: 'members', name: 'Membres', icon: Users },
              { id: 'documents', name: 'Documents', icon: FileText },
              { id: 'tasks', name: 'Tâches', icon: CheckSquare },
              { id: 'chat', name: 'Chat', icon: MessageSquare },
              { id: 'analytics', name: 'Analytics', icon: BarChart3 }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.name}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Contenu principal */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Vue d'ensemble */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Statistiques */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <Users className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Membres</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">{workspace.members_count || 0}</p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <FileText className="w-8 h-8 text-green-600 dark:text-green-400" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Documents</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">0</p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <CheckSquare className="w-8 h-8 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Tâches</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">0</p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <MessageSquare className="w-8 h-8 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Messages</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">0</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Informations du workspace */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
              <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">Informations du Workspace</h3>
              </div>
              <div className="px-6 py-4">
                <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
                  <div>
                    <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Nom</dt>
                    <dd className="mt-1 text-sm text-gray-900 dark:text-white">{workspace.name}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Description</dt>
                    <dd className="mt-1 text-sm text-gray-900 dark:text-white">{workspace.description || 'Aucune description'}</dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Date de création</dt>
                    <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                      {new Date(workspace.created_at).toLocaleDateString('fr-FR', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm font-medium text-gray-500 dark:text-gray-400">Dernière modification</dt>
                    <dd className="mt-1 text-sm text-gray-900 dark:text-white">
                      {workspace.updated_at 
                        ? new Date(workspace.updated_at).toLocaleDateString('fr-FR', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })
                        : 'Jamais modifié'
                      }
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Activité récente */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
              <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">Activité Récente</h3>
              </div>
              <div className="px-6 py-4">
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                  <Calendar className="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
                  <p>Aucune activité récente</p>
                  <p className="text-sm">L'activité de votre workspace apparaîtra ici</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Membres */}
        {activeTab === 'members' && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium text-gray-900 dark:text-white">Gestion des Membres</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Gérez les membres et leurs permissions</p>
                </div>
                <button
                  onClick={handleManageMembers}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  <Users className="w-4 h-4" />
                  Gérer les Membres
                </button>
              </div>
            </div>
            <div className="px-6 py-4">
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <Users className="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
                <p>Gestion des membres</p>
                <p className="text-sm">Cliquez sur "Gérer les Membres" pour ouvrir la gestion complète</p>
              </div>
            </div>
          </div>
        )}

        {/* Documents */}
        {activeTab === 'documents' && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">Documents</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Gérez vos documents collaboratifs</p>
            </div>
            <div className="px-6 py-4">
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <FileText className="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
                <p>Aucun document</p>
                <p className="text-sm">Créez votre premier document pour commencer</p>
              </div>
            </div>
          </div>
        )}

        {/* Tâches */}
        {activeTab === 'tasks' && workspaceId && (
          <div className="h-full">
            <TaskBoard 
              workspaceId={workspaceId}
              userId={workspace.current_user_id || workspace.owner_id}
            />
          </div>
        )}

        {/* Documents */}
        {activeTab === 'documents' && workspaceId && (
          <div className="h-full">
            <DocumentsPage workspaceId={workspaceId} />
          </div>
        )}

        {/* Chat */}
        {activeTab === 'chat' && workspaceId && (
          <div className="h-full">
            <ChatPage workspaceId={workspaceId} />
          </div>
        )}

        {/* Analytics */}
        {activeTab === 'analytics' && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white">Analytics</h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">Suivez les performances de votre équipe</p>
            </div>
            <div className="px-6 py-4">
              <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                <BarChart3 className="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
                <p>Aucune donnée</p>
                <p className="text-sm">Les analytics apparaîtront ici une fois que vous aurez de l'activité</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal de gestion des membres */}
      {isMembersModalOpen && (
        <WorkspaceMembers
          workspaceId={workspace.id}
          isOpen={isMembersModalOpen}
          onClose={handleCloseMembersModal}
        />
      )}

      {/* Modal de confirmation de suppression */}
      {deleteModalOpen && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex justify-center items-center">
          <div className="relative bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md mx-4">
            {/* Modal Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="flex-shrink-0">
                <AlertTriangle className="w-8 h-8 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Supprimer le Workspace</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">Cette action est irréversible</p>
              </div>
            </div>

            {/* Modal Content */}
            <div className="space-y-4">
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                <h4 className="font-medium text-red-900 dark:text-red-100 mb-2">⚠️ Attention !</h4>
                <ul className="text-sm text-red-800 dark:text-red-200 space-y-1">
                  <li>• Tous les documents seront supprimés définitivement</li>
                  <li>• Toutes les tâches seront perdues</li>
                  <li>• L'historique des conversations sera effacé</li>
                  <li>• Tous les membres seront retirés</li>
                  <li>• Cette action ne peut pas être annulée</li>
                </ul>
              </div>

              <div>
                <label htmlFor="confirmationText" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Pour confirmer, tapez le nom du workspace : <strong>{workspace.name}</strong>
                </label>
                <input
                  type="text"
                  id="confirmationText"
                  value={confirmationText}
                  onChange={(e) => setConfirmationText(e.target.value)}
                  placeholder={`Tapez "${workspace.name}"`}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={cancelDelete}
                disabled={deleting}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleting || confirmationText !== workspace.name}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {deleting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white inline mr-2"></div>
                    Suppression...
                  </>
                ) : (
                  'Supprimer Définitivement'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkspaceDetailsPage;
