// Types pour l'authentification - Compatible avec le backend
export interface User {
  id: string;
  username: string;
  email: string;
  avatar_url?: string;
  status: 'online' | 'away' | 'focus' | 'offline';
  last_activity?: Date;
  productivity_score?: number;
  preferences?: Record<string, any>;
  created_at?: Date;
  updated_at?: Date;
  // Champs pour compatibilité avec composants existants
  room?: string;
  avatar?: string; // Alias pour avatar_url
  lastActivity?: Date; // Alias pour last_activity
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  user: User | null;
  token: string | null;
  refreshToken: string | null;
}

// Types pour le reset de mot de passe
export interface ForgotPasswordData {
  email: string;
}

export interface ResetPasswordData {
  token: string;
  newPassword: string;
}

export interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
}

export interface PasswordResetResponse {
  success: boolean;
  message: string;
}
