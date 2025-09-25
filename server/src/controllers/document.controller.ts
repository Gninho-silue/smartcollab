import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
import documentService from '../services/documentService';
import workspaceService from '../services/workspaceService';
import { extractPaginationParams } from '../utils/pagination';
import loggerService from '../services/loggerService';

export class DocumentController {
  // Create a new document
  static async createDocument(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { title, content, workspace_id } = req.body;

      if (!title || !workspace_id) {
        res.status(400).json({
          success: false,
          error: 'Title and workspace_id are required',
          timestamp: new Date(),
        });
        return;
      }

      // Check workspace access
      const member = await workspaceService.getWorkspaceMember(workspace_id, req.user.id);
      if (!member) {
        res.status(403).json({
          success: false,
          error: 'Access denied to workspace',
          timestamp: new Date(),
        });
        return;
      }

      const document = await documentService.createDocument({
        title,
        content,
        workspace_id,
        created_by: req.user.id,
      });

      res.status(201).json({
        success: true,
        data: { document },
        message: 'Document created successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'POST',
        url: '/api/documents',
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to create document',
        timestamp: new Date(),
      });
    }
  }

  // Get document by ID
  static async getDocumentById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { documentId } = req.params;

      // Check document access
      const hasAccess = await documentService.checkDocumentAccess(documentId, req.user.id);
      if (!hasAccess) {
        res.status(403).json({
          success: false,
          error: 'Access denied to document',
          timestamp: new Date(),
        });
        return;
      }

      const document = await documentService.getDocumentById(documentId);

      if (!document) {
        res.status(404).json({
          success: false,
          error: 'Document not found',
          timestamp: new Date(),
        });
        return;
      }

      res.json({
        success: true,
        data: { document },
        timestamp: new Date(),
      });
    } catch (error) {
      loggerService.logError(error as any, {
        method: 'GET',
        url: `/api/documents/${req.params.documentId}`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get document',
        timestamp: new Date(),
      });
    }
  }

  // Get all workspace documents
  static async getWorkspaceDocuments(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { workspaceId } = req.params;

      // Check workspace access
      const member = await workspaceService.getWorkspaceMember(workspaceId, req.user.id);
      if (!member) {
        res.status(403).json({
          success: false,
          error: 'Access denied to workspace',
          timestamp: new Date(),
        });
        return;
      }

      const documents = await documentService.getWorkspaceDocuments(workspaceId);

      res.json({
        success: true,
        data: { documents },
        timestamp: new Date(),
      });
    } catch (error) {
      loggerService.logError(error as any, {
        method: 'GET',
        url: `/api/documents/workspace/${req.params.workspaceId}`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get workspace documents',
        timestamp: new Date(),
      });
    }
  }

  // Update document
  static async updateDocument(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { documentId } = req.params;
      const updates = req.body;

      // Check document access
      const hasAccess = await documentService.checkDocumentAccess(documentId, req.user.id);
      if (!hasAccess) {
        res.status(403).json({
          success: false,
          error: 'Access denied to document',
          timestamp: new Date(),
        });
        return;
      }

      const document = await documentService.updateDocument(documentId, req.user.id, updates);

      res.json({
        success: true,
        data: { document },
        message: 'Document updated successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'PUT',
        url: `/api/documents/${req.params.documentId}`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to update document',
        timestamp: new Date(),
      });
    }
  }

  // Delete document
  static async deleteDocument(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { documentId } = req.params;

      // Check document access
      const hasAccess = await documentService.checkDocumentAccess(documentId, req.user.id);
      if (!hasAccess) {
        res.status(403).json({
          success: false,
          error: 'Access denied to document',
          timestamp: new Date(),
        });
        return;
      }

      await documentService.deleteDocument(documentId, req.user.id);

      res.json({
        success: true,
        message: 'Document deleted successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'DELETE',
        url: `/api/documents/${req.params.documentId}`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to delete document',
        timestamp: new Date(),
      });
    }
  }

  // Apply OT operation
  static async applyOperation(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { documentId } = req.params;
      const operation = req.body;

      // Check document access
      const hasAccess = await documentService.checkDocumentAccess(documentId, req.user.id);
      if (!hasAccess) {
        res.status(403).json({
          success: false,
          error: 'Access denied to document',
          timestamp: new Date(),
        });
        return;
      }

      const document = await documentService.applyOperation(documentId, {
        ...operation,
        user_id: req.user.id,
        document_id: documentId,
      });

      res.json({
        success: true,
        data: { document, operation },
        message: 'Operation applied successfully',
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'POST',
        url: `/api/documents/${req.params.documentId}/operations`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to apply operation',
        timestamp: new Date(),
      });
    }
  }

  // Get document operations
  static async getDocumentOperations(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { documentId } = req.params;
      const { fromVersion = 0 } = req.query;

      // Check document access
      const hasAccess = await documentService.checkDocumentAccess(documentId, req.user.id);
      if (!hasAccess) {
        res.status(403).json({
          success: false,
          error: 'Access denied to document',
          timestamp: new Date(),
        });
        return;
      }

      const operations = await documentService.getDocumentOperations(
        documentId,
        Number(fromVersion)
      );

      res.json({
        success: true,
        data: { operations },
        timestamp: new Date(),
      });
    } catch (error) {
      loggerService.logError(error as any, {
        method: 'GET',
        url: `/api/documents/${req.params.documentId}/operations`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get document operations',
        timestamp: new Date(),
      });
    }
  }

  // 🚀 NEW METHODS WITH PAGINATION

  // Get workspace documents with pagination
  static async getWorkspaceDocumentsPaginated(
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          error: 'Not authenticated',
          timestamp: new Date(),
        });
        return;
      }

      const { workspaceId } = req.params;
      const { created_by, search, created_from, created_to, updated_from, updated_to } = req.query;

      // Extract pagination parameters
      const paginationParams = extractPaginationParams(req);

      // Check workspace access
      const member = await workspaceService.getWorkspaceMember(workspaceId, req.user.id);
      if (!member) {
        res.status(403).json({
          success: false,
          error: 'Access denied to workspace',
          timestamp: new Date(),
        });
        return;
      }

      // Build filter
      const filter = {
        created_by: created_by as string,
        search: search as string,
        created_from: created_from ? new Date(created_from as string) : undefined,
        created_to: created_to ? new Date(created_to as string) : undefined,
        updated_from: updated_from ? new Date(updated_from as string) : undefined,
        updated_to: updated_to ? new Date(updated_to as string) : undefined,
      };

      const result = await documentService.getWorkspaceDocumentsPaginated(
        workspaceId,
        paginationParams,
        filter
      );

      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
        timestamp: new Date(),
      });
    } catch (error) {
      loggerService.logError(error as any, {
        method: 'GET',
        url: `/api/documents/workspace/${req.params.workspaceId}/paginated`,
        userId: req.user?.id,
      });
      res.status(500).json({
        success: false,
        error: 'Failed to get workspace documents',
        timestamp: new Date(),
      });
    }
  }
}
