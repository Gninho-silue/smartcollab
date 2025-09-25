import { Request } from 'express';

// Interface pour les paramètres de pagination
export interface PaginationParams {
  page: number;
  limit: number;
  offset: number;
}

// Interface pour la réponse paginée
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Configuration par défaut de la pagination
export const DEFAULT_PAGINATION = {
  page: 1,
  limit: 20,
  maxLimit: 100,
};

/**
 * Extrait les paramètres de pagination depuis la requête
 */
export function extractPaginationParams(req: Request): PaginationParams {
  const page = Math.max(1, parseInt(req.query.page as string) || DEFAULT_PAGINATION.page);
  const limit = Math.min(
    parseInt(req.query.limit as string) || DEFAULT_PAGINATION.limit,
    DEFAULT_PAGINATION.maxLimit
  );
  const offset = (page - 1) * limit;

  return { page, limit, offset };
}

/**
 * Construit une réponse paginée
 */
export function buildPaginatedResponse<T>(
  data: T[],
  total: number,
  paginationParams: PaginationParams
): PaginatedResponse<T> {
  const { page, limit } = paginationParams;
  const totalPages = Math.ceil(total / limit);

  return {
    data,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    },
  };
}

/**
 * Génère les métadonnées de pagination pour les requêtes SQL
 */
export function getPaginationSQL(paginationParams: PaginationParams): string {
  return `LIMIT ${paginationParams.limit} OFFSET ${paginationParams.offset}`;
}

/**
 * Valide les paramètres de pagination
 */
export function validatePaginationParams(
  page?: string,
  limit?: string
): { page: number; limit: number } {
  const pageNum = Math.max(1, parseInt(page || '1'));
  const limitNum = Math.min(Math.max(1, parseInt(limit || '20')), DEFAULT_PAGINATION.maxLimit);

  return { page: pageNum, limit: limitNum };
}
