import { Request, Response } from 'express';
import fileService from '../services/fileService';
import { CreateFileData } from '../types/chat';
import multer from 'multer';
import * as path from 'path';
import loggerService from '../services/loggerService';

// Configuration de Multer pour l'upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/temp');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
});

export class FileController {
  // Obtenir le middleware d'upload
  static getUploadMiddleware() {
    return upload.single('file');
  }

  // Upload d'un fichier
  static async uploadFile(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.id;
      const { message_id } = req.body;

      if (!message_id) {
        res.status(400).json({
          success: false,
          error: 'message_id is required',
        });
        return;
      }

      if (!req.file) {
        res.status(400).json({
          success: false,
          error: 'No file provided',
        });
        return;
      }

      // Valider le fichier
      const validation = fileService.validateFile(req.file);
      if (!validation.valid) {
        res.status(400).json({
          success: false,
          error: validation.error,
        });
        return;
      }

      // Sauvegarder le fichier
      const filename = await fileService.saveFile(req.file, message_id);

      // Créer l'entrée en base
      const fileData: CreateFileData = {
        message_id,
        filename,
        original_name: req.file.originalname,
        file_path: `uploads/chat/${filename}`,
        file_size: req.file.size,
        mime_type: req.file.mimetype,
        thumbnail_path: undefined,
        is_image: req.file.mimetype.startsWith('image/'),
      };

      const chatFile = await fileService.addFileToMessage(userId, fileData);

      res.status(201).json({
        success: true,
        data: chatFile,
        message: 'File uploaded successfully',
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'POST',
        url: '/api/files/upload',
        userId: (req as any).user?.id,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error while uploading file',
      });
    }
  }

  // Obtenir les fichiers d'un message
  static async getMessageFiles(req: Request, res: Response): Promise<void> {
    try {
      const { messageId } = req.params;

      if (!messageId) {
        res.status(400).json({
          success: false,
          error: 'messageId is required',
        });
        return;
      }

      const files = await fileService.getMessageFiles(messageId);

      res.json({
        success: true,
        data: {
          files,
          total: files.length,
        },
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/files/message/${req.params.messageId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error while getting message files',
      });
    }
  }

  // Obtenir un fichier par son ID
  static async getFileById(req: Request, res: Response): Promise<void> {
    try {
      const { fileId } = req.params;

      if (!fileId) {
        res.status(400).json({
          success: false,
          error: 'fileId is required',
        });
        return;
      }

      const file = await fileService.getFileById(fileId);

      if (!file) {
        res.status(404).json({
          success: false,
          error: 'File not found',
        });
        return;
      }

      res.json({
        success: true,
        data: file,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, { method: 'GET', url: `/api/files/${req.params.fileId}` });
      res.status(500).json({
        success: false,
        error: error.message || 'Error while getting file by ID',
      });
    }
  }

  // Télécharger un fichier
  static async downloadFile(req: Request, res: Response): Promise<void> {
    try {
      const { fileId } = req.params;

      if (!fileId) {
        res.status(400).json({
          success: false,
          error: 'fileId is required',
        });
        return;
      }

      const file = await fileService.getFileById(fileId);

      if (!file) {
        res.status(404).json({
          success: false,
          error: 'File not found',
        });
        return;
      }

      // Vérifier que le fichier existe physiquement
      const filePath = path.join(process.cwd(), file.file_path);

      res.download(filePath, file.original_name, err => {
        if (err) {
          loggerService.logError(err, {
            method: 'GET',
            url: `/api/files/download/${req.params.fileId}`,
          });
          res.status(500).json({
            success: false,
            error: 'Error while downloading file',
          });
        }
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/files/download/${req.params.fileId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error while downloading file',
      });
    }
  }

  // Supprimer un fichier
  static async deleteFile(req: Request, res: Response): Promise<void> {
    try {
      const userId = (req as any).user.id;
      const { fileId } = req.params;

      if (!fileId) {
        res.status(400).json({
          success: false,
          error: 'fileId is required',
        });
        return;
      }

      const deleted = await fileService.deleteFile(fileId, userId);

      if (!deleted) {
        res.status(404).json({
          success: false,
          error: 'File not found or access denied',
        });
        return;
      }

      res.json({
        success: true,
        message: 'File deleted successfully',
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'DELETE',
        url: `/api/files/${req.params.fileId}`,
        userId: (req as any).user?.id,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error while deleting file',
      });
    }
  }

  // Obtenir les statistiques des fichiers pour un workspace
  static async getWorkspaceFileStats(req: Request, res: Response): Promise<void> {
    try {
      const { workspaceId } = req.params;

      if (!workspaceId) {
        res.status(400).json({
          success: false,
          error: 'workspaceId is required',
        });
        return;
      }

      const stats = await fileService.getWorkspaceFileStats(workspaceId);

      res.json({
        success: true,
        data: stats,
        timestamp: new Date(),
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'GET',
        url: `/api/files/stats/${req.params.workspaceId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error while getting file stats',
      });
    }
  }

  // Nettoyer les fichiers orphelins
  static async cleanupOrphanedFiles(req: Request, res: Response): Promise<void> {
    try {
      const { workspaceId } = req.params;

      if (!workspaceId) {
        res.status(400).json({
          success: false,
          error: 'workspaceId is required',
        });
        return;
      }

      const result = await fileService.cleanupOrphanedFiles();

      res.json({
        success: true,
        data: result,
        message: 'Orphaned files cleanup completed',
      });
    } catch (error: any) {
      loggerService.logError(error, {
        method: 'POST',
        url: `/api/files/cleanup/${req.params.workspaceId}`,
      });
      res.status(500).json({
        success: false,
        error: error.message || 'Error while cleaning up orphaned files',
      });
    }
  }
}
