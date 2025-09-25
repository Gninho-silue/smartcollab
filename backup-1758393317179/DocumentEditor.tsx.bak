import React, { useState, useEffect, useRef } from 'react';
import { Document, UpdateDocumentData } from '../../types';
import documentService from '../../services/documentService';
import { toast } from 'react-hot-toast';
import { useDocumentCollaboration } from '../../hooks/useDocumentCollaboration';
import { CollaborationIndicators } from './CollaborationIndicators';
import { 
  ArrowLeft, 
  Save, 
  Eye,
  Edit,
  FileText,
  Calendar,
  User,
  Trash2,
  AlertTriangle
} from 'lucide-react';

interface DocumentEditorProps {
  document: Document;
  onBack: () => void;
  onDocumentUpdated: () => void;
  workspaceId: string; // ✅ Nécessaire pour la collaboration !
}

export const DocumentEditor: React.FC<DocumentEditorProps> = ({
  document,
  onBack,
  onDocumentUpdated,
  workspaceId
}) => {
  console.log('🔍 DocumentEditor render:', { 
    documentId: document.id, 
    workspaceId, 
    documentWorkspaceId: document.workspace_id 
  });
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(document.title);
  const [content, setContent] = useState(document.content);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  
  // États pour le modal de suppression
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  
  // Hook de collaboration en temps réel
  const { collaborators, handleTyping, sendCursorPosition } = useDocumentCollaboration({
    documentId: document.id,
    workspaceId
  });
  
  // Log des collaborateurs reçus
  console.log('🔍 DocumentEditor - collaborators received:', {
    collaborators,
    length: collaborators?.length,
    type: typeof collaborators,
    isArray: Array.isArray(collaborators),
    // Log détaillé du contenu
    firstCollaborator: collaborators?.[0],
    allCollaborators: collaborators
  });
  
  const titleInputRef = useRef<HTMLInputElement>(null);
  const contentTextareaRef = useRef<HTMLTextAreaElement>(null);

  // Détecter les changements non sauvegardés
  useEffect(() => {
    const hasChanges = title !== document.title || content !== document.content;
    setHasUnsavedChanges(hasChanges);
  }, [title, content, document.title, document.content]);

  // Avertir avant de quitter avec des changements non sauvegardés
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const handleSave = async () => {
    if (!hasUnsavedChanges) return;

    try {
      setLoading(true);
      setError(null);

      console.log('🔍 Debug: document:', document);
      
      const updateData: UpdateDocumentData = {
        title: title !== document.title ? title : undefined,
        content: content !== document.content ? content : undefined
        
      };

      
      await documentService.updateDocument(document.id, updateData);
      setLastSaved(new Date());
      setHasUnsavedChanges(false);
      onDocumentUpdated();
      toast.success('Document mis à jour avec succès !');
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la sauvegarde');
    } finally {
      setLoading(false);
    }
  };

  // Auto-sauvegarde après 3 secondes d'inactivité
  useEffect(() => {
    if (!hasUnsavedChanges) return;

    const timeoutId = setTimeout(() => {
      if (hasUnsavedChanges) {
        handleSave();
      }
    }, 3000);

    return () => clearTimeout(timeoutId);
  }, [hasUnsavedChanges, handleSave]);

  const handleEdit = () => {
    setIsEditing(true);
    setTimeout(() => {
      if (titleInputRef.current) {
        titleInputRef.current.focus();
      }
    }, 100);
  };

  const handleDelete = () => {
    setDeleteModalOpen(true);
  };

  const confirmDelete = async () => {
    try {
      setDeleting(true);
      await documentService.deleteDocument(document.id);
      toast.success('Document supprimé avec succès');
      onDocumentUpdated();
    } catch (error: any) {
      toast.error(error.message || 'Erreur lors de la suppression');
    } finally {
      setDeleting(false);
      setDeleteModalOpen(false);
    }
  };

  const cancelDelete = () => {
    setDeleteModalOpen(false);
  };

  const handleCancelEdit = () => {
    setTitle(document.title);
    setContent(document.content);
    setIsEditing(false);
    setHasUnsavedChanges(false);
  };

  const handleBack = () => {
    if (hasUnsavedChanges) {
      if (confirm('Vous avez des changements non sauvegardés. Voulez-vous vraiment quitter ?')) {
        onBack();
      }
    } else {
      onBack();
    }
  };

  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    return d.toLocaleString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="h-full flex flex-col bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={onBack}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            
            <div className="flex items-center gap-3">
              <FileText className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              <div>
                <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {isEditing ? (
                    <input
                      ref={titleInputRef}
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="bg-transparent border-b border-blue-500 focus:outline-none focus:border-blue-600 dark:text-white"
                    />
                  ) : (
                    document.title
                  )}
                </h1>
                <div className="flex items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span>Modifié {lastSaved ? formatDate(lastSaved) : 'jamais'}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <User className="h-4 w-4" />
                    <span>v{document.version}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Indicateurs de collaboration */}
            <CollaborationIndicators collaborators={collaborators} />
            
            {/* Boutons d'action */}
            {isEditing ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleSave}
                  disabled={loading || !hasUnsavedChanges}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Save className="h-4 w-4" />
                  {loading ? 'Sauvegarde...' : 'Sauvegarder'}
                </button>
                <button
                  onClick={handleCancelEdit}
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  Annuler
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleEdit}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                >
                  <Edit className="h-4 w-4" />
                  Modifier
                </button>
                <button
                  onClick={() => setDeleteModalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-red-100 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/30 transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                  Supprimer
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-6 overflow-auto">
        {isEditing ? (
          <textarea
            ref={contentTextareaRef}
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              // ✅ Déclencher l'indicateur de frappe pour la collaboration
              handleTyping();
            }}
            className="w-full h-full resize-none border-none outline-none text-gray-900 text-base leading-relaxed dark:bg-gray-800 dark:text-white"
            placeholder="Commencez à écrire votre document..."
            style={{ minHeight: '400px' }}
          />
        ) : (
          <div className="prose prose-lg max-w-none">
            {content ? (
              <div className="whitespace-pre-wrap text-gray-900 text-base leading-relaxed dark:text-white">
                {content}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <FileText className="mx-auto h-12 w-12 mb-4" />
                <p>Ce document est vide. Cliquez sur "Modifier" pour commencer à écrire.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Status Bar */}
      <div className="border-t border-gray-200 p-3 bg-gray-50">
        <div className="flex items-center justify-between text-sm text-gray-500">
          <div className="flex items-center gap-4">
            <span>Document ID: {document.id}</span>
            <span>Workspace: {document.workspace_id}</span>
          </div>
          
          <div className="flex items-center gap-2">
            {hasUnsavedChanges && (
              <span className="text-orange-600 flex items-center gap-1">
                <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
                Modifications non sauvegardées
              </span>
            )}
            {lastSaved && !hasUnsavedChanges && (
              <span className="text-green-600">✓ Sauvegardé</span>
            )}
          </div>
        </div>
      </div>

      {/* Modal de confirmation de suppression */}
      {deleteModalOpen && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex justify-center items-center">
          <div className="relative bg-white rounded-lg shadow-xl p-6 w-full max-w-md mx-4">
            {/* Modal Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="flex-shrink-0">
                <AlertTriangle className="w-8 h-8 text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Supprimer le Document</h3>
                <p className="text-sm text-gray-600">Cette action est irréversible</p>
              </div>
            </div>

            {/* Modal Content */}
            <div className="space-y-4">
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <h4 className="font-medium text-red-900 mb-2">⚠️ Attention !</h4>
                <ul className="text-sm text-red-800 space-y-1">
                  <li>• Le document sera supprimé définitivement</li>
                  <li>• Toutes les modifications seront perdues</li>
                  <li>• Cette action ne peut pas être annulée</li>
                </ul>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2">Document à supprimer :</h4>
                <p className="text-sm text-gray-700 font-medium">{document.title}</p>
                <p className="text-xs text-gray-500 mt-1">
                  Créé le {new Date(document.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-gray-200">
              <button
                onClick={cancelDelete}
                disabled={deleting}
                className="px-4 py-2 text-gray-700 bg-gray-100 border border-gray-300 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                onClick={confirmDelete}
                disabled={deleting}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                {deleting ? 'Suppression...' : 'Supprimer définitivement'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
