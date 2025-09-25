import React, { useEffect, useState } from 'react';
import { useAppStore } from '../../store/appStore';
import authService from '../../services/authService';
import AuthPage from '../../pages/AuthPage';

interface ProtectedRouteProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ 
  children, 
  fallback 
}) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const { currentUser } = useAppStore();

  useEffect(() => {
    const checkAuth = async () => {
      try {
        // Vérifier d'abord si on a un utilisateur dans le store
        if (currentUser) {
          setIsAuthenticated(true);
          setIsLoading(false);
          return;
        }

        // Sinon, vérifier le token
        const hasValidToken = await authService.verifyToken();
        if (hasValidToken) {
          const user = authService.getUserFromToken();
          if (user) {
            setIsAuthenticated(true);
            setIsLoading(false);
            return;
          }
        }

        setIsAuthenticated(false);
      } catch (error) {
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, [currentUser]);

  // Afficher un loader pendant la vérification
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Vérification de l'authentification...</p>
        </div>
      </div>
    );
  }

  // Si non authentifié, afficher la page de connexion
  if (!isAuthenticated) {
    return <AuthPage />;
  }

  // Si authentifié, afficher le contenu protégé
  return <>{children}</>;
};

export default ProtectedRoute;
