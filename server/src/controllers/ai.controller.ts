import { Request, Response } from 'express';
import { AuthenticatedRequest } from '../types';
import aiService from '../services/aiService';

export class AIController {
  // Analyze user productivity patterns
  static async analyzeProductivityPatterns(req: AuthenticatedRequest, res: Response) {
    try {
      const { userId, workspaceId } = req.params;
      const insights = await aiService.analyzeProductivityPatterns(userId, workspaceId);

      res.json({ success: true, statusCode: 200, data: insights, timestamp: new Date() });
    } catch (error) {
      console.error('Error analyzing productivity patterns:', error);
      res.status(500).json({
        success: false,
        statusCode: 500,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Generate AI suggestions
  static async generateSuggestions(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { context } = req.body;
      if (!context) {
        res.status(400).json({
          success: false,
          statusCode: 400,
          error: 'Context is required',
          timestamp: new Date(),
        });
        return;
      }
      const suggestions = await aiService.generateTeamSuggestions(context);
      res.json({ success: true, statusCode: 200, data: suggestions, timestamp: new Date() });
    } catch (error) {
      console.error('Error generating AI suggestions:', error);
      res.status(500).json({
        success: false,
        statusCode: 500,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Analyze collaboration effectiveness
  static async analyzeCollaborationEffectiveness(req: AuthenticatedRequest, res: Response) {
    try {
      const { workspaceId } = req.params;
      const insights = await aiService.analyzeCollaborationEffectiveness(workspaceId);
      res.json({ success: true, statusCode: 200, data: insights, timestamp: new Date() });
    } catch (error) {
      console.error('Error analyzing collaboration effectiveness:', error);
      res.status(500).json({
        success: false,
        statusCode: 500,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // 🤖 AI CHAT ASSISTANT - New endpoint
  static async chatAssistant(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { message, workspaceId, roomId, recentMessages } = req.body;

      if (!message || !workspaceId || !roomId) {
        res.status(400).json({
          success: false,
          error: 'Message, workspaceId, and roomId are required',
          timestamp: new Date(),
        });
        return;
      }

      const context = {
        workspaceId,
        roomId,
        userId: req.user?.id || '',
        recentMessages: recentMessages || [],
        userPreferences: {}, // TODO: Add user preferences if needed
      };

      const aiResponse = await aiService.generateChatAssistantResponse(message, context);

      res.json({
        success: true,
        data: aiResponse,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('❌ Error in AI chat assistant:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to generate AI response',
        timestamp: new Date(),
      });
    }
  }

  // 📝 AUTO-SUMMARIES - New endpoint
  static async generateAutoSummary(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { workspaceId, roomId, messages, summaryType, timeRange } = req.body;

      if (!workspaceId || !roomId || !messages) {
        res.status(400).json({
          success: false,
          error: 'workspaceId, roomId, and messages are required',
          timestamp: new Date(),
        });
        return;
      }

      const context = {
        workspaceId,
        roomId,
        summaryType: summaryType || 'conversation',
        timeRange: timeRange || 'recent',
      };

      const summary = await aiService.generateAutoSummary(messages, context);

      res.json({
        success: true,
        data: summary,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('❌ Error generating auto-summary:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to generate auto-summary',
        timestamp: new Date(),
      });
    }
  }

  // 💡 SMART SUGGESTIONS - New endpoint
  static async getSmartSuggestions(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { workspaceId, userId } = req.params;
      const { recentActivity, currentTasks, teamMetrics } = req.body;

      if (!workspaceId || !userId) {
        res.status(400).json({
          success: false,
          error: 'workspaceId and userId are required',
          timestamp: new Date(),
        });
        return;
      }

      const context = {
        workspaceId,
        userId,
        recentActivity: recentActivity || [],
        currentTasks: currentTasks || [],
        teamMetrics: teamMetrics || null,
      };

      const suggestions = await aiService.generateSmartSuggestions(context);

      res.json({
        success: true,
        data: suggestions,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('❌ Error generating smart suggestions:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to generate smart suggestions',
        timestamp: new Date(),
      });
    }
  }

  // Get personalized recommendations
  static async getPersonalizedRecommendations(req: AuthenticatedRequest, res: Response) {
    try {
      const { userId, workspaceId } = req.params;
      const { category = 'productivity' } = req.query;
      const recommendations = await aiService.getPersonalizedRecommendations(
        userId,
        workspaceId,
        String(category)
      );
      res.json({ success: true, statusCode: 200, data: recommendations, timestamp: new Date() });
    } catch (error) {
      console.error('Error getting personalized recommendations:', error);
      res.status(500).json({
        success: false,
        statusCode: 500,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Analyze message sentiment
  static async analyzeMessageSentiment(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { messages } = req.body;
      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({
          success: false,
          statusCode: 400,
          error: 'Messages array is required',
          timestamp: new Date(),
        });
        return;
      }
      const sentimentAnalysis = await aiService.analyzeSentiment(messages);
      res.json({ success: true, statusCode: 200, data: sentimentAnalysis, timestamp: new Date() });
    } catch (error) {
      console.error('Error analyzing message sentiment:', error);
      res.status(500).json({
        success: false,
        statusCode: 500,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Optimize work schedule
  static async optimizeWorkSchedule(req: AuthenticatedRequest, res: Response) {
    try {
      const { userId, workspaceId } = req.params;
      const { preferences, constraints } = req.body;
      const schedule = await aiService.optimizeWorkSchedule(
        userId,
        workspaceId,
        preferences,
        constraints
      );
      res.json({ success: true, statusCode: 200, data: schedule, timestamp: new Date() });
    } catch (error) {
      console.error('Error optimizing work schedule:', error);
      res.status(500).json({
        success: false,
        statusCode: 500,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Detect work pattern anomalies
  static async detectWorkPatternAnomalies(req: AuthenticatedRequest, res: Response) {
    try {
      const { userId, workspaceId } = req.params;
      const { threshold = 0.8 } = req.query;
      const anomalies = await aiService.detectWorkPatternAnomalies(
        userId,
        workspaceId,
        Number(threshold)
      );
      res.json({ success: true, statusCode: 200, data: anomalies, timestamp: new Date() });
    } catch (error) {
      console.error('Error detecting work pattern anomalies:', error);
      res.status(500).json({
        success: false,
        statusCode: 500,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Get AI service status
  static async getAIStatus(req: Request, res: Response) {
    try {
      const status = await aiService.getServiceStatus();
      res.json({ success: true, statusCode: 200, data: status, timestamp: new Date() });
    } catch (error) {
      console.error('Error getting AI service status:', error);
      res.status(500).json({
        success: false,
        statusCode: 500,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Refresh cache
  static async refreshInsights(req: AuthenticatedRequest, res: Response) {
    try {
      const { userId, workspaceId } = req.params;
      const insights = await aiService.analyzeProductivityPatterns(userId, workspaceId);
      await aiService.cacheInsights(userId, workspaceId, insights);
      res.json({ success: true, statusCode: 200, data: insights, timestamp: new Date() });
    } catch (error) {
      console.error('Error refreshing insights:', error);
      res.status(500).json({
        success: false,
        statusCode: 500,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // ========== MISSING METHODS - NEW ADDITIONS ==========

  // Get cached insights
  static async getCachedInsights(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { userId, workspaceId } = req.params;
      const cachedInsights = await aiService.getCachedInsights(userId, workspaceId);

      if (cachedInsights) {
        res.json({ success: true, statusCode: 200, data: cachedInsights, timestamp: new Date() });
      } else {
        res.status(404).json({
          success: false,
          statusCode: 404,
          error: 'No cached insights found',
          timestamp: new Date(),
        });
      }
    } catch (error) {
      console.error('Error getting cached insights:', error);
      res.status(500).json({
        success: false,
        statusCode: 500,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Cache specific insights
  static async cacheInsights(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { userId, workspaceId } = req.params;
      const { insights } = req.body;

      if (!insights) {
        res.status(400).json({
          success: false,
          statusCode: 400,
          error: 'Insights data is required',
          timestamp: new Date(),
        });
        return;
      }

      await aiService.cacheInsights(userId, workspaceId, insights);
      res.json({
        success: true,
        statusCode: 200,
        message: 'Insights cached successfully',
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error caching insights:', error);
      res.status(500).json({
        success: false,
        statusCode: 500,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Generate AI suggestions (direct method)
  static async generateAISuggestions(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { activityData } = req.body;

      if (!activityData || !Array.isArray(activityData)) {
        res.status(400).json({
          success: false,
          statusCode: 400,
          error: 'Activity data array is required',
          timestamp: new Date(),
        });
        return;
      }

      const suggestions = await aiService.generateAISuggestions(activityData);

      if (suggestions) {
        res.json({ success: true, statusCode: 200, data: suggestions, timestamp: new Date() });
      } else {
        res.status(404).json({
          success: false,
          statusCode: 404,
          error: 'No suggestions generated',
          timestamp: new Date(),
        });
      }
    } catch (error) {
      console.error('Error generating AI suggestions:', error);
      res.status(500).json({
        success: false,
        statusCode: 500,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Analyze message intent
  static async analyzeMessageIntent(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { message } = req.body;

      if (!message) {
        res.status(400).json({
          success: false,
          statusCode: 400,
          error: 'Message is required',
          timestamp: new Date(),
        });
        return;
      }

      // This is a private method in the service, so we'll need to create a public wrapper or access it indirectly
      // For now, we'll use the chat assistant which internally uses this method
      const context = {
        workspaceId: req.params.workspaceId || '',
        roomId: req.params.roomId || '',
        userId: req.user?.id || '',
        recentMessages: [],
        userPreferences: {},
      };

      const result = await aiService.generateChatAssistantResponse(message, context);

      res.json({
        success: true,
        statusCode: 200,
        data: {
          actionType: result.actionType,
          confidence: result.confidence,
          message: 'Message intent analyzed through chat assistant',
        },
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error analyzing message intent:', error);
      res.status(500).json({
        success: false,
        statusCode: 500,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Extract entities from message
  static async extractEntities(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { message } = req.body;

      if (!message) {
        res.status(400).json({
          success: false,
          statusCode: 400,
          error: 'Message is required',
          timestamp: new Date(),
        });
        return;
      }

      // This is also a private method, so we'll implement the extraction logic here
      const entities: string[] = [];
      const words = message.toLowerCase().split(/\s+/);

      // Detect mentions (@username)
      const mentions = words.filter((word: string) => word.startsWith('@'));
      entities.push(...mentions);

      // Detect hashtags (#topic)
      const hashtags = words.filter((word: string) => word.startsWith('#'));
      entities.push(...hashtags);

      res.json({
        success: true,
        statusCode: 200,
        data: { entities },
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error extracting entities:', error);
      res.status(500).json({
        success: false,
        statusCode: 500,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }

  // Generate contextual suggestions
  static async generateContextualSuggestions(
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> {
    try {
      const { messageAnalysis, context } = req.body;

      if (!messageAnalysis || !context) {
        res.status(400).json({
          success: false,
          statusCode: 400,
          error: 'Message analysis and context are required',
          timestamp: new Date(),
        });
        return;
      }

      // This is a private method, so we'll implement similar logic here
      const suggestions: string[] = [];

      switch (messageAnalysis.intent) {
        case 'ask_summary':
          suggestions.push(
            '📊 View productivity metrics',
            '📈 Analyze team performance',
            '📋 Recent tasks summary'
          );
          break;
        case 'ask_suggestion':
          suggestions.push(
            '🎯 Create a new task',
            '👥 Schedule team meeting',
            '📝 Plan objectives'
          );
          break;
        case 'ask_analysis':
          suggestions.push('📊 Analytics dashboard', '📈 Productivity report', '🎯 Goals and KPIs');
          break;
        default:
          suggestions.push(
            '🤖 AI Assistant - Help',
            '📊 Analytics and metrics',
            '🎯 Productivity suggestions'
          );
      }

      res.json({
        success: true,
        statusCode: 200,
        data: { suggestions },
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error generating contextual suggestions:', error);
      res.status(500).json({
        success: false,
        statusCode: 500,
        error: 'Internal server error',
        timestamp: new Date(),
      });
    }
  }
}
