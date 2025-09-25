import { pgPool, redisClient } from '../config/database';
import {
  CreateDocumentData,
  Document,
  DocumentFilter,
  DocumentOperation,
  UpdateDocumentData,
} from '../types/document';
import { buildPaginatedResponse, PaginatedResponse, PaginationParams } from '../utils/pagination';

class DocumentService {
  // Create a new document
  async createDocument(data: CreateDocumentData): Promise<Document> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        `INSERT INTO documents (workspace_id, title, content, created_by, last_modified_by)
                 VALUES ($1, $2, $3, $4, $4) RETURNING *`,
        [data.workspace_id, data.title, data.content || '', data.created_by]
      );

      const document = result.rows[0];
      await this.cacheDocument(document);

      return document;
    } finally {
      client.release();
    }
  }

  // Get document by ID
  async getDocumentById(documentId: string): Promise<Document | null> {
    // Try cache first
    const cached = await redisClient.get(`document:${documentId}`);
    if (cached) {
      return JSON.parse(cached as string);
    }

    const client = await pgPool.connect();

    try {
      const result = await client.query('SELECT * FROM documents WHERE id = $1', [documentId]);

      if (result.rows.length === 0) {
        return null;
      }

      const document = result.rows[0];
      await this.cacheDocument(document);

      return document;
    } finally {
      client.release();
    }
  }

  // Get all workspace documents (without pagination - for compatibility)
  async getWorkspaceDocuments(workspaceId: string): Promise<Document[]> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        `SELECT *
                 FROM documents
                 WHERE workspace_id = $1
                 ORDER BY updated_at DESC`,
        [workspaceId]
      );

      return result.rows;
    } finally {
      client.release();
    }
  }

  // Get workspace documents with pagination
  async getWorkspaceDocumentsPaginated(
    workspaceId: string,
    paginationParams: PaginationParams,
    filter?: DocumentFilter
  ): Promise<PaginatedResponse<Document>> {
    const client = await pgPool.connect();

    try {
      // Query to count total
      let countQuery = `
                SELECT COUNT(*) as total
                FROM documents d
                         LEFT JOIN users u ON d.created_by = u.id
                WHERE d.workspace_id = $1
            `;

      // Main query for data
      let query = `
                SELECT d.*, u.username as creator_username
                FROM documents d
                         LEFT JOIN users u ON d.created_by = u.id
                WHERE d.workspace_id = $1
            `;

      const values: any[] = [workspaceId];
      const countValues: any[] = [workspaceId];
      let paramCount = 2;

      // Apply filters
      const filterConditions = this.buildDocumentFilterConditions(filter, paramCount);
      if (filterConditions.conditions) {
        query += filterConditions.conditions;
        countQuery += filterConditions.conditions;
        values.push(...filterConditions.values);
        countValues.push(...filterConditions.values);
        paramCount += filterConditions.values.length;
      }

      // Add sorting and pagination to main query
      query += ` ORDER BY d.updated_at DESC
        LIMIT $${paramCount} OFFSET $${paramCount + 1}`;

      values.push(paginationParams.limit, paginationParams.offset);

      // Execute both queries in parallel
      const [countResult, dataResult] = await Promise.all([
        client.query(countQuery, countValues),
        client.query(query, values),
      ]);

      const total = parseInt(countResult.rows[0].total);

      return buildPaginatedResponse(dataResult.rows, total, paginationParams);
    } finally {
      client.release();
    }
  }

  // Update document
  async updateDocument(
    documentId: string,
    userId: string,
    updates: UpdateDocumentData
  ): Promise<Document> {
    const client = await pgPool.connect();

    try {
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      for (const [field, value] of Object.entries(updates)) {
        if (value !== undefined) {
          updateFields.push(`${field} = $${paramCount}`);
          values.push(value);
          paramCount++;
        }
      }

      if (updateFields.length === 0) {
        throw new Error('No fields to update');
      }

      updateFields.push(`last_modified_by = $${paramCount}`);
      updateFields.push(`updated_at = NOW()`);
      values.push(userId, documentId);

      const result = await client.query(
        `UPDATE documents
                 SET ${updateFields.join(', ')}
                 WHERE id = $${paramCount + 1} RETURNING *`,
        values
      );

      const document = result.rows[0];
      await this.cacheDocument(document);

      return document;
    } finally {
      client.release();
    }
  }

  // Delete document
  async deleteDocument(documentId: string, userId: string): Promise<void> {
    const client = await pgPool.connect();

    try {
      await client.query('BEGIN');

      // Delete all operations
      await client.query('DELETE FROM document_operations WHERE document_id = $1', [documentId]);

      // Delete document
      await client.query('DELETE FROM documents WHERE id = $1', [documentId]);

      await client.query('COMMIT');

      // Remove from cache
      await redisClient.del(`document:${documentId}`);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Record OT operation
  async recordOperation(
    operation: Omit<DocumentOperation, 'id' | 'timestamp'>
  ): Promise<DocumentOperation> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        `INSERT INTO document_operations (document_id, user_id, operation_type, position, content, length,
                                                  version)
                 VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [
          operation.document_id,
          operation.user_id,
          operation.operation_type,
          operation.position,
          operation.content,
          operation.length,
          operation.version,
        ]
      );

      return result.rows[0];
    } finally {
      client.release();
    }
  }

  // Get document operations
  async getDocumentOperations(
    documentId: string,
    fromVersion: number = 0
  ): Promise<DocumentOperation[]> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        `SELECT *
                 FROM document_operations
                 WHERE document_id = $1
                   AND version > $2
                 ORDER BY version ASC`,
        [documentId, fromVersion]
      );

      return result.rows;
    } finally {
      client.release();
    }
  }

  // Apply OT operation
  async applyOperation(documentId: string, operation: DocumentOperation): Promise<Document> {
    const client = await pgPool.connect();

    try {
      await client.query('BEGIN');

      // Record operation
      await this.recordOperation(operation);

      // Update document version
      const result = await client.query(
        `UPDATE documents
                 SET version = $1,
                     updated_at = NOW()
                 WHERE id = $2 RETURNING *`,
        [operation.version, documentId]
      );

      await client.query('COMMIT');

      const document = result.rows[0];
      await this.cacheDocument(document);

      return document;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Check document permissions
  async checkDocumentAccess(documentId: string, userId: string): Promise<boolean> {
    const client = await pgPool.connect();

    try {
      const result = await client.query(
        `SELECT d.workspace_id, wm.user_id
                 FROM documents d
                          JOIN workspace_members wm ON d.workspace_id = wm.workspace_id
                 WHERE d.id = $1
                   AND wm.user_id = $2`,
        [documentId, userId]
      );

      return result.rows.length > 0;
    } finally {
      client.release();
    }
  }

  // Utility method to build document filter conditions
  private buildDocumentFilterConditions(filter?: DocumentFilter, startParamCount: number = 2) {
    let conditions = '';
    const values: any[] = [];
    let paramCount = startParamCount;

    if (filter?.created_by) {
      conditions += ` AND d.created_by = $${paramCount}`;
      values.push(filter.created_by);
      paramCount++;
    }

    if (filter?.search) {
      conditions += ` AND (d.title ILIKE $${paramCount} OR d.content ILIKE $${paramCount})`;
      values.push(`%${filter.search}%`);
      paramCount++;
    }

    if (filter?.created_from) {
      conditions += ` AND d.created_at >= $${paramCount}`;
      values.push(filter.created_from);
      paramCount++;
    }

    if (filter?.created_to) {
      conditions += ` AND d.created_at <= $${paramCount}`;
      values.push(filter.created_to);
      paramCount++;
    }

    if (filter?.updated_from) {
      conditions += ` AND d.updated_at >= $${paramCount}`;
      values.push(filter.updated_from);
      paramCount++;
    }

    if (filter?.updated_to) {
      conditions += ` AND d.updated_at <= $${paramCount}`;
      values.push(filter.updated_to);
      paramCount++;
    }

    return { conditions, values };
  }

  // Cache management
  private async cacheDocument(document: Document): Promise<void> {
    try {
      await redisClient.setex(`document:${document.id}`, 3600, JSON.stringify(document));
    } catch (error) {
      console.warn('Failed to cache document:', error);
    }
  }
}

export default new DocumentService();
