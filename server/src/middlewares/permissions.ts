import { NextFunction, Response } from 'express';
import { AuthenticatedRequest } from '../types';
import workspaceService from '../services/workspaceService';

// Types de permissions
export enum Permission {
  READ = 'read',
  WRITE = 'write',
  DELETE = 'delete',
  MANAGE_MEMBERS = 'manage_members',
  MANAGE_SETTINGS = 'manage_settings',
  INVITE = 'invite',
  ADMIN = 'admin',
}

// Interface pour les permissions requises
export interface RequiredPermissions {
  permissions?: Permission[];
  role?: string;
  ownerOnly?: boolean;
  adminOrOwner?: boolean;
}

// Middleware principal de vérification des permissions
export const requirePermissions = (required: RequiredPermissions) => {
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

      // Récupérer les informations du membre
      const member = await workspaceService.getWorkspaceMember(workspaceId, req.user.id);

      if (!member) {
        res.status(403).json({
          success: false,
          error: 'Access denied to workspace',
          timestamp: new Date(),
        });
        return;
      }

      // Vérifier les permissions spécifiques
      if (required.permissions) {
        const hasPermission = required.permissions.every(permission => {
          switch (permission) {
            case Permission.READ:
              return true; // Tous les membres peuvent lire
            case Permission.WRITE:
              return member.permissions.canEdit;
            case Permission.DELETE:
              return member.permissions.canDelete;
            case Permission.MANAGE_MEMBERS:
              return member.permissions.canInvite;
            case Permission.MANAGE_SETTINGS:
              return member.permissions.canManageSettings;
            case Permission.INVITE:
              return member.permissions.canInvite;
            case Permission.ADMIN:
              return ['admin', 'owner'].includes(member.role);
            default:
              return false;
          }
        });

        if (!hasPermission) {
          res.status(403).json({
            success: false,
            error: 'Insufficient permissions',
            required: required.permissions,
            current: member.permissions,
            timestamp: new Date(),
          });
          return;
        }
      }

      // Vérifier les rôles spécifiques
      if (required.role && member.role !== required.role && member.role !== 'owner') {
        res.status(403).json({
          success: false,
          error: `Role '${required.role}' required`,
          current: member.role,
          timestamp: new Date(),
        });
        return;
      }

      // Vérifier si owner seulement
      if (required.ownerOnly && member.role !== 'owner') {
        res.status(403).json({
          success: false,
          error: 'Workspace owner access required',
          current: member.role,
          timestamp: new Date(),
        });
        return;
      }

      // Vérifier si admin ou owner
      if (required.adminOrOwner && !['admin', 'owner'].includes(member.role)) {
        res.status(403).json({
          success: false,
          error: 'Admin or owner access required',
          current: member.role,
          timestamp: new Date(),
        });
        return;
      }

      // Ajouter les informations du membre à la requête pour utilisation ultérieure
      req.workspaceMember = member;

      next();
    } catch (error) {
      console.error('Permission check error:', error);
      res.status(500).json({
        success: false,
        error: 'Permission check failed',
        timestamp: new Date(),
      });
    }
  };
};

// Middlewares spécialisés pour des cas d'usage courants
export const requireWorkspaceRead = requirePermissions({ permissions: [Permission.READ] });
export const requireWorkspaceWrite = requirePermissions({ permissions: [Permission.WRITE] });
export const requireWorkspaceDelete = requirePermissions({ permissions: [Permission.DELETE] });
export const requireMemberManagement = requirePermissions({
  permissions: [Permission.MANAGE_MEMBERS],
});
export const requireSettingsManagement = requirePermissions({
  permissions: [Permission.MANAGE_SETTINGS],
});
export const requireInvitePermission = requirePermissions({ permissions: [Permission.INVITE] });
export const requireAdminAccess = requirePermissions({ adminOrOwner: true });
export const requireOwnerAccess = requirePermissions({ ownerOnly: true });

// Middleware pour vérifier l'accès au workspace (basique)
export const requireWorkspaceAccess = requirePermissions({ permissions: [Permission.READ] });

// Middleware pour vérifier les permissions personnalisées
export const requireCustomPermissions = (permissions: Permission[]) =>
  requirePermissions({ permissions });

// Middleware pour vérifier les rôles spécifiques
export const requireRole = (role: string) => requirePermissions({ role });

// Middleware pour vérifier les permissions multiples (AU MOINS une)
export const requireAnyPermission = (permissions: Permission[]) => {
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

      const member = await workspaceService.getWorkspaceMember(workspaceId, req.user.id);

      if (!member) {
        res.status(403).json({
          success: false,
          error: 'Access denied to workspace',
          timestamp: new Date(),
        });
        return;
      }

      // Vérifier si l'utilisateur a AU MOINS une des permissions requises
      const hasAnyPermission = permissions.some(permission => {
        switch (permission) {
          case Permission.READ:
            return true;
          case Permission.WRITE:
            return member.permissions.canEdit;
          case Permission.DELETE:
            return member.permissions.canDelete;
          case Permission.MANAGE_MEMBERS:
            return member.permissions.canInvite;
          case Permission.MANAGE_SETTINGS:
            return member.permissions.canManageSettings;
          case Permission.INVITE:
            return member.permissions.canInvite;
          case Permission.ADMIN:
            return ['admin', 'owner'].includes(member.role);
          default:
            return false;
        }
      });

      if (!hasAnyPermission) {
        res.status(403).json({
          success: false,
          error: 'Insufficient permissions',
          required: permissions,
          current: member.permissions,
          timestamp: new Date(),
        });
        return;
      }

      req.workspaceMember = member;
      next();
    } catch (error) {
      console.error('Permission check error:', error);
      res.status(500).json({
        success: false,
        error: 'Permission check failed',
        timestamp: new Date(),
      });
    }
  };
};

// Middleware pour vérifier les permissions de workspace spécifique
export const requireWorkspacePermission = (permission: Permission) => {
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

      const member = await workspaceService.getWorkspaceMember(workspaceId, req.user.id);

      if (!member) {
        res.status(403).json({
          success: false,
          error: 'Access denied to workspace',
          timestamp: new Date(),
        });
        return;
      }

      let hasPermission = false;

      switch (permission) {
        case Permission.READ:
          hasPermission = true;
          break;
        case Permission.WRITE:
          hasPermission = member.permissions.canEdit;
          break;
        case Permission.DELETE:
          hasPermission = member.permissions.canDelete;
          break;
        case Permission.MANAGE_MEMBERS:
          hasPermission = member.permissions.canInvite;
          break;
        case Permission.MANAGE_SETTINGS:
          hasPermission = member.permissions.canManageSettings;
          break;
        case Permission.INVITE:
          hasPermission = member.permissions.canInvite;
          break;
        case Permission.ADMIN:
          hasPermission = ['admin', 'owner'].includes(member.role);
          break;
      }

      if (!hasPermission) {
        res.status(403).json({
          success: false,
          error: `Permission '${permission}' required`,
          current: member.permissions,
          timestamp: new Date(),
        });
        return;
      }

      req.workspaceMember = member;
      next();
    } catch (error) {
      console.error('Permission check error:', error);
      res.status(500).json({
        success: false,
        error: 'Permission check failed',
        timestamp: new Date(),
      });
    }
  };
};
