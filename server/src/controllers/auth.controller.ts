import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../types';
import authService from '../services/authService';
import loggerService from '../services/loggerService';

export class AuthController {
  // Enregistrer un nouvel utilisateur
  static async register(req: Request, res: Response): Promise<void> {
    try {
      const { username, email, password } = req.body;

      if (!username || !email || !password) {
        res.status(400).json({
          success: false,
          error: 'Username, email and password are required',
          timestamp: new Date(),
        });
        return;
      }

      const result = await authService.register({ username, email, password });

      res.status(201).json({
        success: true,
        data: {
          user: result.user,
          token: result.token,
        },
        message: 'User registered successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, { method: 'POST', url: '/api/auth/register' });

      if (error.message === 'Username or email already exists') {
        res.status(409).json({
          success: false,
          error: error.message,
          timestamp: new Date(),
        });
        return;
      }

      res.status(500).json({
        success: false,
        error: 'Registration failed',
        timestamp: new Date(),
      });
    }
  }

  // Connecter un utilisateur
  static async login(req: Request, res: Response): Promise<void> {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        res.status(400).json({
          success: false,
          error: 'Email and password are required',
          timestamp: new Date(),
        });
        return;
      }

      const result = await authService.login({ email, password });

      res.json({
        success: true,
        data: {
          user: result.user,
          token: result.token,
        },
        message: 'Login successful',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, { method: 'POST', url: '/api/auth/login' });

      if (error.message === 'Invalid credentials') {
        res.status(401).json({
          success: false,
          error: 'Invalid email or password',
          timestamp: new Date(),
        });
        return;
      }

      res.status(500).json({
        success: false,
        error: 'Login failed',
        timestamp: new Date(),
      });
    }
  }

  // Vérifier un token
  static async verifyToken(req: Request, res: Response): Promise<void> {
    try {
      const { token } = req.body;

      if (!token) {
        res.status(400).json({
          success: false,
          error: 'Token is required',
          timestamp: new Date(),
        });
        return;
      }

      const payload = authService.verifyToken(token);

      if (!payload) {
        res.status(401).json({
          success: false,
          error: 'Invalid or expired token',
          timestamp: new Date(),
        });
        return;
      }

      const user = await authService.getUserById(payload.userId);

      if (!user) {
        res.status(401).json({
          success: false,
          error: 'User not found',
          timestamp: new Date(),
        });
        return;
      }

      res.json({
        success: true,
        data: { user },
        message: 'Token is valid',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, { method: 'POST', url: '/api/auth/verify' });
      res.status(500).json({
        success: false,
        error: 'Token verification failed',
        timestamp: new Date(),
      });
    }
  }

  // Obtenir le profil utilisateur
  static async getProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const user = await authService.getUserById(req.user.id);

      if (!user) {
        res.status(404).json({
          success: false,
          error: 'User not found',
          timestamp: new Date(),
        });
        return;
      }

      res.json({
        success: true,
        data: { user },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: '/api/auth/profile',
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get profile',
        timestamp: new Date(),
      });
    }
  }

  // Mettre à jour le profil
  static async updateProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { username, email, avatar_url } = req.body;
      const updates: any = {};

      if (username) {
        updates.username = username;
      }
      if (email) {
        updates.email = email;
      }
      if (avatar_url !== undefined) {
        updates.avatar_url = avatar_url;
      }

      if (Object.keys(updates).length === 0) {
        res.status(400).json({
          success: false,
          error: 'No fields to update',
          timestamp: new Date(),
        });
        return;
      }

      const user = await authService.updateProfile(req.user.id, updates);

      res.json({
        success: true,
        data: { user },
        message: 'Profile updated successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PUT',
        url: '/api/auth/profile',
        userId: req.user?.id,
      });

      if (error.message.includes('duplicate key')) {
        res.status(409).json({
          success: false,
          error: 'Username or email already exists',
          timestamp: new Date(),
        });
        return;
      }

      res.status(500).json({
        success: false,
        error: 'Failed to update profile',
        timestamp: new Date(),
      });
    }
  }

  // Déconnecter
  static async logout(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
      }

      await authService.logout(req?.user?.id as string);

      res.json({
        success: true,
        message: 'Logged out successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'POST',
        url: '/api/auth/logout',
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Logout failed',
        timestamp: new Date(),
      });
    }
  }

  // Rafraîchir le token
  static async refreshToken(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const newToken = await authService.refreshAccessToken(req?.user?.id);

      res.json({
        success: true,
        data: { token: newToken },
        message: 'Token refreshed successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'POST',
        url: '/api/auth/refresh',
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to refresh token',
        timestamp: new Date(),
      });
    }
  }

  // 🔐 PASSWORD RESET CONTROLLERS
  // Request password reset
  static async requestPasswordReset(req: Request, res: Response): Promise<void> {
    try {
      const { email } = req.body;

      if (!email) {
        res.status(400).json({
          success: false,
          error: 'Email is required',
          timestamp: new Date(),
        });
        return;
      }

      // Generate reset token and send email
      const resetToken = await authService.generatePasswordResetToken(email);
      await authService.sendPasswordResetEmail(email, resetToken);

      res.json({
        success: true,
        message: 'Password reset email sent successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, { method: 'POST', url: '/api/auth/forgot-password' });

      // Don't reveal if user exists or not for security
      res.json({
        success: true,
        message: 'If the email exists, a password reset link has been sent',
        timestamp: new Date(),
      });
    }
  }

  // Reset password with token
  static async resetPassword(req: Request, res: Response): Promise<void> {
    try {
      const { token, newPassword } = req.body;

      if (!token || !newPassword) {
        res.status(400).json({
          success: false,
          error: 'Token and new password are required',
          timestamp: new Date(),
        });
        return;
      }

      if (newPassword.length < 6) {
        res.status(400).json({
          success: false,
          error: 'Password must be at least 6 characters long',
          timestamp: new Date(),
        });
        return;
      }

      await authService.resetPassword(token, newPassword);

      res.json({
        success: true,
        message: 'Password reset successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, { method: 'POST', url: '/api/auth/reset-password' });

      res.status(400).json({
        success: false,
        error: error.message || 'Invalid or expired reset token',
        timestamp: new Date(),
      });
    }
  }

  // Change password (authenticated users)
  static async changePassword(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        res.status(400).json({
          success: false,
          error: 'Current password and new password are required',
          timestamp: new Date(),
        });
        return;
      }

      if (newPassword.length < 6) {
        res.status(400).json({
          success: false,
          error: 'New password must be at least 6 characters long',
          timestamp: new Date(),
        });
        return;
      }

      await authService.resetPassword(req.user.id, newPassword);

      res.json({
        success: true,
        message: 'Password changed successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'POST',
        url: '/api/auth/change-password',
        userId: req.user?.id,
      });

      res.status(400).json({
        success: false,
        error: error.message || 'Failed to change password',
        timestamp: new Date(),
      });
    }
  }

  // Verify reset token
  static async verifyResetToken(req: Request, res: Response): Promise<void> {
    try {
      const { token } = req.params;

      if (!token) {
        res.status(400).json({
          success: false,
          error: 'Token is required',
          timestamp: new Date(),
        });
        return;
      }

      const tokenData = await authService.verifyPasswordResetToken(token);

      res.json({
        success: true,
        data: {
          email: tokenData?.email,
        },
        message: 'Token is valid',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/auth/verify-reset-token/${req.params.token}`,
      });

      res.status(400).json({
        success: false,
        error: error.message || 'Invalid or expired token',
        timestamp: new Date(),
      });
    }
  }

  static async getUserByEmail(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { email } = req.params;

      if (!email) {
        res.status(400).json({
          success: false,
          error: 'Email is required',
          timestamp: new Date(),
        });
        return;
      }

      const user = await authService.getUserByEmail(email);

      if (!user) {
        res.status(404).json({
          success: false,
          error: 'User not found',
          timestamp: new Date(),
        });
        return;
      }

      res.json({
        success: true,
        data: { user: user },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/auth/user/${req.params.email}`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get user',
        timestamp: new Date(),
      });
    }
  }

  // Récupérer un utilisateur par ID
  static async getUserById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { userId } = req.params;

      if (!userId) {
        res.status(400).json({
          success: false,
          error: 'User ID is required',
          timestamp: new Date(),
        });
        return;
      }

      const user = await authService.getUserById(userId);

      if (!user) {
        res.status(404).json({
          success: false,
          error: 'User not found',
          timestamp: new Date(),
        });
        return;
      }

      res.json({
        success: true,
        data: { user: user },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/auth/user/id/${req.params.userId}`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get user',
        timestamp: new Date(),
      });
    }
  }

  // Récupérer les préférences utilisateur
  static async getUserPreferences(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const preferences = await authService.getUserPreferences(req.user.id);

      res.json({
        success: true,
        data: { preferences },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: '/api/auth/preferences',
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get user preferences',
        timestamp: new Date(),
      });
    }
  }
}
