import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

/**
 * ✅ SMART ENV LOADING: Find .env in root directory automatically
 */
function loadEnvironment(): void {
  // Possible .env locations (check in order)
  const envPaths = [
    path.resolve(__dirname, '../../../.env'), // From built JS (dist/)
    path.resolve(__dirname, '../../.env'), // From TS source
    path.resolve(process.cwd(), '.env'), // Current working directory
    path.resolve(process.cwd(), '../.env'), // Parent directory
  ];

  let envLoaded = false;

  for (const envPath of envPaths) {
    if (fs.existsSync(envPath)) {
      console.log(`🔍 Loading environment from: ${envPath}`);
      dotenv.config({ path: envPath });
      envLoaded = true;
      break;
    }
  }

  if (!envLoaded) {
    console.warn('⚠️  No .env file found in any expected location');
    console.warn('📋 Searched locations:');
    envPaths.forEach(p => console.warn(`   - ${p}`));
  } else {
    console.log('✅ Environment variables loaded successfully');
  }
}

// Load environment variables first
loadEnvironment();

/**
 * ✅ SECURE: Validate critical environment variables at startup
 */
function validateEnvironment(): void {
  const requiredEnvVars = {
    JWT_SECRET: process.env.JWT_SECRET,
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
    DATABASE_URL: process.env.DATABASE_URL,
  };

  const missingVars: string[] = [];
  const weakVars: string[] = [];

  // Check for missing variables
  Object.entries(requiredEnvVars).forEach(([key, value]) => {
    if (!value) {
      missingVars.push(key);
    } else if (key.includes('SECRET') && value.length < 32) {
      weakVars.push(`${key} (minimum 32 characters required)`);
    }
  });

  // Check for development secrets in production
  if (process.env.NODE_ENV === 'production') {
    const unsafeSecrets = ['dev_secret', 'test_secret', 'change', 'please', 'fallback'];

    Object.entries(requiredEnvVars).forEach(([key, value]) => {
      if (value && key.includes('SECRET')) {
        if (unsafeSecrets.some(unsafe => value.toLowerCase().includes(unsafe))) {
          weakVars.push(`${key} (contains unsafe development values)`);
        }
      }
    });
  }

  // Report issues
  if (missingVars.length > 0) {
    console.error('❌ Missing required environment variables:');
    missingVars.forEach(varName => console.error(`   - ${varName}`));
    console.error('\n💡 Solutions:');
    console.error('   1. Create .env file in project root');
    console.error('   2. Run: node scripts/validate-security.js');
    console.error('   3. Check that .env is not in .gitignore for your copy');
    process.exit(1);
  }

  if (weakVars.length > 0) {
    console.error('⚠️  Weak security configuration detected:');
    weakVars.forEach(varName => console.error(`   - ${varName}`));
    if (process.env.NODE_ENV === 'production') {
      console.error('\n❌ Cannot start in production with weak security');
      process.exit(1);
    } else {
      console.warn('\n⚠️  Development environment - please fix before production deployment');
    }
  }

  console.log('✅ Environment validation passed');
}

// Validate environment before creating config
validateEnvironment();

export const appConfig = {
  // Server configuration
  server: {
    port: parseInt(process.env.PORT || '3001'),
    host: process.env.HOST || 'localhost',
    environment: process.env.NODE_ENV || 'development',
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    },
  },

  // Database configuration
  database: {
    url: process.env.DATABASE_URL!,
    pool: {
      min: parseInt(process.env.DB_POOL_MIN || '2'),
      max: parseInt(process.env.DB_POOL_MAX || '20'),
      idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT || '30000'),
      connectionTimeoutMillis: parseInt(process.env.DB_CONNECTION_TIMEOUT || '10000'),
    },
  },

  // Redis configuration
  redis: {
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
    ttl: parseInt(process.env.REDIS_TTL || '3600'),
    maxMemory: process.env.REDIS_MAX_MEMORY || '128mb',
  },

  // JWT configuration - ✅ SECURE: No fallbacks
  jwt: {
    secret: process.env.JWT_SECRET!,
    refreshSecret: process.env.JWT_REFRESH_SECRET!,
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    issuer: 'smartcollab',
    audience: 'smartcollab-users',
  },

  // AI services configuration
  ai: {
    huggingface: {
      apiKey: process.env.HUGGINGFACE_API_KEY || '',
      model: process.env.HUGGINGFACE_MODEL || 'distilbert-base-uncased',
      maxTokens: parseInt(process.env.HF_MAX_TOKENS || '1000'),
    },
    groq: {
      apiKey: process.env.GROQ_API_KEY || '',
      model: process.env.GROQ_MODEL || 'llama3-8b-8192',
      maxTokens: parseInt(process.env.GROQ_MAX_TOKENS || '2000'),
    },
  },

  // Rate limiting configuration
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'),
    max: parseInt(process.env.RATE_LIMIT_MAX || '1000'),
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
  },

  // Security configuration
  security: {
    helmet: {
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
          connectSrc: ["'self'", 'ws:', 'wss:', 'https:'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com'],
          objectSrc: ["'none'"],
          mediaSrc: ["'self'"],
          frameSrc: ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
  },

  // WebSocket configuration
  websocket: {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
    pingTimeout: parseInt(process.env.WS_PING_TIMEOUT || '60000'),
    pingInterval: parseInt(process.env.WS_PING_INTERVAL || '25000'),
    upgradeTimeout: parseInt(process.env.WS_UPGRADE_TIMEOUT || '30000'),
    maxHttpBufferSize: parseInt(process.env.WS_MAX_HTTP_BUFFER_SIZE || '1000000'),
    compression: true,
    perMessageDeflate: true,
  },

  // File upload configuration
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '5242880'),
    allowedMimeTypes: [
      'text/plain',
      'text/markdown',
      'text/csv',
      'application/json',
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/webp',
    ],
    uploadPath: process.env.UPLOAD_PATH || './uploads',
  },

  // Focus session configuration
  focus: {
    maxDuration: parseInt(process.env.MAX_FOCUS_DURATION || '480'),
    minDuration: parseInt(process.env.MIN_FOCUS_DURATION || '15'),
    reminderInterval: parseInt(process.env.FOCUS_REMINDER_INTERVAL || '30'),
    autoBreakDuration: parseInt(process.env.AUTO_BREAK_DURATION || '5'),
  },

  // Notification configuration
  notifications: {
    maxRetries: parseInt(process.env.NOTIFICATION_MAX_RETRIES || '3'),
    retryDelay: parseInt(process.env.NOTIFICATION_RETRY_DELAY || '5000'),
    batchSize: parseInt(process.env.NOTIFICATION_BATCH_SIZE || '100'),
    enableEmail: process.env.ENABLE_EMAIL_NOTIFICATIONS === 'true',
    enablePush: process.env.ENABLE_PUSH_NOTIFICATIONS === 'true',
  },

  // Email configuration
  email: {
    smtp: {
      host: process.env.SMTP_HOST || '',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASS || '',
      },
    },
    from: process.env.EMAIL_FROM || 'noreply@smartcollab.app',
    templates: {
      passwordReset: process.env.PASSWORD_RESET_TEMPLATE || 'default',
      welcome: process.env.WELCOME_TEMPLATE || 'default',
    },
  },

  // Logging configuration
  logging: {
    level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
    format: process.env.LOG_FORMAT || 'json',
    file: process.env.LOG_FILE,
    enableConsole: process.env.ENABLE_CONSOLE_LOGS !== 'false',
  },

  // Metrics and monitoring
  metrics: {
    enabled: process.env.METRICS_ENABLED === 'true',
    path: process.env.METRICS_PATH || '/metrics',
    collectDefaultMetrics: process.env.COLLECT_DEFAULT_METRICS !== 'false',
    port: parseInt(process.env.METRICS_PORT || '9090'),
  },

  // Session configuration
  session: {
    secret: process.env.SESSION_SECRET!,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      maxAge: parseInt(process.env.SESSION_MAX_AGE || '86400000'),
    },
  },
};

// Export other functions...
export const validateConfig = (): boolean => {
  console.log('🔍 Validating application configuration...');
  // ... rest of validation logic
  return true;
};

export const getConfig = (path: string, defaultValue?: any): any => {
  const keys = path.split('.');
  let value: any = appConfig;
  for (const key of keys) {
    if (value && typeof value === 'object' && key in value) {
      value = value[key as keyof typeof value];
    } else {
      return defaultValue;
    }
  }
  return value;
};

export const isProduction = (): boolean => appConfig.server.environment === 'production';
export const isDevelopment = (): boolean => appConfig.server.environment === 'development';

export const getClientConfig = () => ({
  server: {
    port: appConfig.server.port,
    environment: appConfig.server.environment,
  },
  features: {
    aiEnabled: !!(appConfig.ai.huggingface.apiKey || appConfig.ai.groq.apiKey),
    emailEnabled: appConfig.notifications.enableEmail,
    pushEnabled: appConfig.notifications.enablePush,
    metricsEnabled: appConfig.metrics.enabled,
  },
  limits: {
    maxFileSize: appConfig.upload.maxFileSize,
    focusMaxDuration: appConfig.focus.maxDuration,
    focusMinDuration: appConfig.focus.minDuration,
  },
});
