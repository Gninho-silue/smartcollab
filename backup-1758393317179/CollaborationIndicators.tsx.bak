import React from 'react';
import { User, Edit3 } from 'lucide-react';
import { Collaborator } from '../../hooks/useDocumentCollaboration';

interface CollaborationIndicatorsProps {
  collaborators: Collaborator[];
}

export const CollaborationIndicators: React.FC<CollaborationIndicatorsProps> = ({ collaborators }) => {
  console.log('🔍 CollaborationIndicators render:', { 
    collaborators, 
    length: collaborators.length,
    // Log détaillé du contenu
    firstCollaborator: collaborators[0],
    allCollaborators: collaborators,
    isArray: Array.isArray(collaborators)
  });
  
  // Log détaillé du premier collaborateur
  if (collaborators.length > 0) {
    console.log('🔍 First collaborator details:', {
      userId: collaborators[0].userId,
      username: collaborators[0].username,
      isTyping: collaborators[0].isTyping,
      lastActivity: collaborators[0].lastActivity
    });
  }
  
  if (collaborators.length === 0) {
    console.log('🔍 No collaborators, returning null');
    return null;
  }

  return (
    <div className="flex items-center gap-2 p-2 bg-blue-50 border border-blue-200 rounded-lg">
      <div className="flex items-center gap-1 text-blue-700">
        <User className="h-4 w-4" />
        <span className="text-sm font-medium">
          {collaborators.length} collaborateur{collaborators.length > 1 ? 's' : ''}
        </span>
      </div>
      
      <div className="flex items-center gap-2">
        {collaborators.map((collaborator) => {
          console.log('🔍 Rendering collaborator:', {
            userId: collaborator.userId,
            username: collaborator.username,
            isTyping: collaborator.isTyping,
            willShowTyping: collaborator.isTyping
          });
          
          return (
            <div
              key={collaborator.userId}
              className="flex items-center gap-1 px-2 py-1 bg-blue-100 rounded-full"
            >
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
              <span className="text-xs text-blue-700 font-medium">
                {collaborator.username}
              </span>
              {collaborator.isTyping && (
                <Edit3 className="h-3 w-3 text-blue-600 animate-pulse" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
