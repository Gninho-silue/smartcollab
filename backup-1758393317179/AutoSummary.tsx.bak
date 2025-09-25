import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FileText, 
  Sparkles, 
  Users, 
  CheckCircle, 
  TrendingUp, 
  Calendar,
  Clock,
  MessageSquare,
  X,
  RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import aiService from '../../services/aiService';

interface AutoSummaryProps {
  workspaceId: string;
  roomId: string;
  messages: any[];
  onClose: () => void;
}

interface SummaryData {
  summary: string;
  keyPoints: string[];
  actionItems: string[];
  participants: string[];
  sentiment: 'positive' | 'neutral' | 'negative';
  confidence: number;
}

export const AutoSummary: React.FC<AutoSummaryProps> = ({
  workspaceId,
  roomId,
  messages,
  onClose
}) => {
  const [summaryData, setSummaryData] = useState<SummaryData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [summaryType, setSummaryType] = useState<'conversation' | 'daily' | 'weekly' | 'meeting'>('conversation');

  const generateSummary = async () => {
    if (messages.length === 0) {
      toast.error('Aucun message à résumer');
      return;
    }

    setIsLoading(true);

    try {
      const result = await aiService.generateAutoSummary({
        workspaceId,
        roomId,
        messages: messages.slice(-50), // Derniers 50 messages
        summaryType,
        timeRange: 'recent'
      });

      setSummaryData(result);

      toast.success('Résumé généré avec succès !');

    } catch (error) {
      console.error('Error generating summary:', error);
      toast.error('Erreur lors de la génération du résumé');
    } finally {
      setIsLoading(false);
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return 'text-green-600 bg-green-100 dark:bg-green-900 dark:text-green-400';
      case 'negative': return 'text-red-600 bg-red-100 dark:bg-red-900 dark:text-red-400';
      default: return 'text-gray-600 bg-gray-100 dark:bg-gray-700 dark:text-gray-400';
    }
  };

  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return '😊';
      case 'negative': return '😔';
      default: return '😐';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-purple-500 to-blue-600 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Résumé Automatique IA</h2>
              <p className="text-sm opacity-90">{messages.length} messages analysés</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-lg transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[calc(90vh-120px)] overflow-y-auto">
          {/* Controls */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Type de résumé:
              </label>
              <select
                value={summaryType}
                onChange={(e) => setSummaryType(e.target.value as any)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="conversation">Conversation</option>
                <option value="daily">Journalier</option>
                <option value="weekly">Hebdomadaire</option>
                <option value="meeting">Réunion</option>
              </select>
            </div>
            <button
              onClick={generateSummary}
              disabled={isLoading}
              className="px-6 py-2 bg-gradient-to-r from-purple-500 to-blue-600 text-white rounded-lg hover:from-purple-600 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center gap-2"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Génération...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Générer le résumé
                </>
              )}
            </button>
          </div>

          {/* Summary Content */}
          <AnimatePresence>
            {summaryData && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-6"
              >
                {/* Main Summary */}
                <div className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <MessageSquare className="w-5 h-5 text-blue-600" />
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Résumé Principal</h3>
                  </div>
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed">
                    {summaryData.summary}
                  </p>
                  <div className="flex items-center justify-between mt-4">
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${getSentimentColor(summaryData.sentiment)}`}>
                      {getSentimentIcon(summaryData.sentiment)} Sentiment {summaryData.sentiment}
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      Confiance: {Math.round(summaryData.confidence * 100)}%
                    </div>
                  </div>
                </div>

                {/* Key Points */}
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-white dark:bg-gray-700 rounded-xl p-6 border border-gray-200 dark:border-gray-600">
                    <div className="flex items-center gap-2 mb-4">
                      <TrendingUp className="w-5 h-5 text-green-600" />
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Points Clés</h3>
                    </div>
                    <ul className="space-y-2">
                      {summaryData.keyPoints.map((point, index) => (
                        <li key={index} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                          <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Action Items */}
                  <div className="bg-white dark:bg-gray-700 rounded-xl p-6 border border-gray-200 dark:border-gray-600">
                    <div className="flex items-center gap-2 mb-4">
                      <CheckCircle className="w-5 h-5 text-blue-600" />
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Actions à Suivre</h3>
                    </div>
                    <ul className="space-y-2">
                      {summaryData.actionItems.length > 0 ? (
                        summaryData.actionItems.map((action, index) => (
                          <li key={index} className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300">
                            <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-2 flex-shrink-0" />
                            <span>{action}</span>
                          </li>
                        ))
                      ) : (
                        <li className="text-sm text-gray-500 dark:text-gray-400 italic">
                          Aucune action spécifique identifiée
                        </li>
                      )}
                    </ul>
                  </div>
                </div>

                {/* Participants */}
                <div className="bg-white dark:bg-gray-700 rounded-xl p-6 border border-gray-200 dark:border-gray-600">
                  <div className="flex items-center gap-2 mb-4">
                    <Users className="w-5 h-5 text-purple-600" />
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Participants</h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {summaryData.participants.map((participant, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-purple-100 dark:bg-purple-900 text-purple-700 dark:text-purple-300 rounded-full text-sm"
                      >
                        {participant}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Empty State */}
          {!summaryData && !isLoading && (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-100 to-blue-100 dark:from-purple-900 dark:to-blue-900 rounded-full flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-8 h-8 text-purple-600 dark:text-purple-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                Générer un résumé automatique
              </h3>
              <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto">
                L'IA analysera vos conversations et créera un résumé structuré avec les points clés et actions à suivre.
              </p>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
