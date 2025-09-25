import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Lightbulb, 
  TrendingUp, 
  Users, 
  CheckCircle, 
  Clock,
  Target,
  Sparkles,
  RefreshCw,
  ExternalLink,
  ArrowRight
} from 'lucide-react';
import toast from 'react-hot-toast';
import aiService from '../../services/aiService';

interface SmartSuggestionsProps {
  workspaceId: string;
  userId: string;
  isVisible: boolean;
  onClose: () => void;
}

interface SuggestionsData {
  productivity: string[];
  collaboration: string[];
  tasks: string[];
  insights: string[];
  priority: 'high' | 'medium' | 'low';
}

export const SmartSuggestions: React.FC<SmartSuggestionsProps> = ({
  workspaceId,
  userId,
  isVisible,
  onClose
}) => {
  const [suggestions, setSuggestions] = useState<SuggestionsData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'productivity' | 'collaboration' | 'tasks' | 'insights'>('productivity');

  const fetchSuggestions = async () => {
    setIsLoading(true);

    try {
      const result = await aiService.getSmartSuggestions(workspaceId, userId, {
        recentActivity: [], // Peut être enrichi avec des données réelles
        currentTasks: [],   // Peut être enrichi avec des données réelles
        teamMetrics: null   // Peut être enrichi avec des métriques réelles
      });

      setSuggestions(result);
      toast.success('Suggestions intelligentes générées !');

    } catch (error) {
      console.error('Error fetching suggestions:', error);
      toast.error('Erreur lors de la génération des suggestions');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isVisible && !suggestions) {
      fetchSuggestions();
    }
  }, [isVisible, suggestions]);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-100 dark:bg-red-900 dark:text-red-400';
      case 'medium': return 'text-yellow-600 bg-yellow-100 dark:bg-yellow-900 dark:text-yellow-400';
      case 'low': return 'text-green-600 bg-green-100 dark:bg-green-900 dark:text-green-400';
      default: return 'text-gray-600 bg-gray-100 dark:bg-gray-700 dark:text-gray-400';
    }
  };

  const getTabIcon = (tab: string) => {
    switch (tab) {
      case 'productivity': return <TrendingUp className="w-4 h-4" />;
      case 'collaboration': return <Users className="w-4 h-4" />;
      case 'tasks': return <CheckCircle className="w-4 h-4" />;
      case 'insights': return <Target className="w-4 h-4" />;
      default: return <Lightbulb className="w-4 h-4" />;
    }
  };

  const tabs = [
    { id: 'productivity', label: 'Productivité', icon: TrendingUp },
    { id: 'collaboration', label: 'Collaboration', icon: Users },
    { id: 'tasks', label: 'Tâches', icon: CheckCircle },
    { id: 'insights', label: 'Insights', icon: Target }
  ] as const;

  if (!isVisible) return null;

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
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-green-500 to-blue-600 text-white p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
              <Lightbulb className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold">Suggestions Intelligentes</h2>
              <p className="text-sm opacity-90">Optimisez votre productivité avec l'IA</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchSuggestions}
              disabled={isLoading}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6 max-h-[calc(90vh-120px)] overflow-y-auto">
          {/* Priority Badge */}
          {suggestions && (
            <div className="flex items-center justify-center">
              <div className={`px-4 py-2 rounded-full text-sm font-medium ${getPriorityColor(suggestions.priority)}`}>
                Priorité: {suggestions.priority.toUpperCase()}
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="flex space-x-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                    activeTab === tab.id
                      ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Content */}
          <AnimatePresence mode="wait">
            {isLoading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-center py-12"
              >
                <div className="w-16 h-16 bg-gradient-to-r from-green-100 to-blue-100 dark:from-green-900 dark:to-blue-900 rounded-full flex items-center justify-center mx-auto mb-4">
                  <RefreshCw className="w-8 h-8 text-green-600 dark:text-green-400 animate-spin" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  Génération des suggestions...
                </h3>
                <p className="text-gray-500 dark:text-gray-400">
                  L'IA analyse votre activité pour des suggestions personnalisées
                </p>
              </motion.div>
            ) : suggestions ? (
              <motion.div
                key="suggestions"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-6"
              >
                {/* Active Tab Content */}
                <div className="grid gap-4">
                  {suggestions[activeTab].map((suggestion, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="bg-gradient-to-r from-white to-gray-50 dark:from-gray-700 dark:to-gray-600 rounded-xl p-6 border border-gray-200 dark:border-gray-600 hover:shadow-lg transition-all duration-300 group"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-4">
                          <div className="w-10 h-10 bg-gradient-to-r from-green-100 to-blue-100 dark:from-green-900 dark:to-blue-900 rounded-lg flex items-center justify-center flex-shrink-0">
                            {getTabIcon(activeTab)}
                          </div>
                          <div className="flex-1">
                            <p className="text-gray-900 dark:text-white font-medium leading-relaxed">
                              {suggestion}
                            </p>
                            <div className="flex items-center gap-2 mt-3">
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                Suggestion IA
                              </span>
                              <div className="w-1 h-1 bg-gray-400 rounded-full" />
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                {activeTab === 'productivity' && 'Amélioration productivité'}
                                {activeTab === 'collaboration' && 'Optimisation équipe'}
                                {activeTab === 'tasks' && 'Gestion tâches'}
                                {activeTab === 'insights' && 'Analyse données'}
                              </span>
                            </div>
                          </div>
                        </div>
                        <button className="opacity-0 group-hover:opacity-100 transition-opacity p-2 hover:bg-gray-100 dark:hover:bg-gray-600 rounded-lg">
                          <ArrowRight className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                        </button>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Action Buttons */}
                <div className="flex justify-center pt-6">
                  <button className="px-6 py-3 bg-gradient-to-r from-green-500 to-blue-600 text-white rounded-lg hover:from-green-600 hover:to-blue-700 transition-all duration-200 flex items-center gap-2">
                    <Sparkles className="w-4 h-4" />
                    Appliquer les suggestions
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-center py-12"
              >
                <div className="w-16 h-16 bg-gradient-to-r from-green-100 to-blue-100 dark:from-green-900 dark:to-blue-900 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Lightbulb className="w-8 h-8 text-green-600 dark:text-green-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  Suggestions intelligentes
                </h3>
                <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto mb-6">
                  L'IA analysera votre activité et générera des suggestions personnalisées pour améliorer votre productivité.
                </p>
                <button
                  onClick={fetchSuggestions}
                  className="px-6 py-2 bg-gradient-to-r from-green-500 to-blue-600 text-white rounded-lg hover:from-green-600 hover:to-blue-700 transition-all duration-200 flex items-center gap-2 mx-auto"
                >
                  <Sparkles className="w-4 h-4" />
                  Générer des suggestions
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
};
