import Joi from 'joi';

// Schémas de validation pour les utilisateurs
export const userSchemas = {
  create: Joi.object({
    username: Joi.string().min(3).max(50).required(),
    email: Joi.string().email().optional(),
    password: Joi.string().min(6).optional(),
  }),

  update: Joi.object({
    username: Joi.string().min(3).max(50).optional(),
    email: Joi.string().email().optional(),
    avatar: Joi.string().uri().optional(),
    status: Joi.string().valid('online', 'away', 'focus', 'offline').optional(),
  }),

  updateProfile: Joi.object({
    username: Joi.string().min(3).max(50).optional(),
    email: Joi.string().email().optional(),
    avatar_url: Joi.string().uri().optional(),
    settings: Joi.object().optional(),
  }),

  login: Joi.object({
    username: Joi.string().required(),
    password: Joi.string().required(),
  }),
};

export const authSchemas = {
  register: Joi.object({
    username: Joi.string().min(3).max(50).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
  }),
  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  }),
  forgotPassword: Joi.object({
    email: Joi.string().email().required(),
  }),
  resetPassword: Joi.object({
    token: Joi.string().required(),
    newPassword: Joi.string().min(6).required(),
  }),
  changePassword: Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(6).required(),
  }),
};

// Schémas de validation pour les workspaces
export const workspaceSchemas = {
  create: Joi.object({
    name: Joi.string().min(1).max(100).required(),
    description: Joi.string().max(500).optional(),
    settings: Joi.object({
      aiInsightsEnabled: Joi.boolean().optional(),
      notificationsEnabled: Joi.boolean().optional(),
      focusModeEnabled: Joi.boolean().optional(),
      collaborationEnabled: Joi.boolean().optional(),
      maxMembers: Joi.number().integer().min(1).max(1000).optional(),
      privacy: Joi.string().valid('public', 'private', 'invite_only').optional(),
    }).optional(),
  }),

  update: Joi.object({
    name: Joi.string().min(1).max(100).optional(),
    description: Joi.string().max(500).optional(),
    settings: Joi.object({
      aiInsightsEnabled: Joi.boolean().optional(),
      notificationsEnabled: Joi.boolean().optional(),
      focusModeEnabled: Joi.boolean().optional(),
      collaborationEnabled: Joi.boolean().optional(),
      maxMembers: Joi.number().integer().min(1).max(1000).optional(),
      privacy: Joi.string().valid('public', 'private', 'invite_only').optional(),
    }).optional(),
  }),

  getById: Joi.object({
    workspaceId: Joi.string().uuid().required(),
  }),

  addMember: Joi.object({
    userId: Joi.string().uuid().required(),
    role: Joi.string().valid('admin', 'member', 'viewer').optional(),
  }),

  removeMember: Joi.object({
    workspaceId: Joi.string().uuid().required(),
    userId: Joi.string().uuid().required(),
  }),

  updateMemberRole: Joi.object({
    role: Joi.string().valid('admin', 'member', 'viewer').required(),
  }),

  updateMemberRoleParams: Joi.object({
    workspaceId: Joi.string().uuid().required(),
    userId: Joi.string().uuid().required(),
  }),
};

// Schémas de validation pour les messages
export const messageSchemas = {
  create: Joi.object({
    content: Joi.string().min(1).max(2000).required(),
    type: Joi.string().valid('text', 'file', 'system').default('text'),
    metadata: Joi.object().optional(),
  }),

  update: Joi.object({
    content: Joi.string().min(1).max(2000).required(),
  }),
};

// Schémas de validation pour les documents
export const documentSchemas = {
  create: Joi.object({
    title: Joi.string().min(1).max(255).required(),
    content: Joi.string().max(10000).optional(),
    workspace_id: Joi.string().uuid().required(),
  }),

  update: Joi.object({
    title: Joi.string().min(1).max(255).optional(),
    content: Joi.string().max(10000).optional(),
    content_state: Joi.object().optional(),
  }),

  getById: Joi.object({
    documentId: Joi.string().uuid().required(),
  }),

  getByWorkspace: Joi.object({
    workspaceId: Joi.string().uuid().required(),
  }),

  operation: Joi.object({
    type: Joi.string().valid('insert', 'delete', 'update').required(),
    position: Joi.number().integer().min(0).required(),
    content: Joi.string().when('type', {
      is: 'insert',
      then: Joi.required(),
      otherwise: Joi.optional(),
    }),
    length: Joi.number().integer().min(0).when('type', {
      is: 'delete',
      then: Joi.required(),
      otherwise: Joi.optional(),
    }),
    version: Joi.number().integer().min(0).required(),
  }),
};

// Schémas de validation pour les tâches
export const taskSchemas = {
  create: Joi.object({
    title: Joi.string().min(1).max(255).required(),
    description: Joi.string().max(2000).optional(),
    workspace_id: Joi.string().uuid().required(),
    assigned_to: Joi.string().uuid().optional(),
    priority: Joi.string().valid('low', 'medium', 'high', 'urgent').optional(),
    estimated_time: Joi.number().integer().min(1).max(10080).optional(), // 1-7 jours en minutes
    due_date: Joi.date().optional(),
    tags: Joi.array().items(Joi.string().max(50)).optional(),
  }),

  update: Joi.object({
    title: Joi.string().min(1).max(255).optional(),
    description: Joi.string().max(2000).optional(),
    status: Joi.string().valid('todo', 'in_progress', 'review', 'done', 'archived').optional(),
    priority: Joi.string().valid('low', 'medium', 'high', 'urgent').optional(),
    assigned_to: Joi.string().uuid().optional(),
    estimated_time: Joi.number().integer().min(1).max(10080).optional(),
    actual_time: Joi.number().integer().min(0).optional(),
    due_date: Joi.date().optional(),
    tags: Joi.array().items(Joi.string().max(50)).optional(),
    metadata: Joi.object().optional(),
  }),

  getById: Joi.object({
    taskId: Joi.string().uuid().required(),
  }),

  getByWorkspace: Joi.object({
    workspaceId: Joi.string().uuid().required(),
  }),

  changeStatus: Joi.object({
    status: Joi.string().valid('todo', 'in_progress', 'review', 'done', 'archived').required(),
  }),

  assign: Joi.object({
    assigned_to: Joi.string().uuid().required(),
  }),
};

export const chatSchemas = {
  createMessage: Joi.object({
    content: Joi.string().min(1).max(2000).required(),
    workspace_id: Joi.string().uuid().required(),
    message_type: Joi.string().valid('text', 'file', 'system', 'mention').optional(),
    reply_to: Joi.string().uuid().optional(),
    metadata: Joi.object().optional(),
  }),

  // ✅ Nouveau schéma pour les messages de chat avec protection XSS
  sendMessage: Joi.object({
    content: Joi.string()
      .min(1)
      .max(2000)
      .pattern(/^[^<>]*$/) // Pas de HTML/XML tags
      .pattern(/^[^javascript:]*$/i) // Pas de javascript:
      .pattern(/^[^on\w+\s*=]*$/i) // Pas d'event handlers
      .required(),
    messageType: Joi.string().valid('text', 'file', 'system', 'mention').optional(),
    replyTo: Joi.string().uuid().optional(),
    metadata: Joi.object().optional(),
  }),

  // ✅ Schéma pour récupérer les messages d'une salle
  getRoomMessages: Joi.object({
    limit: Joi.number().integer().min(1).max(100).default(50),
    offset: Joi.number().integer().min(0).default(0),
  }),

  // ✅ Schéma pour modifier un message
  editMessage: Joi.object({
    content: Joi.string().min(1).max(2000).required(),
  }),

  updateMessage: Joi.object({
    content: Joi.string().min(1).max(2000).optional(),
    message_type: Joi.string().valid('text', 'file', 'system', 'mention').optional(),
    metadata: Joi.object().optional(),
  }),

  createRoom: Joi.object({
    name: Joi.string().min(1).max(100).required(),
    description: Joi.string().max(500).optional(),
    workspace_id: Joi.string().uuid().required(),
    type: Joi.string().valid('general', 'project', 'private', 'announcement').required(),
    members: Joi.array().items(Joi.string().uuid()).optional(),
    settings: Joi.object({
      allowFiles: Joi.boolean().optional(),
      allowMentions: Joi.boolean().optional(),
      moderationEnabled: Joi.boolean().optional(),
      maxMessageLength: Joi.number().min(100).max(5000).optional(),
    }).optional(),
  }),

  // ✅ Schéma pour modifier une salle
  updateRoom: Joi.object({
    name: Joi.string().min(1).max(100).optional(),
    description: Joi.string().max(500).optional(),
    type: Joi.string().valid('general', 'project', 'private', 'announcement').optional(),
    settings: Joi.object({
      allowFiles: Joi.boolean().optional(),
      allowMentions: Joi.boolean().optional(),
      moderationEnabled: Joi.boolean().optional(),
      maxMessageLength: Joi.number().min(100).max(5000).optional(),
    }).optional(),
  }),

  getById: Joi.object({
    messageId: Joi.string().uuid().required(),
  }),

  getByWorkspace: Joi.object({
    workspaceId: Joi.string().uuid().required(),
  }),

  search: Joi.object({
    q: Joi.string().min(1).required(),
  }),
};

// Schémas de validation pour les sessions de focus
export const focusSchemas = {
  create: Joi.object({
    duration: Joi.number().integer().min(1).max(480).required(), // 1-8 heures
    activity: Joi.string().min(1).max(200).required(),
  }),

  update: Joi.object({
    status: Joi.string().valid('active', 'completed', 'interrupted').required(),
    endTime: Joi.date().optional(),
  }),
};

// Schémas de validation pour les notifications
export const notificationSchemas = {
  create: Joi.object({
    type: Joi.string()
      .valid(
        'message',
        'mention',
        'system',
        'focus',
        'info',
        'warning',
        'success',
        'error',
        'ai_insight',
        'task_reminder',
        'collaboration_request'
      )
      .required(),
    title: Joi.string().min(1).max(100).required(),
    content: Joi.string().min(1).max(500).required(),
    userId: Joi.string().required(),
    workspaceId: Joi.string().optional(),
    priority: Joi.string().valid('low', 'medium', 'high', 'urgent').default('medium'),
    actionRequired: Joi.boolean().default(false),
    actionUrl: Joi.string().uri().optional(),
    metadata: Joi.object().optional(),
    expiresAt: Joi.date().optional(),
  }),

  getById: Joi.object({
    userId: Joi.string().required(),
  }),

  markAsRead: Joi.object({
    userId: Joi.string().required(),
  }),

  markAllAsRead: Joi.object({
    userId: Joi.string().required(),
    workspaceId: Joi.string().optional(),
  }),

  delete: Joi.object({
    userId: Joi.string().required(),
  }),

  updatePreferences: Joi.object({
    preferences: Joi.object({
      emailNotifications: Joi.boolean().optional(),
      pushNotifications: Joi.boolean().optional(),
      desktopNotifications: Joi.boolean().optional(),
      aiInsights: Joi.boolean().optional(),
      taskReminders: Joi.boolean().optional(),
      collaborationRequests: Joi.boolean().optional(),
      quietHours: Joi.object({
        enabled: Joi.boolean().optional(),
        start: Joi.string()
          .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
          .optional(),
        end: Joi.string()
          .pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
          .optional(),
      }).optional(),
      frequency: Joi.string().valid('immediate', 'batched', 'daily_digest').optional(),
    }).required(),
  }),

  pushNotification: Joi.object({
    userId: Joi.string().required(),
    title: Joi.string().min(1).max(100).required(),
    content: Joi.string().min(1).max(500).required(),
    data: Joi.object().optional(),
    priority: Joi.string().valid('normal', 'high', 'urgent').default('normal'),
  }),

  smartNotification: Joi.object({
    userId: Joi.string().required(),
    workspaceId: Joi.string().optional(),
    context: Joi.object({
      userActivity: Joi.object().optional(),
      currentFocus: Joi.boolean().optional(),
      teamActivity: Joi.object().optional(),
      urgencyLevel: Joi.number().min(0).max(10).optional(),
      personalizedTiming: Joi.object().optional(),
    }).required(),
  }),

  generateDigest: Joi.object({
    userId: Joi.string().required(),
    workspaceId: Joi.string().required(),
  }),

  search: Joi.object({
    query: Joi.string().min(1).required(),
    workspaceId: Joi.string().optional(),
    type: Joi.string().optional(),
    priority: Joi.string().optional(),
    dateFrom: Joi.date().optional(),
    dateTo: Joi.date().optional(),
    limit: Joi.number().integer().min(1).max(100).default(20),
    offset: Joi.number().integer().min(0).default(0),
  }),

  getUserNotifications: Joi.object({
    workspaceId: Joi.string().optional(),
    unreadOnly: Joi.boolean().optional(),
    limit: Joi.number().integer().min(1).max(100).optional(),
    offset: Joi.number().integer().min(0).optional(),
    type: Joi.alternatives().try(Joi.string(), Joi.array().items(Joi.string())).optional(),
    priority: Joi.alternatives().try(Joi.string(), Joi.array().items(Joi.string())).optional(),
    dateFrom: Joi.date().optional(),
    dateTo: Joi.date().optional(),
  }),
};

// Schémas de validation pour les analytics
export const analyticsSchemas = {
  metrics: Joi.object({
    date: Joi.date().optional(),
    period: Joi.string().valid('daily', 'weekly', 'monthly').optional(),
  }),

  teamAnalytics: Joi.object({
    period: Joi.string().valid('daily', 'weekly', 'monthly').default('weekly'),
  }),
};

// Schémas de validation pour les requêtes AI
export const aiSchemas = {
  analyze: Joi.object({
    context: Joi.string().min(10).max(1000).optional(),
    userId: Joi.string().required(),
    workspaceId: Joi.string().required(),
  }),

  suggestions: Joi.object({
    context: Joi.string().min(10).max(1000).required(),
    type: Joi.string().valid('productivity', 'collaboration', 'focus', 'general').optional(),
  }),

  // 🤖 NOUVEAUX SCHÉMAS AI FEATURES
  chatAssistant: Joi.object({
    message: Joi.string().min(1).max(2000).required(),
    workspaceId: Joi.string().uuid().required(),
    roomId: Joi.string().uuid().required(),
    recentMessages: Joi.array()
      .items(
        Joi.object({
          id: Joi.string(),
          content: Joi.string(),
          username: Joi.string(),
          created_at: Joi.date(),
        })
      )
      .optional(),
  }),

  autoSummary: Joi.object({
    workspaceId: Joi.string().uuid().required(),
    roomId: Joi.string().uuid().required(),
    messages: Joi.array()
      .items(
        Joi.object({
          id: Joi.string(),
          content: Joi.string(),
          username: Joi.string(),
          created_at: Joi.date(),
        })
      )
      .min(1)
      .required(),
    summaryType: Joi.string().valid('daily', 'weekly', 'conversation', 'meeting').optional(),
    timeRange: Joi.string().optional(),
  }),

  smartSuggestions: Joi.object({
    recentActivity: Joi.array().optional(),
    currentTasks: Joi.array().optional(),
    teamMetrics: Joi.any().optional(),
  }),
};

// Schémas de validation pour les paramètres de pagination
export const paginationSchemas = {
  query: Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(20),
    sortBy: Joi.string().optional(),
    sortOrder: Joi.string().valid('asc', 'desc').default('desc'),
  }),
};

// Schémas de validation pour les paramètres de recherche
export const searchSchemas = {
  query: Joi.object({
    q: Joi.string().min(1).max(100).required(),
    type: Joi.string().valid('user', 'message', 'document', 'all').default('all'),
    workspaceId: Joi.string().optional(),
  }),
};

// Schémas de validation pour les paramètres de filtrage
export const filterSchemas = {
  query: Joi.object({
    dateFrom: Joi.date().optional(),
    dateTo: Joi.date().optional(),
    status: Joi.string().optional(),
    type: Joi.string().optional(),
    userId: Joi.string().optional(),
    workspaceId: Joi.string().optional(),
  }),
};
