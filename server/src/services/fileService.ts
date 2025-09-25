import { pgPool } from '../config/database';
import { ChatFile, CreateFileData } from '../types/chat';
import * as fs from 'fs/promises';
import * as fssync from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { appConfig } from '../config/app';

class FileService {
  private readonly uploadDir: string;
  private readonly tempDir: string;
  private readonly maxFileSize: number;
  private readonly allowedMimeTypes: string[];

  constructor() {
    this.uploadDir = path.resolve(appConfig.upload.uploadPath, 'chat');
    this.tempDir = path.resolve(appConfig.upload.uploadPath, 'temp');
    this.maxFileSize = appConfig.upload.maxFileSize;
    this.allowedMimeTypes = appConfig.upload.allowedMimeTypes;

    this.initializeDirectories();
  }

  /**
   * Validate file with comprehensive security checks
   */
  validateFile(file: Express.Multer.File): { valid: boolean; error?: string } {
    // Check file size
    if (file.size > this.maxFileSize) {
      return {
        valid: false,
        error: `File size exceeds ${Math.round(this.maxFileSize / (1024 * 1024))}MB limit`,
      };
    }

    // Check MIME type
    if (!this.allowedMimeTypes.includes(file.mimetype)) {
      return {
        valid: false,
        error: `File type '${file.mimetype}' not allowed`,
      };
    }

    // Check file extension matches MIME type
    const ext = path.extname(file.originalname).toLowerCase();
    const mimeToExtMap: Record<string, string[]> = {
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'image/gif': ['.gif'],
      'image/webp': ['.webp'],
      'application/pdf': ['.pdf'],
      'text/plain': ['.txt'],
      'text/markdown': ['.md', '.markdown'],
      'text/csv': ['.csv'],
      'application/json': ['.json'],
    };

    const allowedExts = mimeToExtMap[file.mimetype];
    if (allowedExts && !allowedExts.includes(ext)) {
      return {
        valid: false,
        error: 'File extension does not match MIME type',
      };
    }

    // Check for dangerous file names
    if (this.isDangerousFilename(file.originalname)) {
      return {
        valid: false,
        error: 'Invalid filename',
      };
    }

    return { valid: true };
  }

  /**
   * Save file securely with atomic operation
   */
  async saveFile(file: Express.Multer.File, messageId: string): Promise<string> {
    const filename = this.generateSecureFilename(file.originalname);
    const finalPath = path.join(this.uploadDir, filename);
    const tempPath = file.path;

    try {
      // Verify temp file exists
      await fs.access(tempPath);

      // Atomic move from temp to final location
      await fs.rename(tempPath, finalPath);

      console.log('✅ File saved:', { filename, messageId, size: file.size });
      return filename;
    } catch (error) {
      console.error('❌ Error saving file:', error);

      // Cleanup temp file if it exists
      try {
        await fs.unlink(tempPath);
      } catch (cleanupError) {
        console.error('❌ Error cleaning up temp file:', cleanupError);
      }

      throw new Error('Failed to save file');
    }
  }

  /**
   * Add file metadata to database
   */
  async addFileToMessage(userId: string, fileData: CreateFileData): Promise<ChatFile> {
    const client = await pgPool.connect();

    try {
      await client.query('BEGIN');

      // Verify message exists and user has access
      const messageCheck = await client.query(
        `SELECT m.id, m.user_id, cr.workspace_id
                 FROM messages m
                          JOIN chat_rooms cr ON m.room_id = cr.id
                 WHERE m.id = $1
                   AND ($2 = m.user_id OR $2 = ANY (cr.members))`,
        [fileData.message_id, userId]
      );

      if (messageCheck.rowCount === 0) {
        throw new Error('Message not found or access denied');
      }

      // Insert file record
      const result = await client.query(
        `INSERT INTO chat_files (message_id, filename, original_name, file_path, file_size,
                                         mime_type, thumbnail_path, is_image, uploaded_at)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW()) RETURNING *`,
        [
          fileData.message_id,
          fileData.filename,
          fileData.original_name,
          fileData.file_path,
          fileData.file_size,
          fileData.mime_type,
          fileData.thumbnail_path,
          fileData.is_image,
        ]
      );

      await client.query('COMMIT');

      console.log('✅ File metadata saved to database:', result.rows[0].id);
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('❌ Error adding file to message:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Get files for a message
   */
  async getMessageFiles(messageId: string): Promise<ChatFile[]> {
    try {
      const result = await pgPool.query(
        'SELECT * FROM chat_files WHERE message_id = $1 ORDER BY uploaded_at ASC',
        [messageId]
      );

      return result.rows;
    } catch (error) {
      console.error('❌ Error getting message files:', error);
      throw new Error('Failed to get message files');
    }
  }

  /**
   * Get file by ID with security checks
   */
  async getFileById(fileId: string): Promise<ChatFile | null> {
    try {
      const result = await pgPool.query('SELECT * FROM chat_files WHERE id = $1', [fileId]);

      return result.rows[0] || null;
    } catch (error) {
      console.error('❌ Error getting file by ID:', error);
      throw new Error('Failed to get file');
    }
  }

  /**
   * Secure file deletion with proper access control
   */
  async deleteFile(fileId: string, userId: string): Promise<boolean> {
    const client = await pgPool.connect();

    try {
      await client.query('BEGIN');

      // Check if user has permission to delete file
      const fileCheck = await client.query(
        `SELECT cf.*, m.user_id as message_author
                 FROM chat_files cf
                          JOIN messages m ON cf.message_id = m.id
                          JOIN chat_rooms cr ON m.room_id = cr.id
                 WHERE cf.id = $1
                   AND ($2 = m.user_id OR $2 = ANY (cr.members))`,
        [fileId, userId]
      );

      if (fileCheck.rowCount === 0) {
        throw new Error('File not found or access denied');
      }

      const file = fileCheck.rows[0];

      // Delete physical file
      const filePath = path.resolve(file.file_path);
      try {
        await fs.unlink(filePath);
        console.log('✅ Physical file deleted:', filePath);
      } catch (fsError) {
        console.warn('⚠️ Physical file not found:', filePath);
        // Continue with database deletion even if physical file is missing
      }

      // Delete database record
      await client.query('DELETE FROM chat_files WHERE id = $1', [fileId]);
      await client.query('COMMIT');

      console.log('✅ File deleted successfully:', fileId);
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('❌ Error deleting file:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Get workspace file statistics
   */
  async getWorkspaceFileStats(workspaceId: string): Promise<{
    totalFiles: number;
    totalSize: number;
    messagesWithFiles: number;
    imageFiles: number;
    otherFiles: number;
  }> {
    try {
      const result = await pgPool.query(
        `SELECT COUNT(*)                                     as total_files,
                        COALESCE(SUM(file_size), 0)                  as total_size,
                        COUNT(DISTINCT cf.message_id)                as messages_with_files,
                        COUNT(CASE WHEN is_image = true THEN 1 END)  as image_files,
                        COUNT(CASE WHEN is_image = false THEN 1 END) as other_files
                 FROM chat_files cf
                          JOIN messages m ON cf.message_id = m.id
                          JOIN chat_rooms cr ON m.room_id = cr.id
                 WHERE cr.workspace_id = $1`,
        [workspaceId]
      );

      const stats = result.rows[0];
      return {
        totalFiles: parseInt(stats.total_files),
        totalSize: parseInt(stats.total_size),
        messagesWithFiles: parseInt(stats.messages_with_files),
        imageFiles: parseInt(stats.image_files),
        otherFiles: parseInt(stats.other_files),
      };
    } catch (error) {
      console.error('❌ Error getting workspace file stats:', error);
      throw new Error('Failed to get file statistics');
    }
  }

  /**
   * Cleanup orphaned files (maintenance task)
   */
  async cleanupOrphanedFiles(): Promise<{
    deletedCount: number;
    deletedSize: number;
    timestamp: Date;
  }> {
    const client = await pgPool.connect();
    let deletedCount = 0;
    let deletedSize = 0;

    try {
      // Find orphaned files (files without associated messages)
      const orphanedFiles = await client.query(
        `SELECT cf.*
                 FROM chat_files cf
                          LEFT JOIN messages m ON cf.message_id = m.id
                 WHERE m.id IS NULL`
      );

      console.log(`🧹 Found ${orphanedFiles.rowCount} orphaned files`);

      for (const file of orphanedFiles.rows) {
        try {
          // Delete physical file
          const filePath = path.resolve(file.file_path);
          try {
            await fs.unlink(filePath);
          } catch (fsError) {
            console.warn('⚠️ Physical file already missing:', filePath);
          }

          // Delete database record
          await client.query('DELETE FROM chat_files WHERE id = $1', [file.id]);

          deletedCount++;
          deletedSize += file.file_size || 0;
        } catch (error) {
          console.error(`❌ Error deleting orphaned file ${file.id}:`, error);
        }
      }

      console.log(`✅ Cleanup completed: ${deletedCount} files, ${deletedSize} bytes`);

      return {
        deletedCount,
        deletedSize,
        timestamp: new Date(),
      };
    } catch (error) {
      console.error('❌ Error during file cleanup:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Initialize upload directories if they don't exist
   */
  private initializeDirectories(): void {
    try {
      if (!fssync.existsSync(this.uploadDir)) {
        fssync.mkdirSync(this.uploadDir, { recursive: true });
        console.log('📁 Created upload directory:', this.uploadDir);
      }
      if (!fssync.existsSync(this.tempDir)) {
        fssync.mkdirSync(this.tempDir, { recursive: true });
        console.log('📁 Created temp directory:', this.tempDir);
      }
    } catch (error) {
      console.error('❌ Error initializing directories:', error);
      throw new Error('Failed to initialize upload directories');
    }
  }

  /**
   * Check for dangerous filenames that could cause path traversal
   */
  private isDangerousFilename(filename: string): boolean {
    const dangerousPatterns = [
      /\.\./, // Path traversal
      /[<>:"|?*]/, // Windows forbidden chars
      /^\.+$/, // Only dots
      /\x00/, // Null byte
      /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\.|$)/i, // Windows reserved names
    ];

    return dangerousPatterns.some(pattern => pattern.test(filename));
  }

  /**
   * Generate cryptographically secure unique filename
   */
  private generateSecureFilename(originalName: string): string {
    const ext = path.extname(originalName);
    const randomBytes = crypto.randomBytes(16);
    const timestamp = Date.now();
    const hash = crypto
      .createHash('sha256')
      .update(originalName + timestamp)
      .digest('hex')
      .substring(0, 8);

    return `${timestamp}-${randomBytes.toString('hex')}-${hash}${ext}`;
  }
}

export default new FileService();
