import { NextFunction, Request, Response } from 'express';
import { ValidationError as JoiValidationError } from 'joi';
import loggerService from '../services/loggerService';
import { AuthenticatedRequest } from '../types';

// Custom error classes
export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;
  public code?: string;
  public details?: any;

  constructor(message: string, statusCode: number = 500, code?: string, details?: any) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.code = code;
    this.details = details;

    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: any) {
    super(message, 400, 'VALIDATION_ERROR', details);
  }
}

export class AuthenticationError extends AppError {
  constructor(message: string = 'Authentication required') {
    super(message, 401, 'AUTHENTICATION_ERROR');
  }
}

export class AuthorizationError extends AppError {
  constructor(message: string = 'Insufficient permissions') {
    super(message, 403, 'AUTHORIZATION_ERROR');
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, 404, 'NOT_FOUND_ERROR');
  }
}

export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409, 'CONFLICT_ERROR');
  }
}

export class RateLimitError extends AppError {
  constructor(message: string = 'Too many requests') {
    super(message, 429, 'RATE_LIMIT_ERROR');
  }
}

export class DatabaseError extends AppError {
  constructor(message: string, originalError?: Error) {
    super(message, 500, 'DATABASE_ERROR');
    if (originalError) {
      this.stack = originalError.stack;
    }
  }
}

export class ExternalServiceError extends AppError {
  constructor(service: string, message: string) {
    super(`${service} service error: ${message}`, 503, 'EXTERNAL_SERVICE_ERROR');
  }
}

// Request ID generator
export const generateRequestId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// Request tracking middleware
export const requestTracker = (req: Request, res: Response, next: NextFunction): void => {
  const requestId = generateRequestId();
  const startTime = Date.now();

  // Add request ID to request object
  (req as any).requestId = requestId;

  // Add request ID to response headers (for debugging)
  res.setHeader('X-Request-ID', requestId);

  // Override res.json to log response
  const originalJson = res.json;
  res.json = function (body: any) {
    const responseTime = Date.now() - startTime;

    // Log the request
    loggerService.logRequest({
      requestId,
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      responseTime: responseTime.toString(),
      ip: req.ip,
      userAgent: req.headers['user-agent'],
      userId: (req as AuthenticatedRequest).user?.id,
    });

    return originalJson.call(this, body);
  };

  next();
};

// Main error handler
export const errorHandler = (error: any, req: Request, res: Response, next: NextFunction): void => {
  const requestId = (req as any).requestId;
  const isDevelopment = process.env.NODE_ENV === 'development';

  // Log the error
  loggerService.logError(error, {
    requestId,
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
    userId: (req as AuthenticatedRequest).user?.id,
    stack: error.stack,
  });

  // Handle different error types
  let statusCode = 500;
  let errorCode = 'INTERNAL_SERVER_ERROR';
  let message = 'Internal server error';
  let details: any = undefined;

  if (error instanceof AppError) {
    // Custom application errors
    statusCode = error.statusCode;
    errorCode = error.code || 'APPLICATION_ERROR';
    message = error.message;
    details = error.details;
  } else if (error.name === 'ValidationError' || error instanceof JoiValidationError) {
    // Joi validation errors
    statusCode = 400;
    errorCode = 'VALIDATION_ERROR';
    message = 'Validation failed';

    if (error.details) {
      details = error.details.map((detail: any) => ({
        field: detail.path?.join('.') || detail.context?.key || 'unknown',
        message: detail.message,
        value: detail.context?.value,
      }));
    }
  } else if (error.name === 'JsonWebTokenError') {
    statusCode = 401;
    errorCode = 'INVALID_TOKEN';
    message = 'Invalid authentication token';
  } else if (error.name === 'TokenExpiredError') {
    statusCode = 401;
    errorCode = 'TOKEN_EXPIRED';
    message = 'Authentication token has expired';
  } else if (error.name === 'CastError') {
    statusCode = 400;
    errorCode = 'INVALID_ID';
    message = 'Invalid resource ID format';
  } else if (error.code === '23505') {
    // PostgreSQL unique violation
    statusCode = 409;
    errorCode = 'DUPLICATE_ENTRY';
    message = 'Resource already exists';
  } else if (error.code === '23503') {
    // PostgreSQL foreign key violation
    statusCode = 400;
    errorCode = 'REFERENCE_ERROR';
    message = 'Referenced resource does not exist';
  } else if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
    // Network/connection errors
    statusCode = 503;
    errorCode = 'SERVICE_UNAVAILABLE';
    message = 'External service temporarily unavailable';
  }

  // Construct error response
  const errorResponse: any = {
    success: false,
    error: errorCode,
    message,
    timestamp: new Date().toISOString(),
    requestId,
  };

  // Add details if available
  if (details) {
    errorResponse.details = details;
  }

  // Add stack trace in development
  if (isDevelopment && error.stack) {
    errorResponse.stack = error.stack;
  }

  // Add help information for common errors
  if (statusCode === 401) {
    errorResponse.help = 'Please ensure you are authenticated and your token is valid';
  } else if (statusCode === 403) {
    errorResponse.help = 'You do not have permission to perform this action';
  } else if (statusCode === 429) {
    errorResponse.help = 'Please wait before making more requests';
  }

  // Security: Don't expose internal errors in production
  if (!isDevelopment && statusCode === 500) {
    errorResponse.message = 'An unexpected error occurred';
  }

  res.status(statusCode).json(errorResponse);
};

// 404 handler for unmatched routes
export const notFoundHandler = (req: Request, res: Response): void => {
  const requestId = (req as any).requestId;

  loggerService.warn(`Route not found: ${req.method} ${req.originalUrl}`, {
    requestId,
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userAgent: req.headers['user-agent'],
  });

  res.status(404).json({
    success: false,
    error: 'NOT_FOUND',
    message: `Cannot ${req.method} ${req.originalUrl}`,
    timestamp: new Date().toISOString(),
    requestId,
    help: 'Please check the API documentation for available endpoints',
  });
};

// Async wrapper for route handlers
export const asyncWrapper = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// Performance monitoring wrapper
export const performanceWrapper = (operationName: string) => {
  return (fn: Function) => {
    return async (req: Request, res: Response, next: NextFunction) => {
      const startTime = Date.now();
      const requestId = (req as any).requestId;

      try {
        await Promise.resolve(fn(req, res, next));

        const duration = Date.now() - startTime;
        loggerService.logPerformance(operationName, duration, {
          requestId,
          method: req.method,
          url: req.originalUrl,
        });
      } catch (error) {
        const duration = Date.now() - startTime;
        loggerService.logPerformance(`${operationName} (ERROR)`, duration, {
          requestId,
          method: req.method,
          url: req.originalUrl,
          error: error instanceof Error ? error : new Error(String(error)),
        });
        throw error;
      }
    };
  };
};

// Health check endpoint errors
export class HealthCheckError extends AppError {
  public service: string;
  public status: 'unhealthy' | 'degraded';

  constructor(service: string, message: string, status: 'unhealthy' | 'degraded' = 'unhealthy') {
    super(message, status === 'unhealthy' ? 503 : 200, 'HEALTH_CHECK_ERROR');
    this.service = service;
    this.status = status;
  }
}
