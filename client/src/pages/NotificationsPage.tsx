import React, { useState } from 'react';
import NotificationList from '../components/notifications/NotificationList';
import NotificationPreferencesComponent from '../components/notifications/NotificationPreferences';

const NotificationsPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'list' | 'preferences'>('list');

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Centre de Notifications
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Gérez toutes vos notifications et préférences en un seul endroit
          </p>
        </div>

        {/* Onglets */}
        <div className="mb-6">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('list')}
                className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'list'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                📋 Liste des Notifications
              </button>
              <button
                onClick={() => setActiveTab('preferences')}
                className={`py-2 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === 'preferences'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                ⚙️ Préférences
              </button>
            </nav>
          </div>
        </div>
        
        {/* Contenu des onglets */}
        {activeTab === 'list' ? (
          <NotificationList className="w-full" />
        ) : (
          <NotificationPreferencesComponent className="w-full" />
        )}
      </div>
    </div>
  );
};

export default NotificationsPage;
