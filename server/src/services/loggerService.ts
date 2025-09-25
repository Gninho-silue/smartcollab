import winston from 'winston';
import { appConfig } from '../config/app';

interface LogContext {
  requestId?: string;
  userId?: string;
  ip?: string;
  userAgent?: string;
  method?: string;
  url?: string;
  statusCode?: number;
  responseTime?: string | number;
  error?: Error;
  stack?: string;
  metadata?: Record<string, any>;
  workspace_id?: string;
  params?: Record<string, any>;
  promise?: string;
  port?: number;
  type?: string;
  room_id?: string;
  body?: any;
  environment?: string;
  event?: string;
  operation?: string;
  user_id?: string;
  user?: string;
  nodeVersion?: string;
  query?: string;
  socketId?: string;
  content?: string;
  pid?: number;
  duration?: number;
  message_type?: string;
  reply_to?: string;
}

class LoggerService {
  private logger: winston.Logger;

  constructor() {
    this.logger = this.createLogger();
  }

  // Log levels
  error(message: string, context?: LogContext): void {
    this.logger.error(message, this.formatContext(context));
  }

  warn(message: string, context?: LogContext): void {
    this.logger.warn(message, this.formatContext(context));
  }

  info(message: string, context?: LogContext): void {
    this.logger.info(message, this.formatContext(context));
  }

  debug(message: string, context?: LogContext): void {
    this.logger.debug(message, this.formatContext(context));
  }

  verbose(message: string, context?: LogContext): void {
    this.logger.verbose(message, this.formatContext(context));
  }

  // Specialized logging methods
  logRequest(context: LogContext): void {
    const { method, url, statusCode, responseTime, ip, userAgent } = context;

    this.info(`${method} ${url} - ${statusCode}`, {
      type: 'http_request',
      method,
      url,
      statusCode,
      responseTime: `${responseTime}ms`,
      ip,
      userAgent: userAgent?.substring(0, 100), // Truncate user agent
    });
  }

  logError(error: Error, context?: LogContext): void {
    this.error(error.message, {
      ...context,
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack,
      },
    });
  }

  logSecurity(event: string, context?: LogContext): void {
    this.warn(`SECURITY: ${event}`, {
      ...context,
      type: 'security_event',
      event,
    });
  }

  logPerformance(operation: string, duration: number, context?: LogContext): void {
    const level = duration > 1000 ? 'warn' : 'info'; // Warn if operation takes > 1s

    this.logger.log(level, `PERFORMANCE: ${operation} took ${duration}ms`, {
      ...this.formatContext(context),
      type: 'performance',
      operation,
      duration,
    });
  }

  logDatabase(operation: string, query: string, duration: number, context?: LogContext): void {
    this.debug(`DB: ${operation}`, {
      ...context,
      type: 'database',
      operation,
      query: query.substring(0, 200), // Truncate long queries
      duration,
    });
  }

  logAuthentication(event: string, userId?: string, context?: LogContext): void {
    this.info(`AUTH: ${event}`, {
      ...context,
      type: 'authentication',
      event,
      userId,
    });
  }

  logWebSocket(event: string, socketId: string, userId?: string, context?: LogContext): void {
    this.info(`WS: ${event}`, {
      ...context,
      type: 'websocket',
      event,
      socketId,
      userId,
    });
  }

  // Get the underlying Winston logger for advanced use cases
  getLogger(): winston.Logger {
    return this.logger;
  }

  private createLogger(): winston.Logger {
    const formats = [];

    // Add timestamp
    formats.push(winston.format.timestamp());

    // Add error formatting
    formats.push(winston.format.errors({ stack: true }));

    // Add JSON formatting for production, pretty for development
    if (appConfig.logging.format === 'json' || appConfig.server.environment === 'production') {
      formats.push(winston.format.json());
    } else {
      formats.push(
        winston.format.combine(
          winston.format.colorize(),
          winston.format.simple(),
          winston.format.printf(({ timestamp, level, message, ...meta }) => {
            return `${timestamp} [${level}]: ${message} ${
              Object.keys(meta).length ? JSON.stringify(meta, null, 2) : ''
            }`;
          })
        )
      );
    }

    const transports: winston.transport[] = [];

    // Console transport
    if (appConfig.logging.enableConsole) {
      transports.push(
        new winston.transports.Console({
          level: appConfig.logging.level,
          handleExceptions: true,
          handleRejections: true,
        })
      );
    }

    // File transport (if configured)
    if (appConfig.logging.file) {
      transports.push(
        new winston.transports.File({
          filename: appConfig.logging.file,
          level: appConfig.logging.level,
          handleExceptions: true,
          handleRejections: true,
          maxsize: 5242880, // 5MB
          maxFiles: 5,
        })
      );

      // Separate error log file
      transports.push(
        new winston.transports.File({
          filename: appConfig.logging.file.replace('.log', '.error.log'),
          level: 'error',
          handleExceptions: true,
          handleRejections: true,
          maxsize: 5242880, // 5MB
          maxFiles: 5,
        })
      );
    }

    return winston.createLogger({
      level: appConfig.logging.level,
      format: winston.format.combine(...formats),
      transports,
      exitOnError: false,
    });
  }

  private formatContext(context?: LogContext): Record<string, any> {
    if (!context) {
      return {};
    }

    // Remove undefined values and format the context
    const formatted: Record<string, any> = {};

    Object.entries(context).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        formatted[key] = value;
      }
    });

    return formatted;
  }
}

export default new LoggerService();
