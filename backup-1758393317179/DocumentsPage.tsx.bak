import React, { useState } from 'react';
import { Document } from '../../types';
import { DocumentList } from './DocumentList';
import { DocumentEditor } from './DocumentEditor';
import { CreateDocument } from './CreateDocument';

interface DocumentsPageProps {
  workspaceId: string; // ✅ Nécessaire pour DocumentList et CreateDocument
}

export const DocumentsPage: React.FC<DocumentsPageProps> = ({ workspaceId }) => {
  console.log('🔍 DocumentsPage render:', { workspaceId });
  
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleDocumentSelect = (document: Document) => {
    setSelectedDocument(document);
  };

  const handleBackToList = () => {
    setSelectedDocument(null);
  };

  const handleCreateDocument = () => {
    setShowCreateForm(true);
  };

  const handleDocumentCreated = () => {
    setShowCreateForm(false);
    setRefreshTrigger(prev => prev + 1); // Forcer le rechargement de la liste
  };

  const handleDocumentUpdated = () => {
    setRefreshTrigger(prev => prev + 1); // Forcer le rechargement de la liste
  };

  const handleCancelCreate = () => {
    setShowCreateForm(false);
  };

  // Si un document est sélectionné, afficher l'éditeur
  if (selectedDocument) {
    return (
      <DocumentEditor
        document={selectedDocument}
        onBack={handleBackToList}
        onDocumentUpdated={handleDocumentUpdated}
        workspaceId={workspaceId} // ✅ Ajouter le workspaceId !
      />
    );
  }

  return (
    <div className="h-full">
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Documents</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">
              Gérez et collaborez sur vos documents
            </p>
          </div>
          
          <button
            onClick={handleCreateDocument}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            + Nouveau Document
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        <DocumentList
          key={refreshTrigger} // Force re-render when refresh is needed
          workspaceId={workspaceId}
          onDocumentSelect={handleDocumentSelect}
          onCreateDocument={handleCreateDocument}
        />
      </div>

      {/* Modal de création */}
      {showCreateForm && (
        <CreateDocument
          workspaceId={workspaceId}
          onDocumentCreated={handleDocumentCreated}
          onCancel={handleCancelCreate}
        />
      )}
    </div>
  );
};
