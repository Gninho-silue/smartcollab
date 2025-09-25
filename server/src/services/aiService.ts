import { HfInference } from '@huggingface/inference';
import Groq from 'groq-sdk';
import { pgPool, redisClient } from '../config/database';

interface AIInsight {
  type: 'productivity' | 'collaboration' | 'focus' | 'recommendation';
  title: string;
  description: string;
  confidence: number;
  actionable: boolean;
  data: any;
}

class AIService {
  private hf: HfInference;
  private groq: Groq;

  constructor() {
    this.hf = new HfInference(process.env.HUGGINGFACE_API_KEY);
    this.groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
    console.log('✅ AI Service initialized');
  }

  // 🤖 AI CHAT ASSISTANT
  async generateChatAssistantResponse(
    message: string,
    context: {
      workspaceId: string;
      roomId: string;
      userId: string;
      recentMessages?: any[];
      userPreferences?: any;
    }
  ): Promise<{
    response: string;
    suggestions?: string[];
    actionType?: 'summary' | 'suggestion' | 'analysis' | 'general';
    confidence: number;
  }> {
    try {
      const messageAnalysis = await this.analyzeMessageIntent(message);

      let prompt = '';
      let actionType: 'summary' | 'suggestion' | 'analysis' | 'general' = 'general';

      switch (messageAnalysis.intent) {
        case 'ask_summary':
          prompt = this.buildSummaryPrompt(message, context);
          actionType = 'summary';
          break;
        case 'ask_suggestion':
          prompt = this.buildSuggestionPrompt(message, context);
          actionType = 'suggestion';
          break;
        case 'ask_analysis':
          prompt = this.buildAnalysisPrompt(message, context);
          actionType = 'analysis';
          break;
        default:
          prompt = this.buildGeneralPrompt(message, context);
      }

      // Use Groq for fast and smart response
      const completion = await this.groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: `You're the AI assistant for SmartCollab, a team collaboration platform.
            You're smart, helpful, and concise. You help teams be more productive.
            Answer in the same language as the question, in a professional but friendly manner.`,
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        model: process.env.GROQ_MODEL || 'llama-3.1-8b-instant',
        temperature: 0.7,
        max_tokens: 300,
      });

      const response =
        completion.choices[0]?.message?.content || "Sorry, I couldn't generate a response.";

      // Generate contextual suggestions
      const suggestions = await this.generateContextualSuggestions(messageAnalysis, context);

      return {
        response,
        suggestions,
        actionType,
        confidence: messageAnalysis.confidence,
      };
    } catch (error) {
      console.error('❌ Error generating AI chat response:', error);
      return {
        response: "Sorry, I'm experiencing a technical issue. Please try again.",
        suggestions: [],
        actionType: 'general',
        confidence: 0,
      };
    }
  }

  // 📝 AUTO-SUMMARIES - New feature
  async generateAutoSummary(
    messages: any[],
    context: {
      workspaceId: string;
      roomId: string;
      timeRange?: string;
      summaryType?: 'daily' | 'weekly' | 'conversation' | 'meeting';
    }
  ): Promise<{
    summary: string;
    keyPoints: string[];
    actionItems: string[];
    participants: string[];
    sentiment: 'positive' | 'neutral' | 'negative';
    confidence: number;
  }> {
    try {
      if (!messages || messages.length === 0) {
        return {
          summary: 'No messages to summarize.',
          keyPoints: [],
          actionItems: [],
          participants: [],
          sentiment: 'neutral',
          confidence: 0,
        };
      }

      // Prepare content for analysis
      const messageContent = messages
        .map(msg => `${msg.username}: ${msg.content}`)
        .join('\n')
        .slice(0, 4000); // Limit size for API

      const prompt = `Analyze this team conversation and generate a structured summary:

CONVERSATION:
${messageContent}

CONTEXT:
- Type: ${context.summaryType || 'conversation'}
- Workspace: ${context.workspaceId}
- Room: ${context.roomId}

Generate a JSON summary with this structure:
{
  "summary": "Concise conversation summary in 2-3 sentences",
  "keyPoints": ["Key point 1", "Key point 2", "Key point 3"],
  "actionItems": ["Action 1", "Action 2"],
  "participants": ["Participant 1", "Participant 2"],
  "sentiment": "positive/neutral/negative",
  "confidence": 0.8
}

Respond ONLY with JSON, no additional text.`;

      const completion = await this.groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content:
              'You are an expert in team conversation analysis. You generate structured and precise summaries.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        model: 'llama-3.1-8b-instant',
        temperature: 0.3,
        max_tokens: 500,
      });

      const response = completion.choices[0]?.message?.content || '{}';

      try {
        const parsedResponse = JSON.parse(response);
        return {
          summary: parsedResponse.summary || 'Automatically generated summary',
          keyPoints: parsedResponse.keyPoints || [],
          actionItems: parsedResponse.actionItems || [],
          participants: parsedResponse.participants || [],
          sentiment: parsedResponse.sentiment || 'neutral',
          confidence: parsedResponse.confidence || 0.7,
        };
      } catch (parseError) {
        // Fallback if JSON is invalid
        return {
          summary: response.slice(0, 200) + '...',
          keyPoints: ['Automatic analysis in progress'],
          actionItems: [],
          participants: [...new Set(messages.map(m => m.username))],
          sentiment: 'neutral',
          confidence: 0.5,
        };
      }
    } catch (error) {
      console.error('❌ Error generating auto-summary:', error);
      return {
        summary: 'Error generating automatic summary.',
        keyPoints: [],
        actionItems: [],
        participants: [],
        sentiment: 'neutral',
        confidence: 0,
      };
    }
  }

  // 💡 SMART SUGGESTIONS - New feature
  async generateSmartSuggestions(context: {
    workspaceId: string;
    userId: string;
    recentActivity?: any[];
    currentTasks?: any[];
    teamMetrics?: any;
  }): Promise<{
    productivity: string[];
    collaboration: string[];
    tasks: string[];
    insights: string[];
    priority: 'high' | 'medium' | 'low';
  }> {
    try {
      const prompt = `Analyze this team situation and generate smart suggestions:

CONTEXT:
- Workspace ID: ${context.workspaceId}
- User ID: ${context.userId}
- Recent activity: ${context.recentActivity?.length || 0} items
- Current tasks: ${context.currentTasks?.length || 0} tasks
- Team metrics: ${context.teamMetrics ? 'Available' : 'Not available'}

Generate structured JSON suggestions:
{
  "productivity": ["Productivity suggestion 1", "Productivity suggestion 2"],
  "collaboration": ["Collaboration suggestion 1", "Collaboration suggestion 2"],
  "tasks": ["Task suggestion 1", "Task suggestion 2"],
  "insights": ["Insight 1", "Insight 2"],
  "priority": "high/medium/low"
}

Suggest concrete and actionable improvements for the team.`;

      const completion = await this.groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content:
              'You are an expert in productivity and team collaboration. You generate practical and actionable suggestions.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        model: 'llama-3.1-8b-instant',
        temperature: 0.6,
        max_tokens: 400,
      });

      const response = completion.choices[0]?.message?.content || '{}';

      try {
        const parsedResponse = JSON.parse(response);
        return {
          productivity: parsedResponse.productivity || ['Optimize your daily schedule'],
          collaboration: parsedResponse.collaboration || ['Improve team communication'],
          tasks: parsedResponse.tasks || ['Prioritize important tasks'],
          insights: parsedResponse.insights || ['Analyze productivity patterns'],
          priority: parsedResponse.priority || 'medium',
        };
      } catch (parseError) {
        return {
          productivity: ['Schedule focus sessions', 'Use Pomodoro technique'],
          collaboration: ['Organize regular stand-ups', 'Share progress updates'],
          tasks: ['Break down large projects', 'Set clear deadlines'],
          insights: ['Your team is very productive', 'Meetings are efficient'],
          priority: 'medium',
        };
      }
    } catch (error) {
      console.error('❌ Error generating smart suggestions:', error);
      return {
        productivity: ['Default suggestion - Optimize your workflow'],
        collaboration: ['Default suggestion - Improve communication'],
        tasks: ['Default suggestion - Organize your priorities'],
        insights: ['Default suggestion - Analyze your performance'],
        priority: 'low',
      };
    }
  }

  // Simple productivity pattern analysis
  async analyzeProductivityPatterns(userId: string, workspaceId: string): Promise<AIInsight[]> {
    try {
      // ✅ Check cache before hitting DB
      const cached = await this.getCachedInsights(userId, workspaceId);
      if (cached) {
        return cached;
      }

      const activityQuery = `
                SELECT EXTRACT(HOUR FROM created_at) as hour,
          activity_type,
          COUNT(*) as count,
          AVG(duration) as avg_duration
                FROM activities
                WHERE user_id = $1
                  AND workspace_id = $2
                  AND created_at >= NOW() - INTERVAL '7 days'
                GROUP BY EXTRACT (HOUR FROM created_at), activity_type
                ORDER BY count DESC
                    LIMIT 20
            `;

      const result = await pgPool.query(activityQuery, [userId, workspaceId]);

      if (result.rows.length === 0) {
        return this.getDefaultInsights();
      }

      const insights: AIInsight[] = [];

      // Analyze peak hours (without ML)
      const hourlyActivity = this.analyzeSimplePatterns(result.rows);
      insights.push(...hourlyActivity);

      // Generate suggestions with Groq
      const aiSuggestions = await this.generateAISuggestions(result.rows);
      if (aiSuggestions) {
        insights.push(aiSuggestions);
      }

      // ✅ Cache the insights
      await this.cacheInsights(userId, workspaceId, insights);

      return insights;
    } catch (error) {
      console.error('Error in AI Service analysis:', error);
      return this.getDefaultInsights();
    }
  }

  // AI suggestion generation with Groq
  async generateAISuggestions(activityData: any[]): Promise<AIInsight | null> {
    try {
      const prompt = `Based on this user activity data:
${JSON.stringify(activityData.slice(0, 5))}

Give 1 short and actionable productivity tip (max 100 characters).`;

      const completion = await this.groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are a productivity coach. Respond in English, be concise and actionable.',
          },
          { role: 'user', content: prompt },
        ],
        model: 'llama3-8b-8192',
        temperature: 0.7,
        max_tokens: 150,
      });

      const suggestion = completion.choices[0]?.message?.content;

      if (suggestion) {
        return {
          type: 'recommendation',
          title: '🤖 AI Tip',
          description: suggestion.trim(),
          confidence: 0.7,
          actionable: true,
          data: { source: 'groq', model: 'llama3' },
        };
      }

      return null;
    } catch (error) {
      console.error('Error generating AI suggestions:', error);
      return null;
    }
  }

  // Message sentiment analysis with Hugging Face
  async analyzeSentiment(messages: string[]): Promise<{ mood: number; energy: number }> {
    try {
      if (messages.length === 0) {
        return { mood: 5, energy: 5 };
      }

      // Take the last 5 messages for analysis
      const recentMessages = messages.slice(-5).join(' ');

      const result = await this.hf.textClassification({
        model: 'cardiffnlp/twitter-roberta-base-sentiment-latest',
        inputs: recentMessages,
      });

      // Convert sentiment to scores
      let mood = 5; // Neutral by default
      let energy = 5;

      if (Array.isArray(result)) {
        const sentiment = result[0];
        if (sentiment.label === 'LABEL_2') {
          // Positive
          mood = Math.min(10, 5 + sentiment.score * 5);
          energy = Math.min(10, 5 + sentiment.score * 3);
        } else if (sentiment.label === 'LABEL_0') {
          // Negative
          mood = Math.max(1, 5 - sentiment.score * 4);
          energy = Math.max(1, 5 - sentiment.score * 2);
        }
      }

      return { mood: Math.round(mood), energy: Math.round(energy) };
    } catch (error) {
      console.error('Error analyzing sentiment:', error);
      return { mood: 5, energy: 5 }; // Neutral fallback
    }
  }

  // Basic team suggestions
  async generateTeamSuggestions(context: any): Promise<string> {
    const suggestions = [
      '💡 Organize daily 10-minute stand-ups to improve communication',
      '🎯 Create collective 25-minute focus sessions (Pomodoro)',
      '📊 Share weekly goals at sprint start',
      '🤝 Plan weekly retrospectives to identify improvements',
      '⚡ Use thematic channels to organize discussions',
      '🏆 Celebrate small team wins every Friday',
      '📝 Document best practices for sharing',
      '🔄 Rotate meeting leadership among team members',
    ];

    // Smart selection based on context
    if (context.activeUsers < 3) {
      return suggestions[Math.floor(Math.random() * 4)]; // Small team suggestions
    } else {
      return suggestions[4 + Math.floor(Math.random() * 4)]; // Larger team suggestions
    }
  }

  // Simple collaboration analysis
  async analyzeCollaborationEffectiveness(workspaceId: string): Promise<AIInsight[]> {
    try {
      const collaborationQuery = `
                SELECT COUNT(DISTINCT user_id)            as active_users,
                       COUNT(*)                           as total_messages,
                       COUNT(*) / COUNT(DISTINCT user_id) as messages_per_user
                FROM messages
                WHERE workspace_id = $1
                  AND created_at >= NOW() - INTERVAL '24 hours'
            `;

      const result = await pgPool.query(collaborationQuery, [workspaceId]);
      const stats = result.rows[0];

      const insights: AIInsight[] = [];

      if (stats.active_users >= 2) {
        const avgMessages = parseFloat(stats.messages_per_user);

        if (avgMessages > 10) {
          insights.push({
            type: 'collaboration',
            title: '🔥 Great Communication',
            description: `${stats.active_users} active people with ${Math.round(avgMessages)} messages per person. Team is on fire!`,
            confidence: 0.85,
            actionable: false,
            data: { activeUsers: stats.active_users, avgMessages },
          });
        } else if (avgMessages < 3) {
          insights.push({
            type: 'collaboration',
            title: '💬 Encourage Exchanges',
            description: 'Team seems quiet. Start a discussion or ask a question!',
            confidence: 0.7,
            actionable: true,
            data: { suggestion: 'start_discussion' },
          });
        }
      }

      return insights;
    } catch (error) {
      console.error('Error analyzing collaboration:', error);
      return [];
    }
  }

  // Simple insights cache
  async getCachedInsights(userId: string, workspaceId: string): Promise<AIInsight[] | null> {
    try {
      const cacheKey = `insights-free:${userId}:${workspaceId}`;
      const cached = await redisClient.get(cacheKey);
      return cached ? JSON.parse(cached as string) : null;
    } catch (error) {
      return null;
    }
  }

  async cacheInsights(userId: string, workspaceId: string, insights: AIInsight[]): Promise<void> {
    try {
      const cacheKey = `insights-free:${userId}:${workspaceId}`;
      await redisClient.setex(cacheKey, 1800, JSON.stringify(insights)); // 30 minutes cache
    } catch (error) {
      console.error('Error caching insights:', error);
    }
  }

  // Method for personalized recommendations
  async getPersonalizedRecommendations(
    userId: string,
    workspaceId: string,
    category: string = 'productivity'
  ): Promise<AIInsight[]> {
    try {
      // Use existing method
      const insights = await this.analyzeProductivityPatterns(userId, workspaceId);

      // Filter by category if necessary
      if (category !== 'productivity') {
        return insights.filter(insight => insight.type === category);
      }

      return insights;
    } catch (error) {
      console.error('Error getting personalized recommendations:', error);
      return this.getDefaultInsights();
    }
  }

  // Method for work schedule optimization
  async optimizeWorkSchedule(
    userId: string,
    workspaceId: string,
    preferences: any,
    constraints: any
  ): Promise<any> {
    try {
      // Analyze existing patterns
      const insights = await this.analyzeProductivityPatterns(userId, workspaceId);

      // TODO: Implement optimization logic
      return {
        insights,
        optimizedSchedule: null,
        message: 'Work schedule optimization not yet implemented',
      };
    } catch (error) {
      console.error('Error optimizing work schedule:', error);
      return { insights: [], optimizedSchedule: null, error: 'Failed to optimize schedule' };
    }
  }

  // Method for anomaly detection
  async detectWorkPatternAnomalies(
    userId: string,
    workspaceId: string,
    threshold: number = 0.8
  ): Promise<any> {
    try {
      // Analyze existing patterns
      const insights = await this.analyzeProductivityPatterns(userId, workspaceId);

      // TODO: Implement anomaly detection
      return {
        insights,
        anomalies: [],
        message: 'Anomaly detection not yet implemented',
      };
    } catch (error) {
      console.error('Error detecting anomalies:', error);
      return { insights: [], anomalies: [], error: 'Failed to detect anomalies' };
    }
  }

  async getServiceStatus(): Promise<any> {
    try {
      return {
        service: 'AI Service',
        status: 'operational',
        models: {
          huggingface: 'available',
          groq: 'available',
        },
        timestamp: new Date(),
      };
    } catch (error) {
      console.error('Error getting service status:', error);
      return {
        service: 'AI Service',
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date(),
      };
    }
  }

  // Analyze the intent of the message
  private async analyzeMessageIntent(message: string): Promise<{
    intent: 'ask_summary' | 'ask_suggestion' | 'ask_analysis' | 'general';
    confidence: number;
    entities: string[];
  }> {
    const lowerMessage = message.toLowerCase();

    // Keywords for different types of intentions
    const summaryKeywords = ['summary', 'resume', 'recap', 'overview', 'synthesis'];
    const suggestionKeywords = [
      'suggestion',
      'help',
      'advice',
      'recommend',
      'what should',
      'how to',
    ];
    const analysisKeywords = [
      'analysis',
      'analyze',
      'statistics',
      'performance',
      'metrics',
      'data',
    ];

    let intent: 'ask_summary' | 'ask_suggestion' | 'ask_analysis' | 'general' = 'general';
    let confidence = 0.5;

    if (summaryKeywords.some(keyword => lowerMessage.includes(keyword))) {
      intent = 'ask_summary';
      confidence = 0.8;
    } else if (suggestionKeywords.some(keyword => lowerMessage.includes(keyword))) {
      intent = 'ask_suggestion';
      confidence = 0.8;
    } else if (analysisKeywords.some(keyword => lowerMessage.includes(keyword))) {
      intent = 'ask_analysis';
      confidence = 0.8;
    }

    return {
      intent,
      confidence,
      entities: this.extractEntities(message),
    };
  }

  // Extract entities from the message
  private extractEntities(message: string): string[] {
    // Simple entity extraction (can be enhanced with NLP)
    const entities: string[] = [];
    const words = message.toLowerCase().split(/\s+/);

    // Detect mentions (@username)
    const mentions = words.filter(word => word.startsWith('@'));
    entities.push(...mentions);

    // Detect hashtags (#topic)
    const hashtags = words.filter(word => word.startsWith('#'));
    entities.push(...hashtags);

    return entities;
  }

  // Build prompts for different types of responses
  private buildSummaryPrompt(message: string, context: any): string {
    return `The user requests a summary regarding: "${message}"
    
    Context:
    - Workspace ID: ${context.workspaceId}
    - Room ID: ${context.roomId}
    - Recent messages available: ${context.recentMessages?.length || 0}
    
    Generate a helpful and concise summary based on available context.`;
  }

  private buildSuggestionPrompt(message: string, context: any): string {
    return `The user asks for suggestions about: "${message}"
    
    Context:
    - Workspace ID: ${context.workspaceId}
    - Room ID: ${context.roomId}
    
    Generate 3-5 practical and actionable suggestions.`;
  }

  private buildAnalysisPrompt(message: string, context: any): string {
    return `The user requests an analysis about: "${message}"
    
    Context:
    - Workspace ID: ${context.workspaceId}
    - Room ID: ${context.roomId}
    
    Generate a structured analysis with insights and recommendations.`;
  }

  private buildGeneralPrompt(message: string, context: any): string {
    return `The user says: "${message}"
    
    Context:
    - Workspace ID: ${context.workspaceId}
    - Room ID: ${context.roomId}
    
    Respond in a helpful and relevant way as SmartCollab's AI assistant.`;
  }

  // Generate contextual suggestions
  private async generateContextualSuggestions(
    messageAnalysis: any,
    context: any
  ): Promise<string[]> {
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
        suggestions.push('🎯 Create a new task', '👥 Schedule team meeting', '📝 Plan objectives');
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

    return suggestions;
  }

  // Simple analysis without ML
  private analyzeSimplePatterns(data: any[]): AIInsight[] {
    const insights: AIInsight[] = [];
    const hourActivity = new Map<number, number>();

    data.forEach(row => {
      const hour = parseInt(row.hour);
      hourActivity.set(hour, (hourActivity.get(hour) || 0) + parseInt(row.count));
    });

    let peakHour = 0;
    let maxActivity = 0;
    hourActivity.forEach((activity, hour) => {
      if (activity > maxActivity) {
        maxActivity = activity;
        peakHour = hour;
      }
    });

    if (maxActivity > 0) {
      insights.push({
        type: 'productivity',
        title: '🕐 Peak Activity Hour',
        description: `Your most productive time is ${peakHour}:00. Schedule important tasks at this time!`,
        confidence: 0.8,
        actionable: true,
        data: { peakHour, activity: maxActivity },
      });
    }

    const activityTypes = data.reduce((acc, row) => {
      acc[row.activity_type] = (acc[row.activity_type] || 0) + parseInt(row.count);
      return acc;
    }, {});

    const totalActivities = Object.values(activityTypes).reduce(
      (sum: number, count: any) => sum + count,
      0
    );
    const focusActivities =
      (activityTypes['focus_session'] || 0) + (activityTypes['document_edit'] || 0);
    const focusRatio = totalActivities > 0 ? focusActivities / totalActivities : 0;

    if (focusRatio > 0.6) {
      insights.push({
        type: 'focus',
        title: '🎯 Excellent Focus',
        description: `${Math.round(focusRatio * 100)}% of your activities are focus-oriented. Keep it up!`,
        confidence: 0.9,
        actionable: false,
        data: { focusRatio },
      });
    } else if (focusRatio < 0.3) {
      insights.push({
        type: 'focus',
        title: '⚠️ Focus Needs Improvement',
        description: `Only ${Math.round(focusRatio * 100)}% focus time. Try 25-minute deep work sessions.`,
        confidence: 0.8,
        actionable: true,
        data: { focusRatio, recommendation: 'pomodoro' },
      });
    }

    return insights;
  }

  // Default insights when not enough data
  private getDefaultInsights(): AIInsight[] {
    return [
      {
        type: 'productivity',
        title: '🚀 Start Your Journey',
        description: 'Use SmartCollab for a few days to unlock personalized insights!',
        confidence: 0.5,
        actionable: true,
        data: { isDefault: true },
      },
      {
        type: 'focus',
        title: '💡 Daily Tip',
        description: 'Try the Pomodoro technique: 25min focus + 5min break.',
        confidence: 0.9,
        actionable: true,
        data: { tip: 'pomodoro' },
      },
    ];
  }
}

export default new AIService();
