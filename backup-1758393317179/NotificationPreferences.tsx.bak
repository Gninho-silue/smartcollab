import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  Mail, 
  Smartphone, 
  Monitor, 
  Brain, 
  Clock, 
  Save, 
  RotateCcw,
  CheckCircle,
  AlertCircle
} from 'lucide-react';
import { useNotifications } from '../../hooks/useNotifications';
import { NotificationPreferences } from '../../types';
import toast from 'react-hot-toast';

interface NotificationPreferencesProps {
  className?: string;
}

const NotificationPreferencesComponent: React.FC<NotificationPreferencesProps> = ({ className = '' }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [localPreferences, setLocalPreferences] = useState<NotificationPreferences | null>(null);
  
  const { preferences, updatePreferences } = useNotifications();

  // Initialiser les préférences locales
  useEffect(() => {
    if (preferences) {
      setLocalPreferences(preferences);
    }
  }, [preferences]);

  // Détecter les changements
  useEffect(() => {
    if (preferences && localPreferences) {
      const changed = JSON.stringify(preferences) !== JSON.stringify(localPreferences);
      setHasChanges(changed);
    }
  }, [preferences, localPreferences]);

  // Gérer les changements de préférences
  const handlePreferenceChange = (key: keyof NotificationPreferences, value: any) => {
    if (!localPreferences) return;
    
    setLocalPreferences(prev => {
      if (!prev) return prev;
      
      if (key === 'quietHours') {
        return {
          ...prev,
          quietHours: {
            ...prev.quietHours,
            ...value
          }
        };
      }
      
      return {
        ...prev,
        [key]: value
      };
    });
  };

  // Sauvegarder les préférences
  const handleSave = async () => {
    if (!localPreferences) return;
    
    setIsLoading(true);
    try {
      await updatePreferences(localPreferences);
      toast.success('Préférences sauvegardées avec succès !');
      setHasChanges(false);
    } catch (error) {
      toast.error('Erreur lors de la sauvegarde des préférences');
    } finally {
      setIsLoading(false);
    }
  };

  // Réinitialiser aux valeurs par défaut
  const handleReset = () => {
    if (preferences) {
      setLocalPreferences(preferences);
      setHasChanges(false);
      toast.success('Préférences réinitialisées');
    }
  };

  // Préférences par défaut si aucune n'est chargée
  const defaultPreferences: NotificationPreferences = {
    userId: 'default',
    emailNotifications: true,
    pushNotifications: true,
    desktopNotifications: true,
    aiInsights: true,
    taskReminders: true,
    collaborationRequests: true,
    quietHours: {
      enabled: false,
      start: '22:00',
      end: '08:00'
    },
    frequency: 'immediate'
  };

  const currentPrefs = localPreferences || defaultPreferences;

  if (!localPreferences) {
    return (
      <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 ${className}`}>
        <div className="text-center text-gray-500">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-3"></div>
          Chargement des préférences...
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 ${className}`}>
      {/* Header */}
      <div className="p-6 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Bell className="w-6 h-6 text-blue-600" />
            <div>
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Préférences de Notifications
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Personnalisez la façon dont vous recevez vos notifications
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={handleReset}
              disabled={!hasChanges}
              className="px-3 py-2 text-sm text-gray-600 hover:text-gray-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <RotateCcw className="w-4 h-4 inline mr-1" />
              Réinitialiser
            </button>
            
            <button
              onClick={handleSave}
              disabled={!hasChanges || isLoading}
              className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              {isLoading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Sauvegarde...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  Sauvegarder
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Contenu */}
      <div className="p-6 space-y-8">
        {/* Canaux de Notification */}
        <div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Bell className="w-5 h-5 text-blue-600" />
            Canaux de Notification
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Email */}
            <div className="flex items-start gap-3 p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <Mail className="w-5 h-5 text-blue-600 mt-1" />
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-900 dark:text-white">
                    Notifications par Email
                  </label>
                  <input
                    type="checkbox"
                    checked={currentPrefs.emailNotifications}
                    onChange={(e) => handlePreferenceChange('emailNotifications', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Recevez des résumés quotidiens et des alertes importantes par email
                </p>
              </div>
            </div>

            {/* Push */}
            <div className="flex items-start gap-3 p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <Smartphone className="w-5 h-5 text-green-600 mt-1" />
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-900 dark:text-white">
                    Notifications Push
                  </label>
                  <input
                    type="checkbox"
                    checked={currentPrefs.pushNotifications}
                    onChange={(e) => handlePreferenceChange('pushNotifications', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Recevez des notifications instantanées sur votre mobile
                </p>
              </div>
            </div>

            {/* Desktop */}
            <div className="flex items-start gap-3 p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <Monitor className="w-5 h-5 text-purple-600 mt-1" />
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-900 dark:text-white">
                    Notifications Desktop
                  </label>
                  <input
                    type="checkbox"
                    checked={currentPrefs.desktopNotifications}
                    onChange={(e) => handlePreferenceChange('desktopNotifications', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Affichez des notifications sur votre écran d'ordinateur
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Types de Contenu */}
        <div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Brain className="w-5 h-5 text-purple-600" />
            Types de Contenu
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* IA Insights */}
            <div className="flex items-start gap-3 p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <Brain className="w-5 h-5 text-purple-600 mt-1" />
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-900 dark:text-white">
                    Insights IA
                  </label>
                  <input
                    type="checkbox"
                    checked={currentPrefs.aiInsights}
                    onChange={(e) => handlePreferenceChange('aiInsights', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Recevez des analyses et recommandations de l'IA
                </p>
              </div>
            </div>

            {/* Rappels de Tâches */}
            <div className="flex items-start gap-3 p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-600 mt-1" />
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-900 dark:text-white">
                    Rappels de Tâches
                  </label>
                  <input
                    type="checkbox"
                    checked={currentPrefs.taskReminders}
                    onChange={(e) => handlePreferenceChange('taskReminders', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Soyez notifié des échéances et rappels de tâches
                </p>
              </div>
            </div>

            {/* Demandes de Collaboration */}
            <div className="flex items-start gap-3 p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
              <AlertCircle className="w-5 h-5 text-orange-600 mt-1" />
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-900 dark:text-white">
                    Demandes de Collaboration
                  </label>
                  <input
                    type="checkbox"
                    checked={currentPrefs.collaborationRequests}
                    onChange={(e) => handlePreferenceChange('collaborationRequests', e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Recevez des notifications pour les demandes de collaboration
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Heures Silencieuses */}
        <div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Clock className="w-5 h-5 text-yellow-600" />
            Heures Silencieuses
          </h3>
          
          <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
            <div className="flex items-center justify-between mb-4">
              <label className="text-sm font-medium text-gray-900 dark:text-white">
                Activer les heures silencieuses
              </label>
              <input
                type="checkbox"
                checked={currentPrefs.quietHours.enabled}
                onChange={(e) => handlePreferenceChange('quietHours', { enabled: e.target.checked })}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
            </div>
            
            {currentPrefs.quietHours.enabled && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Heure de début
                  </label>
                  <input
                    type="time"
                    value={currentPrefs.quietHours.start}
                    onChange={(e) => handlePreferenceChange('quietHours', { start: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Heure de fin
                  </label>
                  <input
                    type="time"
                    value={currentPrefs.quietHours.end}
                    onChange={(e) => handlePreferenceChange('quietHours', { end: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            )}
            
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-3">
              Pendant les heures silencieuses, seules les notifications urgentes seront envoyées
            </p>
          </div>
        </div>

        {/* Fréquence */}
        <div>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
            Fréquence des Notifications
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { value: 'immediate', label: 'Immédiate', description: 'Recevez chaque notification instantanément' },
              { value: 'batched', label: 'Regroupées', description: 'Recevez des résumés toutes les heures' },
              { value: 'daily_digest', label: 'Quotidien', description: 'Recevez un résumé quotidien le matin' }
            ].map((option) => (
              <div
                key={option.value}
                className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                  currentPrefs.frequency === option.value
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20'
                    : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                }`}
                onClick={() => handlePreferenceChange('frequency', option.value)}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                    {option.label}
                  </span>
                  {currentPrefs.frequency === option.value && (
                    <CheckCircle className="w-5 h-5 text-blue-600" />
                  )}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {option.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer avec indicateur de changements */}
      {hasChanges && (
        <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-yellow-50 dark:bg-yellow-900/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-yellow-800 dark:text-yellow-200">
              <AlertCircle className="w-4 h-4" />
              <span className="text-sm font-medium">
                Vous avez des modifications non sauvegardées
              </span>
            </div>
            
            <button
              onClick={handleSave}
              disabled={isLoading}
              className="px-4 py-2 text-sm bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 disabled:opacity-50 transition-colors"
            >
              {isLoading ? 'Sauvegarde...' : 'Sauvegarder'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationPreferencesComponent;
