import { 
  User, 
  LoginCredentials, 
  RegisterData, 
  AuthResponse, 
  ForgotPasswordData, 
  ResetPasswordData, 
  ChangePasswordData, 
  PasswordResetResponse 
} from '../types';

const API_BASE_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:3001';

class AuthService {
  private tokenKey = 'smartcollab_token';
  private refreshTokenKey = 'smartcollab_refresh_token';

  // Récupérer le token depuis le localStorage
  getToken(): string | null {
    return localStorage.getItem(this.tokenKey);
  }

  // Récupérer le refresh token
  getRefreshToken(): string | null {
    return localStorage.getItem(this.refreshTokenKey);
  }

  // Sauvegarder les tokens
  private saveTokens(token: string, refreshToken?: string): void {
    localStorage.setItem(this.tokenKey, token);
    if (refreshToken) {
      localStorage.setItem(this.refreshTokenKey, refreshToken);
    }
  }

  // Supprimer les tokens
  private clearTokens(): void {
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.refreshTokenKey);
  }

  // Vérifier si l'utilisateur est connecté
  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;

    try {
      const payload = this.decodeToken(token);
      return payload.exp * 1000 > Date.now();
    } catch {
      return false;
    }
  }

  // Décoder un token JWT (sans vérification de signature)
  private decodeToken(token: string): any {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(atob(base64).split('').map(function(c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      return JSON.parse(jsonPayload);
    } catch {
      return null;
    }
  }

  // Vérifier si un token est expiré
  private isTokenExpired(payload: any): boolean {
    if (!payload.exp) return true;
    const currentTime = Math.floor(Date.now() / 1000);
    return payload.exp < currentTime;
  }

  // Obtenir les informations utilisateur depuis le token
  getUserFromToken(): User | null {
    try {
      const token = this.getToken();
      if (!token) return null;

      const payload = this.decodeToken(token);
      return {
        id: payload.userId,
        username: payload.username,
        email: payload.email,
        status: 'online',
        created_at: new Date(payload.iat * 1000),
        updated_at: new Date(payload.iat * 1000)
      };
    } catch {
      return null;
    }
  }

  // Connexion
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.message || 'Erreur de connexion');
      }

      const data = await response.json();
      
      // Sauvegarder les tokens
      this.saveTokens(data.data.token, data.data.refreshToken);
      
      return {
        success: true,
        user: data.data.user,
        token: data.data.token,
        refreshToken: data.data.refreshToken,
        message: data.message || 'Connexion réussie'
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Erreur de connexion',
        user: null,
        token: null,
        refreshToken: null
      };
    }
  }

  // Inscription
  async register(userData: RegisterData): Promise<AuthResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(userData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || errorData.message || 'Erreur d\'inscription');
      }

      const data = await response.json();
      
      // Sauvegarder les tokens
      this.saveTokens(data.data.token, data.data.refreshToken);
      
      return {
        success: true,
        user: data.data.user,
        token: data.data.token,
        refreshToken: data.data.refreshToken,
        message: data.message || 'Inscription réussie'
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Erreur d\'inscription',
        user: null,
        token: null,
        refreshToken: null
      };
    }
  }

  // Rafraîchir le token
  async refreshToken(): Promise<boolean> {
    try {
      const refreshToken = this.getRefreshToken();
      if (!refreshToken) return false;

      const response = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        this.logout();
        return false;
      }

      const responseData = await response.json();
      this.saveTokens(responseData.token, responseData.refreshToken);
      return true;
    } catch {
      this.logout();
      return false;
    }
  }

  // Vérifier le token
  async verifyToken(): Promise<boolean> {
    try {
      const token = this.getToken();
      if (!token) return false;

      // Vérifier d'abord si le token n'est pas expiré localement
      try {
        const payload = this.decodeToken(token);
        if (!payload || this.isTokenExpired(payload)) {
          return false;
        }
      } catch {
        return false;
      }

      const response = await fetch(`${API_BASE_URL}/api/auth/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ token }), // Ajouter le token dans le body
      });

      if (!response.ok) {
        // Essayer de rafraîchir le token
        return await this.refreshToken();
      }

      return true;
    } catch {
      return false;
    }
  }

  // Déconnexion
  logout(): void {
    this.clearTokens();
    // Rediriger vers la page de connexion
    window.location.href = '/login';
  }

  // Obtenir les headers d'autorisation pour les requêtes API
  getAuthHeaders(): Record<string, string> {
    const token = this.getToken();
    return token ? { 'Authorization': `Bearer ${token}` } : {};
  }

  // 🔐 FONCTIONS DE RESET DE MOT DE PASSE
  // Demander un reset de mot de passe
  async forgotPassword(data: ForgotPasswordData): Promise<PasswordResetResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/forgot-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();
      
      return {
        success: result.success,
        message: result.message
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Erreur lors de la demande de reset'
      };
    }
  }

  // Reset le mot de passe avec un token
  async resetPassword(data: ResetPasswordData): Promise<PasswordResetResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();
      
      return {
        success: result.success,
        message: result.message
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Erreur lors du reset du mot de passe'
      };
    }
  }

  // Changer le mot de passe (utilisateur connecté)
  async changePassword(data: ChangePasswordData): Promise<PasswordResetResponse> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...this.getAuthHeaders(),
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();
      
      return {
        success: result.success,
        message: result.message
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Erreur lors du changement de mot de passe'
      };
    }
  }

  // Vérifier un token de reset
  async verifyResetToken(token: string): Promise<{ success: boolean; email?: string; message: string }> {
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/verify-reset-token/${token}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();
      
      return {
        success: result.success,
        email: result.data?.email,
        message: result.message
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Erreur lors de la vérification du token'
      };
    }
  }

  // Requête API authentifiée
  async authenticatedRequest<T>(
    url: string, 
    options: RequestInit = {}
  ): Promise<T> {
    const token = this.getToken();
    if (!token) {
      throw new Error('Non authentifié');
    }

    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers,
      },
    });

    if (response.status === 401) {
      // Token expiré, essayer de le rafraîchir
      const refreshed = await this.refreshToken();
      if (refreshed) {
        // Réessayer la requête avec le nouveau token
        return this.authenticatedRequest(url, options);
      } else {
        this.logout();
        throw new Error('Session expirée');
      }
    }

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Erreur de requête');
    }

    return response.json();
  }
}

export default new AuthService();
