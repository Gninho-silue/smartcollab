import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Home, 
  Users, 
  MessageSquare, 
  BarChart3, 
  Bell, 
  Settings, 
  LogOut, 
  User,
  ChevronDown,
  Shield,
  Menu,
  X,
  Sun,
  Moon
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import NotificationBell from './notifications/NotificationBell';
import { useTheme } from '../hooks/useTheme';

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>({});
  const { theme, toggleTheme } = useTheme();

  // Récupérer les informations de l'utilisateur au chargement
  useEffect(() => {
    const fetchUserData = () => {
      try {
        // Essayer de récupérer depuis localStorage
        const userData = localStorage.getItem('smartcollab_user');
        const token = localStorage.getItem('smartcollab_token');
        
        if (userData && token) {
          const user = JSON.parse(userData);
          setCurrentUser(user);
        } else {
          // Fallback : essayer de décoder le JWT pour récupérer les infos
          if (token) {
            try {
              const base64Url = token.split('.')[1];
              const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
              const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
              }).join(''));
              const decodedToken = JSON.parse(jsonPayload);
              
              // Créer un objet utilisateur à partir du token
              const userFromToken = {
                username: decodedToken.username || 'Utilisateur',
                email: decodedToken.email || 'email@example.com',
                role: decodedToken.role || 'member',
                id: decodedToken.userId || 'unknown'
              };
              
              setCurrentUser(userFromToken);
            } catch (error) {
              console.error('Erreur décodage JWT:', error);
              setCurrentUser({
                username: 'Utilisateur',
                email: 'email@example.com',
                role: 'member'
              });
            }
          }
        }
      } catch (error) {
        console.error('Erreur récupération user data:', error);
        setCurrentUser({
          username: 'Utilisateur',
          email: 'email@example.com',
          role: 'member'
        });
      }
    };

    fetchUserData();
    
    // Écouter les changements de localStorage
    const handleStorageChange = () => {
      fetchUserData();
    };

    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: Home },
    { name: 'Workspaces', href: '/workspaces', icon: Users },
    { name: 'Analytics', href: '/analytics', icon: BarChart3 },
    { name: 'Notifications', href: '/notifications', icon: Bell },
    { name: 'Settings', href: '/settings', icon: Settings },
  ];

  const handleLogout = () => {
    setIsLogoutModalOpen(true);
  };

  const confirmLogout = () => {
    try {
      // Nettoyer le localStorage
      localStorage.removeItem('smartcollab_token');
      localStorage.removeItem('smartcollab_user');
      localStorage.removeItem('smartcollab_user_id');
      
      // Nettoyer le sessionStorage si utilisé
      sessionStorage.clear();
      
      // Fermer le modal
      setIsLogoutModalOpen(false);
      setIsUserMenuOpen(false);
      
      // Message de succès
      toast.success('Déconnexion réussie');
      
      // Rediriger vers la page de connexion
      navigate('/auth');
      
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error);
      toast.error('Erreur lors de la déconnexion');
    }
  };

  const cancelLogout = () => {
    setIsLogoutModalOpen(false);
  };

  const getRoleBadge = (role: string) => {
    const roleConfig = {
      owner: { label: 'Propriétaire', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
      admin: { label: 'Admin', color: 'bg-blue-100 text-blue-800 border-blue-200' },
      member: { label: 'Membre', color: 'bg-green-100 text-green-800 border-green-200' },
      viewer: { label: 'Observateur', color: 'bg-gray-100 text-gray-800 border-gray-200' }
    };

    const config = roleConfig[role.toLowerCase() as keyof typeof roleConfig] || roleConfig.member;

    return (
      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium border ${config.color}`}>
        {config.label}
          </span>
  );
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Navigation horizontale (Logo + Menu principal + Profil + Notifications) */}
      <nav className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            {/* Logo et bouton menu mobile */}
            <div className="flex items-center">
              <button
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <Menu className="w-6 h-6" />
              </button>
              
              <div className="flex-shrink-0 flex items-center">
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">SmartCollab</h1>
              </div>
            </div>

            {/* Actions utilisateur (Profil + Notifications) */}
            <div className="flex items-center space-x-4">
              {/* Bouton de notification */}
              <NotificationBell />

              {/* Bouton thème */}
              <button
                onClick={toggleTheme}
                className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                title={`Passer au thème ${theme === 'light' ? 'sombre' : 'clair'}`}
              >
                {theme === 'light' ? (
                  <Moon className="w-5 h-5" />
                ) : (
                  <Sun className="w-5 h-5" />
                )}
              </button>

              {/* Menu utilisateur */}
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center space-x-2 p-2 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                    <User className="w-5 h-5 text-white" />
                  </div>
                  <span className="hidden md:block text-sm font-medium">
                    {currentUser.username || 'Utilisateur'}
          </span>
                  <ChevronDown className="w-4 h-4" />
                </button>

                {isUserMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-gray-800 rounded-md shadow-lg py-1 z-50 border border-gray-200 dark:border-gray-700">
                    {/* En-tête du profil */}
                    <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {currentUser.username || 'Utilisateur'}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {currentUser.email || 'email@example.com'}
                      </p>
                      <div className="mt-2">
                        {getRoleBadge(currentUser.role || 'member')}
                      </div>
                    </div>

                    {/* Actions du profil */}
                    <Link
                      to="/profile"
                      className="flex items-center px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                      onClick={() => setIsUserMenuOpen(false)}
                    >
                      <User className="w-4 h-4 mr-3" />
                      Mon Profil
                    </Link>

                    <Link
                      to="/settings"
                      className="flex items-center px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                      onClick={() => setIsUserMenuOpen(false)}
                    >
                      <Settings className="w-4 h-4 mr-3" />
                      Paramètres
                    </Link>

                    {/* Séparateur */}
                    <div className="border-t border-gray-100 dark:border-gray-700 my-1"></div>

                    {/* Déconnexion */}
                    <button
                      onClick={handleLogout}
                      className="flex items-center w-full px-4 py-2 text-sm text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    >
                      <LogOut className="w-4 h-4 mr-3" />
                      Se Déconnecter
                    </button>
                  </div>
      )}
    </div>
            </div>
                  </div>
                </div>
      </nav>

      <div className="flex">
        {/* Sidebar verticale (Navigation des pages) */}
        <div className={`fixed inset-y-0 left-0 z-40 w-64 bg-white dark:bg-gray-800 shadow-lg transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}>
          {/* En-tête de la sidebar */}
          <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Navigation</h2>
                <button
                  onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 rounded-md text-gray-400 hover:text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

          {/* Navigation des pages */}
          <nav className="mt-6 px-3">
            <div className="space-y-1">
                {navigation.map((item) => {
                  const isActive = location.pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                    className={`flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                        ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 border-r-2 border-blue-500'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white'
                    }`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <item.icon className="w-5 h-5 mr-3" />
                      {item.name}
                    </Link>
                  );
                })}
            </div>
              </nav>

          {/* Informations utilisateur dans la sidebar */}
          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center">
                <User className="w-6 h-6 text-white" />
                  </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {currentUser.username || 'Utilisateur'}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {currentUser.email || 'email@example.com'}
                </p>
                  </div>
                </div>
              </div>
            </div>

        {/* Overlay pour mobile */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-gray-600 bg-opacity-75 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Contenu principal */}
        <main className="flex-1 lg:ml-0 bg-gray-50 dark:bg-gray-900">
          {children}
        </main>
      </div>

      {/* Modal de confirmation de déconnexion */}
      {isLogoutModalOpen && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50 flex justify-center items-center">
          <div className="relative bg-white dark:bg-gray-800 rounded-lg shadow-xl p-6 w-full max-w-md mx-4">
            {/* Modal Header */}
            <div className="flex items-center gap-3 mb-6">
              <div className="flex-shrink-0">
                <LogOut className="w-8 h-8 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Se Déconnecter</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">Êtes-vous sûr de vouloir vous déconnecter ?</p>
              </div>
            </div>

            {/* Modal Content */}
            <div className="space-y-4">
              {/* Informations de l'utilisateur connecté */}
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">👤 Utilisateur Connecté</h4>
                <div className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
                  <p><strong>Nom :</strong> {currentUser.username || 'Utilisateur'}</p>
                  <p><strong>Email :</strong> {currentUser.email || 'email@example.com'}</p>
                  <p><strong>Rôle :</strong> {getRoleBadge(currentUser.role || 'member')}</p>
              </div>
            </div>

              <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                <h4 className="font-medium text-yellow-900 dark:text-yellow-100 mb-2">⚠️ Attention</h4>
                <ul className="text-sm text-yellow-800 dark:text-yellow-200 space-y-1">
                  <li>• Votre session sera fermée</li>
                  <li>• Vous devrez vous reconnecter</li>
                  <li>• Les données non sauvegardées seront perdues</li>
                </ul>
              </div>
              </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={cancelLogout}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={confirmLogout}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
              >
                Se Déconnecter
              </button>
              </div>
            </div>
          </div>
      )}
    </div>
  );
};

export default Layout;
