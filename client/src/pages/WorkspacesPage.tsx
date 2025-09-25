import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import WorkspaceList from '../components/workspaces/WorkspaceList';
import WorkspaceForm from '../components/workspaces/WorkspaceForm';
import WorkspaceMembers from '../components/workspaces/WorkspaceMembers';

const WorkspacesPage: React.FC = () => {
  const location = useLocation();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingWorkspace, setEditingWorkspace] = useState<any>(undefined);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [isMembersModalOpen, setIsMembersModalOpen] = useState(false);
  const [selectedWorkspace, setSelectedWorkspace] = useState<any>(undefined);

  // Gérer l'état de navigation depuis la page de détails
  useEffect(() => {
    if (location.state) {
      if (location.state.editWorkspace) {
        setEditingWorkspace(location.state.editWorkspace);
        setFormMode('edit');
        setIsFormOpen(true);
        // Nettoyer l'état de navigation
        window.history.replaceState({}, document.title);
      } else if (location.state.deleteWorkspace) {
        // Pour la suppression, on peut rediriger vers la liste et ouvrir le modal de suppression
        // ou implémenter une logique spécifique
        toast('Utilisez le bouton de suppression dans la liste des workspaces');
        window.history.replaceState({}, document.title);
      }
    }
  }, [location.state]);

  const handleCreateNew = () => {
    setEditingWorkspace(undefined);
    setFormMode('create');
    setIsFormOpen(true);
  };

  const handleEditWorkspace = (workspace: any) => {
    setEditingWorkspace(workspace);
    setFormMode('edit');
    setIsFormOpen(true);
  };

  const handleManageMembers = (workspace: any) => {
    setSelectedWorkspace(workspace);
    setIsMembersModalOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingWorkspace(undefined);
  };

  const handleCloseMembersModal = () => {
    setIsMembersModalOpen(false);
    setSelectedWorkspace(undefined);
  };

  const handleFormSuccess = () => {
    // Supprimer le toast dupliqué - WorkspaceForm gère déjà ses propres toasts
    // toast.success('Opération réussie !');
  };

  const handleWorkspaceSelect = (workspace: any) => {
    // Supprimer le toast - on va ajouter une page de détails plus tard
    console.log('Workspace sélectionné:', workspace);
    // TODO: Rediriger vers la page de détails du workspace
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <WorkspaceList
          onWorkspaceSelect={handleWorkspaceSelect}
          onCreateNew={handleCreateNew}
          onEditWorkspace={handleEditWorkspace}
          onManageMembers={handleManageMembers}
        />
      </div>

      {/* Workspace Form Modal */}
      {isFormOpen && (
        <WorkspaceForm
          workspace={editingWorkspace}
          mode={formMode}
          isOpen={isFormOpen}
          onClose={handleCloseForm}
          onSuccess={handleFormSuccess}
        />
      )}

      {/* Workspace Members Modal */}
      {selectedWorkspace && (
        <WorkspaceMembers
          workspaceId={selectedWorkspace.id}
          isOpen={isMembersModalOpen}
          onClose={handleCloseMembersModal}
        />
      )}
    </div>
  );
};

export default WorkspacesPage;
