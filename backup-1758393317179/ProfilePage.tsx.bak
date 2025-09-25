import React, { useState, useEffect } from 'react';
import { useAppStore } from '../store/appStore';
import { User, Mail, Edit, Save, X, Camera } from 'lucide-react';
import { toast } from 'react-hot-toast';

const ProfilePage: React.FC = () => {
  const { currentUser, updateUser } = useAppStore();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    username: currentUser?.username || '',
    email: currentUser?.email || '',
    avatar: currentUser?.avatar || ''
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setFormData({
        username: currentUser.username,
        email: currentUser.email,
        avatar: currentUser.avatar || ''
      });
    }
  }, [currentUser]);

  const handleSave = async () => {
    if (!formData.username.trim()) {
      toast.error('Le nom d\'utilisateur est obligatoire');
      return;
    }

    if (!formData.email.trim()) {
      toast.error('L\'email est obligatoire');
      return;
    }

    try {
      setLoading(true);
      
      // TODO: Appel API pour mettre à jour le profil
      // await updateUserProfile(formData);
      
      // Pour l'instant, on met à jour le store local
      if (currentUser) {
        updateUser({
          ...currentUser,
          username: formData.username,
          email: formData.email,
          avatar: formData.avatar
        });
      }
      
      setIsEditing(false);
      toast.success('Profil mis à jour avec succès');
    } catch (error: any) {
      toast.error(error.message || 'Erreur lors de la mise à jour');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    if (currentUser) {
      setFormData({
        username: currentUser.username,
        email: currentUser.email,
        avatar: currentUser.avatar || ''
      });
    }
    setIsEditing(false);
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  if (!currentUser) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <User className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600">Utilisateur non connecté</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Profil Utilisateur</h1>
        <p className="text-gray-600 mt-2">Gérez vos informations personnelles</p>
      </div>

      {/* Profile Card */}
      <div className="bg-white shadow-sm rounded-lg border border-gray-200">
        {/* Avatar Section */}
        <div className="px-6 py-8 border-b border-gray-200">
          <div className="flex items-center gap-6">
            <div className="relative">
              <div className="w-24 h-24 bg-blue-100 rounded-full flex items-center justify-center">
                {formData.avatar ? (
                  <img 
                    src={formData.avatar} 
                    alt="Avatar" 
                    className="w-24 h-24 rounded-full object-cover"
                  />
                ) : (
                  <User className="w-12 h-12 text-blue-600" />
                )}
              </div>
              {isEditing && (
                <button className="absolute bottom-0 right-0 p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors">
                  <Camera className="w-4 h-4" />
                </button>
              )}
            </div>
            
            <div className="flex-1">
              <h2 className="text-2xl font-semibold text-gray-900">{currentUser.username}</h2>
              <p className="text-gray-600">{currentUser.email}</p>
              <div className="mt-2">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  currentUser.status === 'online' ? 'bg-green-100 text-green-800' :
                  currentUser.status === 'away' ? 'bg-yellow-100 text-yellow-800' :
                  currentUser.status === 'busy' ? 'bg-red-100 text-red-800' :
                  'bg-gray-100 text-gray-800'
                }`}>
                  {currentUser.status === 'online' ? '🟢 En ligne' :
                   currentUser.status === 'away' ? '🟡 Absent' :
                   currentUser.status === 'busy' ? '🔴 Occupé' :
                   '⚫ Focus'}
                </span>
              </div>
            </div>
            
            <div>
              {!isEditing ? (
                <button
                  onClick={() => setIsEditing(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Edit className="w-4 h-4" />
                  Modifier
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={handleCancel}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    <X className="w-4 h-4" />
                    Annuler
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={loading}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                  >
                    <Save className="w-4 h-4" />
                    {loading ? 'Sauvegarde...' : 'Sauvegarder'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Profile Form */}
        <div className="px-6 py-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Username */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nom d'utilisateur
              </label>
              {isEditing ? (
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => handleInputChange('username', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Votre nom d'utilisateur"
                />
              ) : (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <User className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-900">{currentUser.username}</span>
                </div>
              )}
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Adresse email
              </label>
              {isEditing ? (
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="votre@email.com"
                />
              ) : (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Mail className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-900">{currentUser.email}</span>
                </div>
              )}
            </div>

            {/* User ID (Read-only) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                ID Utilisateur
              </label>
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-600 font-mono text-sm">{currentUser.id}</span>
              </div>
            </div>

            {/* Last Activity */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Dernière activité
              </label>
              <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-600">
                  {currentUser.lastActivity 
                    ? new Date(currentUser.lastActivity).toLocaleString('fr-FR')
                    : 'Maintenant'
                  }
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Account Settings */}
        <div className="px-6 py-6 border-t border-gray-200 bg-gray-50">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Paramètres du compte</h3>
          <div className="space-y-3">
            <button className="w-full text-left px-4 py-3 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-gray-900">Modifier le mot de passe</span>
                <span className="text-gray-400">→</span>
              </div>
            </button>
            
            <button className="w-full text-left px-4 py-3 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
              <div className="flex items-center justify-between">
                <span className="text-gray-900">Préférences de notification</span>
                <span className="text-gray-400">→</span>
              </div>
            </button>
            
            <button className="w-full text-left px-4 py-3 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors text-red-600">
              <div className="flex items-center justify-between">
                <span>Supprimer le compte</span>
                <span className="text-red-400">→</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
