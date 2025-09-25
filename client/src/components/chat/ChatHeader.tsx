import React from 'react';
import { MessageSquare, Users, Bot, FileText, Lightbulb } from 'lucide-react';
import { ChatMembers } from './ChatMembers';

interface ChatHeaderProps {
  roomName: string;
  userCount: number;
  roomId: string;
  workspaceId: string;
  onAIAssistant?: () => void;
  onAutoSummary?: () => void;
  onSmartSuggestions?: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
  roomName,
  userCount,
  roomId,
  workspaceId,
  onAIAssistant,
  onAutoSummary,
  onSmartSuggestions
}) => {
  return (
    <div className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
      {/* Informations de la salle */}
      <div className="flex items-center gap-3">
        <MessageSquare className="w-6 h-6 text-blue-500" />
        <div>
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {roomName}
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {userCount} membre(s)
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2">
        {/* 🤖 AI Features Buttons */}
        <div className="flex items-center gap-1 mr-4">
          <button
            onClick={onAIAssistant}
            className="p-2 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-all duration-200 group"
            title="Assistant IA"
          >
            <Bot className="w-5 h-5" />
          </button>
          
          <button
            onClick={onAutoSummary}
            className="p-2 text-gray-600 dark:text-gray-400 hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-all duration-200 group"
            title="Résumé automatique"
          >
            <FileText className="w-5 h-5" />
          </button>
          
          <button
            onClick={onSmartSuggestions}
            className="p-2 text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-lg transition-all duration-200 group"
            title="Suggestions intelligentes"
          >
            <Lightbulb className="w-5 h-5" />
          </button>
        </div>

        {/* Liste des membres */}
        <ChatMembers
          roomId={roomId}
          workspaceId={workspaceId}
          onMemberClick={(member) => {
            console.log('Membre cliqué:', member);
            // TODO: Ouvrir le profil du membre ou actions
          }}
        />
      </div>
    </div>
  );
};
