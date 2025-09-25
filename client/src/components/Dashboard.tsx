import React from 'react';
import { motion } from 'framer-motion';
import { 
  BarChart3, 
  Brain, 
  Users, 
  Clock, 
  Target, 
  Zap,
  TrendingUp,
  MessageSquare,
  FileText,
  Calendar
} from 'lucide-react';
import { 
  useCurrentUser, 
  useProductivityMetrics, 
  useAIData,
  useActiveUsers 
} from '../store/appStore';

// Dashboard Card Component
interface DashboardCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ComponentType<any>;
  color: string;
  trend?: 'up' | 'down' | 'stable';
  trendValue?: string;
}

const DashboardCard: React.FC<DashboardCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
  trend,
  trendValue
}) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700"
  >
    <div className="flex items-start justify-between">
      <div className="flex-1">
        <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
          {title}
        </p>
        <p className="text-2xl font-bold text-gray-900 dark:text-white mt-2">
          {value}
        </p>
        {subtitle && (
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {subtitle}
          </p>
        )}
        {trend && trendValue && (
          <div className="flex items-center mt-2 gap-1">
            <TrendingUp 
              className={`w-4 h-4 ${
                trend === 'up' ? 'text-green-500' : 
                trend === 'down' ? 'text-red-500' : 
                'text-gray-500'
              }`} 
            />
            <span className={`text-sm font-medium ${
              trend === 'up' ? 'text-green-600' : 
              trend === 'down' ? 'text-red-600' : 
              'text-gray-600'
            }`}>
              {trendValue}
            </span>
          </div>
        )}
      </div>
      <div className={`p-3 rounded-lg ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
    </div>
  </motion.div>
);

// AI Insight Card Component
interface AIInsightCardProps {
  insight: {
    title: string;
    description: string;
    confidence: number;
    actionable: boolean;
    type: string;
  };
}

const AIInsightCard: React.FC<AIInsightCardProps> = ({ insight }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    className="bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-xl p-4 border border-purple-200 dark:border-purple-700"
  >
    <div className="flex items-start gap-3">
      <div className="p-2 rounded-lg bg-purple-500">
        <Brain className="w-4 h-4 text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-gray-900 dark:text-white text-sm">
          {insight.title}
        </h4>
        <p className="text-gray-600 dark:text-gray-300 text-sm mt-1">
          {insight.description}
        </p>
        <div className="flex items-center justify-between mt-3">
          <span className="text-xs text-purple-600 dark:text-purple-400 font-medium">
            {Math.round(insight.confidence * 100)}% confidence
          </span>
          {insight.actionable && (
            <button className="text-xs bg-purple-500 text-white px-2 py-1 rounded hover:bg-purple-600">
              Take Action
            </button>
          )}
        </div>
      </div>
    </div>
  </motion.div>
);

// Quick Actions Component
const QuickActions: React.FC = () => {
  const quickActions = [
    {
      name: 'Start Focus Session',
      icon: Target,
      color: 'bg-green-500',
      action: () => console.log('Start focus session')
    },
    {
      name: 'Join Team Chat',
      icon: MessageSquare,
      color: 'bg-blue-500',
      action: () => console.log('Join chat')
    },
    {
      name: 'Create Document',
      icon: FileText,
      color: 'bg-orange-500',
      action: () => console.log('Create document')
    },
    {
      name: 'Schedule Meeting',
      icon: Calendar,
      color: 'bg-purple-500',
      action: () => console.log('Schedule meeting')
    }
  ];

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        Quick Actions
      </h3>
      <div className="grid grid-cols-2 gap-3">
        {quickActions.map((action, index) => (
          <motion.button
            key={action.name}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            onClick={action.action}
            className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-500 transition-colors group"
          >
            <div className={`p-2 rounded-lg ${action.color} group-hover:scale-110 transition-transform`}>
              <action.icon className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {action.name}
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
};

// Main Dashboard Component
const Dashboard: React.FC = () => {
  const currentUser = useCurrentUser();
  const { todayMetrics } = useProductivityMetrics();
  const { insights } = useAIData();
  const activeUsers = useActiveUsers();

  const formatFocusTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const cards = [
    {
      title: 'Focus Time Today',
      value: formatFocusTime(todayMetrics.focusTime),
      subtitle: 'Deep work sessions',
      icon: Clock,
      color: 'bg-blue-500',
      trend: 'up' as const,
      trendValue: '+15% from yesterday'
    },
    {
      title: 'Productivity Score',
      value: `${Math.round(todayMetrics.productivityScore * 100)}%`,
      subtitle: 'Today\'s performance',
      icon: Zap,
      color: 'bg-green-500',
      trend: 'up' as const,
      trendValue: '+8% this week'
    },
    {
      title: 'Tasks Completed',
      value: todayMetrics.tasksCompleted,
      subtitle: 'Out of 8 planned',
      icon: Target,
      color: 'bg-purple-500',
      trend: 'stable' as const,
      trendValue: 'On track'
    },
    {
      title: 'Team Members',
      value: activeUsers.length,
      subtitle: 'Currently online',
      icon: Users,
      color: 'bg-orange-500',
      trend: 'up' as const,
      trendValue: '+2 since morning'
    }
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Welcome Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Welcome back, {currentUser?.username || 'User'}! 👋
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Here's what's happening with your productivity today.
        </p>
      </motion.div>


      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {cards.map((card, index) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
          >
            <DashboardCard {...card} />
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* AI Insights */}
        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-2 mb-4">
              <Brain className="w-5 h-5 text-purple-500" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                AI Insights
              </h3>
            </div>
            
            {insights.length > 0 ? (
              <div className="space-y-4">
                {insights.slice(0, 3).map((insight, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <AIInsightCard insight={insight} />
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Brain className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500 dark:text-gray-400">
                  AI is analyzing your patterns...
                </p>
                <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                  Insights will appear as you use SmartCollab
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div>
          <QuickActions />
          
          {/* Recent Activity */}
          <div className="mt-6 bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Recent Activity
            </h3>
            <div className="space-y-3">
              <div className="flex items-center gap-3 text-sm">
                <div className="w-2 h-2 rounded-full bg-green-500"></div>
                <span className="text-gray-600 dark:text-gray-300">
                  Started focus session at 2:30 PM
                </span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                <span className="text-gray-600 dark:text-gray-300">
                  Completed task: Design review
                </span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                <span className="text-gray-600 dark:text-gray-300">
                  AI suggested a break
                </span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                <span className="text-gray-600 dark:text-gray-300">
                  Joined team collaboration
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
