import { useState, useEffect, useCallback } from 'react';
import { useAppStore } from '../store/appStore';
import authService from '../services/authService';
import { User, LoginCredentials, RegisterData, AuthResponse } from '../types';

export const useAuth = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const { currentUser, setCurrentUser } = useAppStore();

  // Vérifier l'authentification au chargement
  useEffect(() => {
    const checkAuth = async () => {
      // Ne vérifier que si on n'a pas déjà un utilisateur
      if (currentUser) return;
      
      // Vérifier si on a un token valide localement
      const token = localStorage.getItem('smartcollab_token');
      if (!token) return;
      
      try {
        const isAuth = await authService.verifyToken();
        if (isAuth) {
          const user = authService.getUserFromToken();
          if (user) {
            setCurrentUser(user);
          }
        }
      } catch (error) {
        console.log('Erreur de vérification d\'authentification:', error);
      }
    };

    checkAuth();
  }, []); // ← Supprimer les dépendances pour éviter les vérifications répétées

  // Connexion
  const login = useCallback(async (credentials: LoginCredentials): Promise<AuthResponse> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await authService.login(credentials);
      
      if (response.success && response.user) {
        setCurrentUser(response.user);
      } else {
        setError(response.message);
      }
      
      return response;
    } catch (err) {
      const errorMessage = 'Erreur de connexion. Veuillez réessayer.';
      setError(errorMessage);
      return {
        success: false,
        message: errorMessage,
        user: null,
        token: null,
        refreshToken: null
      };
    } finally {
      setIsLoading(false);
    }
  }, [setCurrentUser]);

  // Inscription
  const register = useCallback(async (userData: RegisterData): Promise<AuthResponse> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await authService.register(userData);
      
      if (response.success && response.user) {
        setCurrentUser(response.user);
      } else {
        setError(response.message);
      }
      
      return response;
    } catch (err) {
      const errorMessage = 'Erreur d\'inscription. Veuillez réessayer.';
      setError(errorMessage);
      return {
        success: false,
        message: errorMessage,
        user: null,
        token: null,
        refreshToken: null
      };
    } finally {
      setIsLoading(false);
    }
  }, [setCurrentUser]);

  // Déconnexion
  const logout = useCallback(() => {
    setCurrentUser(null);
    authService.logout();
  }, [setCurrentUser]);

  // Rafraîchir le token
  const refreshToken = useCallback(async (): Promise<boolean> => {
    try {
      return await authService.refreshToken();
    } catch (error) {
      console.error('Erreur de rafraîchissement du token:', error);
      return false;
    }
  }, []);

  // Vérifier le token
  const verifyToken = useCallback(async (): Promise<boolean> => {
    try {
      return await authService.verifyToken();
    } catch (error) {
      console.error('Erreur de vérification du token:', error);
      return false;
    }
  }, []);

  // Obtenir les headers d'autorisation
  const getAuthHeaders = useCallback(() => {
    return authService.getAuthHeaders();
  }, []);

  // Requête API authentifiée
  const authenticatedRequest = useCallback(async <T>(
    url: string, 
    options: RequestInit = {}
  ): Promise<T> => {
    return authService.authenticatedRequest<T>(url, options);
  }, []);

  // État d'authentification
  const isAuthenticated = currentUser !== null;

  // Effacer l'erreur
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // État
    currentUser,
    isAuthenticated,
    isLoading,
    error,
    
    // Actions
    login,
    register,
    logout,
    refreshToken,
    verifyToken,
    getAuthHeaders,
    authenticatedRequest,
    clearError,
    
    // Utilitaires
    setCurrentUser
  };
};
