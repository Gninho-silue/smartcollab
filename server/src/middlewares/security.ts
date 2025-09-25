import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { NextFunction, Request, Response } from 'express';
import { appConfig } from '../config/app';

// Rate limiting configuration
export const rateLimitMiddleware = rateLimit({
  windowMs: appConfig.rateLimit.windowMs,
  max: appConfig.rateLimit.max,
  skip: (req: Request) => {
    // Skip rate limiting in development mode
    const isDev = process.env.NODE_ENV === 'development';
    if (isDev) {
      console.log(`🚀 DEV MODE: Rate limiting disabled for ${req.ip}`);
      return true;
    }
    return false;
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    const windowMinutes = Math.ceil(appConfig.rateLimit.windowMs / 60000);

    console.warn(`🚨 Rate limit exceeded for IP: ${req.ip} - ${req.method} ${req.path}`);

    res.status(429).json({
      success: false,
      error: 'Rate limit exceeded',
      message: `Too many requests from this IP. Please try again in ${windowMinutes} minutes.`,
      details: {
        limit: appConfig.rateLimit.max,
        window: `${windowMinutes} minutes`,
        retryAfter: `${windowMinutes} minutes`,
        ip: req.ip,
        endpoint: `${req.method} ${req.path}`,
      },
      timestamp: new Date().toISOString(),
    });
  },
});

// WebSocket rate limiting
export const wsRateLimitMiddleware = rateLimit({
  windowMs: 60000, // 1 minute
  max: 10, // 10 connection attempts per minute
  message: 'Too many WebSocket connection attempts',
  skipSuccessfulRequests: true,
  skip: () => process.env.NODE_ENV === 'development',
});

// Helmet security configuration (Helmet v7 compatible)
export const helmetConfig = helmet({
  contentSecurityPolicy: appConfig.security.helmet.contentSecurityPolicy,
  crossOriginEmbedderPolicy: appConfig.security.helmet.crossOriginEmbedderPolicy,
  hsts: appConfig.security.hsts,
});

// Input sanitization middleware
export const sanitizeInput = (req: Request, res: Response, next: NextFunction): void => {
  try {
    // Sanitize string function - removes potential XSS attempts
    const sanitizeString = (str: string): string => {
      if (typeof str !== 'string') {
        return str;
      }

      return (
        str
          // Remove script tags
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
          // Remove javascript: protocols
          .replace(/javascript:/gi, '')
          // Remove onload, onclick, etc. handlers
          .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
          // Remove data: URLs (except images)
          .replace(/data:(?!image\/)[^;]+;base64[^"'\s]*/gi, '')
          // Remove style attributes that might contain expressions
          .replace(/style\s*=\s*["'][^"']*expression[^"']*["']/gi, '')
          // Limit to reasonable length
          .substring(0, 10000)
      );
    };

    // Recursively sanitize object
    const sanitizeObject = (obj: any): any => {
      if (obj === null || obj === undefined) {
        return obj;
      }

      if (typeof obj === 'string') {
        return sanitizeString(obj);
      }

      if (Array.isArray(obj)) {
        return obj.map(item => sanitizeObject(item));
      }

      if (typeof obj === 'object') {
        const sanitized: any = {};
        for (const [key, value] of Object.entries(obj)) {
          // Sanitize key name too
          const sanitizedKey = sanitizeString(key);
          sanitized[sanitizedKey] = sanitizeObject(value);
        }
        return sanitized;
      }

      return obj;
    };

    // Sanitize request body
    if (req.body && typeof req.body === 'object') {
      req.body = sanitizeObject(req.body);
    }

    // Sanitize query parameters
    if (req.query && typeof req.query === 'object') {
      req.query = sanitizeObject(req.query);
    }

    // Sanitize URL parameters
    if (req.params && typeof req.params === 'object') {
      req.params = sanitizeObject(req.params);
    }

    next();
  } catch (error) {
    console.error('❌ Input sanitization error:', error);
    res.status(400).json({
      success: false,
      error: 'Invalid input format',
      timestamp: new Date(),
    });
  }
};

// CORS configuration
export const corsConfig = {
  origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
    const allowedOrigins = [
      appConfig.server.cors.origin,
      'http://localhost:3000',
      'http://localhost:5173',
      'http://127.0.0.1:5173',
    ];

    // Allow requests with no origin (mobile apps, Postman, etc.)
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else if (process.env.NODE_ENV === 'development') {
      // Allow all origins in development
      console.warn(`⚠️ DEV MODE: Allowing origin ${origin}`);
      callback(null, true);
    } else {
      console.error(`🚨 CORS blocked origin: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: appConfig.server.cors.credentials,
  methods: appConfig.server.cors.methods,
  allowedHeaders: appConfig.server.cors.allowedHeaders,
  exposedHeaders: ['X-RateLimit-Limit', 'X-RateLimit-Remaining', 'X-RateLimit-Reset'],
  optionsSuccessStatus: 200,
};

// Security headers middleware
export const securityHeaders = (req: Request, res: Response, next: NextFunction): void => {
  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');

  // Prevent MIME type sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // XSS Protection
  res.setHeader('X-XSS-Protection', '1; mode=block');

  // Referrer Policy
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Remove server information
  res.removeHeader('X-Powered-By');

  // Permissions Policy (formerly Feature Policy)
  res.setHeader(
    'Permissions-Policy',
    'geolocation=(), microphone=(), camera=(), payment=(), usb=(), magnetometer=(), accelerometer=(), gyroscope=()'
  );

  next();
};

// Request size limiting
export const requestSizeLimit = (req: Request, res: Response, next: NextFunction): void => {
  const maxSize = appConfig.upload.maxFileSize;
  const contentLength = parseInt(req.headers['content-length'] || '0');

  if (contentLength > maxSize) {
    const maxSizeMB = Math.round(maxSize / (1024 * 1024));
    console.warn(`🚨 Request too large: ${contentLength} bytes from ${req.ip}`);

    res.status(413).json({
      success: false,
      error: 'Request entity too large',
      message: `Request size exceeds the maximum allowed limit of ${maxSizeMB}MB`,
      details: {
        receivedSize: contentLength,
        maxAllowed: maxSize,
        maxAllowedMB: maxSizeMB,
      },
      timestamp: new Date(),
    });
    return;
  }

  next();
};

// Handle preflight OPTIONS requests
export const handlePreflight = (req: Request, res: Response, next: NextFunction): void => {
  if (req.method === 'OPTIONS') {
    const origin = req.headers.origin;

    if (origin) {
      res.header('Access-Control-Allow-Origin', origin);
    }

    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
    res.header(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Requested-With, Accept, Origin'
    );
    res.header('Access-Control-Allow-Credentials', 'true');
    res.header('Access-Control-Max-Age', '86400'); // 24 hours

    res.status(200).end();
    return;
  }
  next();
};

// IP-based request tracking middleware
export const trackRequests = (req: Request, res: Response, next: NextFunction): void => {
  const clientIp = req.ip || req.connection.remoteAddress || 'unknown';
  const userAgent = req.headers['user-agent'] || 'unknown';

  // Log suspicious requests
  const suspiciousPatterns = [
    /\.php$/i,
    /wp-admin/i,
    /phpmyadmin/i,
    /\.env$/i,
    /config\.json$/i,
    /\.git/i,
  ];

  const isSuspicious = suspiciousPatterns.some(pattern => pattern.test(req.path));

  if (isSuspicious) {
    console.warn(`🚨 Suspicious request detected:`, {
      ip: clientIp,
      path: req.path,
      method: req.method,
      userAgent,
      timestamp: new Date(),
    });
  }

  // Add request tracking to response headers (for debugging)
  if (process.env.NODE_ENV === 'development') {
    res.setHeader('X-Request-ID', `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`);
  }

  next();
};

// Combined security middleware stack
export const securityMiddleware = [
  trackRequests,
  helmetConfig,
  securityHeaders,
  handlePreflight,
  requestSizeLimit,
  sanitizeInput,
  rateLimitMiddleware,
];

// Export individual components for selective use
export {
  rateLimitMiddleware as rateLimit,
  wsRateLimitMiddleware as wsRateLimit,
  helmetConfig as helmet,
  corsConfig as cors,
};
