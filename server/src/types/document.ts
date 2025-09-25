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
  updated_at: Date;
}

export interface DocumentOperation {
  id: number;
  document_id: string;
  user_id: string;
  operation_type: 'insert' | 'delete' | 'update';
  position: number;
  content?: string;
  length?: number;
  version: number;
  timestamp: Date;
}

export interface CreateDocumentData {
  title: string;
  content?: string;
  workspace_id: string;
  created_by: string;
}

export interface UpdateDocumentData {
  title?: string;
  content?: string;
  content_state?: any;
}

export interface DocumentFilter {
  workspace_id?: string;
  created_by?: string;
  search?: string;
  created_from?: Date;
  created_to?: Date;
  updated_from?: Date;
  updated_to?: Date;
}
