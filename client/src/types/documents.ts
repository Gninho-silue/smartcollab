// Types pour les documents
export interface Document {
  id: string;
  workspace_id: string;
  title: string;
  content: string;
  content_state: any; // État OT
  version: number;
  created_by: string;
  last_modified_by: string;
  created_at: Date;
  last_modified_at: Date;
  updated_at: Date;
}

export interface CreateDocumentData {
  title: string;
  content?: string;
  workspace_id: string;
}

export interface UpdateDocumentData {
  title?: string;
  content?: string;
  content_state?: any;
  workspace_id?: string;
}

export interface CursorData {
  userId: string;
  username: string;
  position: { x: number; y: number };
  color?: string;
}

export interface DocumentOperation {
  type: 'insert' | 'delete' | 'retain';
  position: number;
  content?: string;
  length?: number;
  userId: string;
  timestamp: number;
}
