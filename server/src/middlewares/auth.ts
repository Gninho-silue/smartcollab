import { NextFunction, Response } from 'express';
import jwt from 'jsonwebtoken';
import authService from '../services/authService';
import { AuthenticatedRequest } from '../types';

/**
 * Middleware d'authentification JWT
 */
export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;

    if (!token) {
      res.status(401).json({
        success: false,
        error: 'Authentication required',
        message: 'No authentication token provided',
        timestamp: new Date(),
      });
      return;
    }

    // Verify token
    const decoded = authService.verifyToken(token);
    if (!decoded) {
      res.status(401).json({
        success: false,
        error: 'Invalid token',
        message: 'Authentication token is invalid or expired',
        timestamp: new Date(),
      });
      return;
    }

    // Add user info to request
    req.user = {
      id: decoded.userId,
      username: decoded.username,
      email: decoded.email,
    };

    console.log(`✅ User authenticated: ${decoded.username} (${decoded.userId})`);
    next();
  } catch (error) {
    console.error('❌ Authentication error:', error);

    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({
        success: false,
        error: 'Token expired',
        message: 'Authentication token has expired',
        timestamp: new Date(),
      });
    } else if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({
        success: false,
        error: 'Invalid token',
        message: 'Authentication token is malformed',
        timestamp: new Date(),
      });
    } else {
      res.status(500).json({
        success: false,
        error: 'Authentication error',
        message: 'Failed to authenticate request',
        timestamp: new Date(),
      });
    }
  }
};

/**
 * Middleware optionnel d'authentification
 */
export const optionalAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;

    if (token) {
      const decoded = authService.verifyToken(token);
      if (decoded) {
        req.user = {
          id: decoded.userId,
          username: decoded.username,
          email: decoded.email,
        };
      }
    }

    next();
  } catch (error) {
    // For optional auth, we don't return errors, just continue without user
    console.warn('⚠️ Optional auth failed:', error);
    next();
  }
};

/**
 * Middleware de vérification de rôle workspace
 */
export const requireWorkspaceAccess = (minRole: 'viewer' | 'member' | 'admin' | 'owner') => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
          timestamp: new Date(),
        });
        return;
      }

      const workspaceId = req.params.workspaceId || req.body.workspaceId;
      if (!workspaceId) {
        res.status(400).json({
          success: false,
          error: 'Workspace ID required',
          timestamp: new Date(),
        });
        return;
      }

      // Check workspace membership (this would integrate with your workspace service)
      const { default: workspaceService } = await import('../services/workspaceService');
      const member = await workspaceService.getWorkspaceMember(workspaceId, req.user.id);

      if (!member) {
        res.status(403).json({
          success: false,
          error: 'Access denied',
          message: 'You are not a member of this workspace',
          timestamp: new Date(),
        });
        return;
      }

      // Check role hierarchy
      const roleHierarchy = ['viewer', 'member', 'admin', 'owner'];
      const userRoleIndex = roleHierarchy.indexOf(member.role);
      const minRoleIndex = roleHierarchy.indexOf(minRole);

      if (userRoleIndex < minRoleIndex) {
        res.status(403).json({
          success: false,
          error: 'Insufficient permissions',
          message: `This action requires ${minRole} role or higher`,
          timestamp: new Date(),
        });
        return;
      }

      // Add workspace member info to request
      req.workspaceMember = {
        workspace_id: workspaceId,
        user_id: req.user.id,
        role: member.role,
        permissions: {
          canEdit: userRoleIndex >= roleHierarchy.indexOf('member'),
          canInvite: userRoleIndex >= roleHierarchy.indexOf('admin'),
          canDelete: userRoleIndex >= roleHierarchy.indexOf('admin'),
          canManageSettings: userRoleIndex >= roleHierarchy.indexOf('owner'),
        },
        joined_at: member.joined_at,
        invited_by: member.invited_by,
      };

      next();
    } catch (error) {
      console.error('❌ Workspace access check error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to verify workspace access',
        timestamp: new Date(),
      });
    }
  };
};

/**
 * Middleware de vérification d'ownership de ressource
 */
export const requireResourceOwnership = (resourceType: 'message' | 'document' | 'task') => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Authentication required',
          timestamp: new Date(),
        });
        return;
      }

      const resourceId =
        req.params.id || req.params.messageId || req.params.documentId || req.params.taskId;
      if (!resourceId) {
        res.status(400).json({
          success: false,
          error: `${resourceType} ID required`,
          timestamp: new Date(),
        });
        return;
      }

      // Check resource ownership based on type
      let isOwner = false;

      switch (resourceType) {
        case 'message':
          const { default: chatService } = await import('../services/chatService');
          const message = await chatService.getMessageById(resourceId);
          isOwner = message?.user_id === req.user.id;
          break;

        case 'document':
          const { default: documentService } = await import('../services/documentService');
          const document = await documentService.getDocumentById(resourceId);
          isOwner = document?.created_by === req.user.id;
          break;

        case 'task':
          const { default: taskService } = await import('../services/taskService');
          const task = await taskService.getTaskById(resourceId);
          isOwner = task?.created_by === req.user.id || task?.assigned_to === req.user.id;
          break;
      }

      if (!isOwner) {
        res.status(403).json({
          success: false,
          error: 'Access denied',
          message: `You don't have permission to modify this ${resourceType}`,
          timestamp: new Date(),
        });
        return;
      }

      next();
    } catch (error) {
      console.error(`❌ Resource ownership check error:`, error);
      res.status(500).json({
        success: false,
        error: `Failed to verify ${resourceType} ownership`,
        timestamp: new Date(),
      });
    }
  };
};
