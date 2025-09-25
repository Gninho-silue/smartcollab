import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { User, Workspace, ProductivityMetrics, Notification, AIInsight, LoadingStates, CursorData, ChatMessage, ChatRoom } from '../types';


// Main App Store
interface AppState {
  // Connection state
  connected: boolean;
  isReconnecting: boolean;
  reconnectAttempts: number;

  // User state
  currentUser: User | null;
  currentWorkspace: Workspace | null;
  
  // Collaboration state
  activeUsers: User[];
  chatMessages: ChatMessage[];
  chatRooms: ChatRoom[];
  cursors: Map<string, CursorData>;
  
  // Document state
  documentContent: string;
  documentVersion: number;
  isEditing: boolean;
  
  // Focus state
  focusMode: {
    active: boolean;
    startTime?: Date;
    duration?: number;
    activity?: string;
  };
  
  // Productivity state
  todayMetrics: ProductivityMetrics;
  weeklyTrends: any[];
  
  // Notifications
  notifications: Notification[];
  unreadCount: number;
  
  // AI Insights
  aiInsights: AIInsight[];
  aiSuggestions: string[];
  
  // UI state
  sidebarOpen: boolean;
  activeView: 'chat' | 'documents' | 'analytics' | 'settings';
  theme: 'light' | 'dark';
  
  // Loading states
  loadingStates: LoadingStates;

  // Actions
  setConnected: (connected: boolean) => void;
  setReconnecting: (reconnecting: boolean, attempts?: number) => void;
  setCurrentUser: (user: User | null) => void;
  updateUser: (userData: Partial<User>) => void;
  setCurrentWorkspace: (workspace: Workspace | null) => void;
  
  // Computed values
  get isAuthenticated(): boolean;
  updateActiveUsers: (users: User[]) => void;
  addChatMessage: (message: ChatMessage) => void;
  updateChatMessage: (messageId: string, updates: Partial<ChatMessage>) => void;
  deleteChatMessage: (messageId: string) => void;
  setChatRooms: (rooms: ChatRoom[]) => void;
  updateCursor: (userId: string, cursor: CursorData) => void;
  removeCursor: (userId: string) => void;
  updateDocumentContent: (content: string, version: number) => void;
  setIsEditing: (editing: boolean) => void;
  startFocusSession: (duration: number, activity: string) => void;
  endFocusSession: () => void;
  updateTodayMetrics: (metrics: Partial<ProductivityMetrics>) => void;
  addNotification: (notification: Notification) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  addAIInsight: (insight: AIInsight) => void;
  addAISuggestion: (suggestion: string) => void;
  setSidebarOpen: (open: boolean) => void;
  setActiveView: (view: 'chat' | 'documents' | 'analytics' | 'settings') => void;
  setTheme: (theme: 'light' | 'dark') => void;
  setLoadingState: (key: keyof AppState['loadingStates'], loading: boolean) => void;
  resetState: () => void;
}

// Create the store
export const useAppStore = create<AppState>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        connected: false,
        isReconnecting: false,
        reconnectAttempts: 0,
        currentUser: null,
        currentWorkspace: null,
        activeUsers: [],
        chatMessages: [],
        chatRooms: [],
        cursors: new Map(),
        documentContent: '',
        documentVersion: 0,
        isEditing: false,
        focusMode: {
          active: false,
        },
        todayMetrics: {
          focusTime: 0,
          tasksCompleted: 0,
          interruptions: 0,
          collaborationScore: 0,
          productivityScore: 0,
          moodScore: 5,
          energyLevel: 5,
        },
        weeklyTrends: [],
        notifications: [],
        unreadCount: 0,
        aiInsights: [],
        aiSuggestions: [],
        sidebarOpen: true,
        activeView: 'chat',
        theme: 'light',
        loadingStates: {
          metrics: false,
          insights: false,
          notifications: false,
        },

        // Actions
        setConnected: (connected) => set({ connected }),
        
        setReconnecting: (isReconnecting, reconnectAttempts) => 
          set({ isReconnecting, reconnectAttempts: reconnectAttempts ?? get().reconnectAttempts }),
        
        setCurrentUser: (currentUser) => set({ currentUser }),
        
        updateUser: (userData) => set((state) => ({
          currentUser: state.currentUser ? { ...state.currentUser, ...userData } : null
        })),
        
        setCurrentWorkspace: (currentWorkspace) => set({ currentWorkspace }),
        
        updateActiveUsers: (activeUsers) => set({ activeUsers }),
        
        addChatMessage: (message) => set((state) => ({
          chatMessages: [...state.chatMessages, message]
        })),
        updateChatMessage: (messageId, updates) => set((state) => ({
          chatMessages: state.chatMessages.map(msg => 
            msg.id === messageId ? { ...msg, ...updates } : msg
          )
        })),
        deleteChatMessage: (messageId) => set((state) => ({
          chatMessages: state.chatMessages.filter(msg => msg.id !== messageId)
        })),
        setChatRooms: (rooms) => set({ chatRooms: rooms }),
        
        updateCursor: (userId, cursor) => {
          const cursors = new Map(get().cursors);
          cursors.set(userId, cursor);
          set({ cursors });
        },
        
        removeCursor: (userId) => {
          const cursors = new Map(get().cursors);
          cursors.delete(userId);
          set({ cursors });
        },
        
        updateDocumentContent: (documentContent, documentVersion) => 
          set({ documentContent, documentVersion }),
        
        setIsEditing: (isEditing) => set({ isEditing }),
        
        startFocusSession: (duration, activity) => 
          set({
            focusMode: {
              active: true,
              startTime: new Date(),
              duration,
              activity,
            },
          }),
        
        endFocusSession: () => 
          set({
            focusMode: {
              active: false,
              startTime: undefined,
              duration: undefined,
              activity: undefined,
            },
          }),
        
        updateTodayMetrics: (metricsUpdate) => {
          const currentMetrics = get().todayMetrics;
          set({
            todayMetrics: {
              ...currentMetrics,
              ...metricsUpdate,
            },
          });
        },
        
        addNotification: (notification) => {
          const notifications = get().notifications;
          const newNotifications = [notification, ...notifications];
          const unreadCount = newNotifications.filter(n => !n.read).length;
          set({ notifications: newNotifications, unreadCount });
        },
        
        markNotificationRead: (notificationId) => {
          const notifications = get().notifications.map(n =>
            n.id === notificationId ? { ...n, read: true } : n
          );
          const unreadCount = notifications.filter(n => !n.read).length;
          set({ notifications, unreadCount });
        },
        
        markAllNotificationsRead: () => {
          const notifications = get().notifications.map(n => ({ ...n, read: true }));
          set({ notifications, unreadCount: 0 });
        },
        
        addAIInsight: (insight) => {
          const aiInsights = get().aiInsights;
          set({ aiInsights: [insight, ...aiInsights.slice(0, 9)] }); // Keep only last 10
        },
        
        addAISuggestion: (suggestion) => {
          const aiSuggestions = get().aiSuggestions;
          set({ aiSuggestions: [suggestion, ...aiSuggestions.slice(0, 4)] }); // Keep only last 5
        },
        
        setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
        
        setActiveView: (activeView) => set({ activeView }),
        
        setTheme: (theme) => set({ theme }),
        
        setLoadingState: (key, loading) => {
          const loadingStates = { ...get().loadingStates };
          loadingStates[key] = loading;
          set({ loadingStates });
        },
        
        resetState: () => set({
          connected: false,
          isReconnecting: false,
          reconnectAttempts: 0,
          currentUser: null,
          currentWorkspace: null,
          activeUsers: [],
          chatMessages: [],
          chatRooms: [],
          cursors: new Map(),
          documentContent: '',
          documentVersion: 0,
          isEditing: false,
          focusMode: { active: false },
          notifications: [],
          unreadCount: 0,
          aiInsights: [],
          aiSuggestions: [],
          loadingStates: {
            metrics: false,
            insights: false,
            notifications: false,
          },
        }),
        
        // Computed values
        get isAuthenticated() {
          return this.currentUser !== null;
        },
      }),
      {
        name: 'smartcollab-storage',
        partialize: (state) => ({
          theme: state.theme,
          sidebarOpen: state.sidebarOpen,
          currentUser: state.currentUser,
          todayMetrics: state.todayMetrics,
        }),
      }
    ),
    {
      name: 'SmartCollab Store',
    }
  )
);

// Selectors for computed values
export const useConnectionStatus = () => useAppStore(state => ({
  connected: state.connected,
  isReconnecting: state.isReconnecting,
  reconnectAttempts: state.reconnectAttempts,
}));

export const useCurrentUser = () => useAppStore(state => state.currentUser);

export const useActiveUsers = () => useAppStore(state => state.activeUsers);

export const useChatMessages = () => useAppStore(state => state.chatMessages);
export const useChatRooms = () => useAppStore(state => state.chatRooms);

export const useCursors = () => useAppStore(state => state.cursors);

export const useDocumentState = () => useAppStore(state => ({
  content: state.documentContent,
  version: state.documentVersion,
  isEditing: state.isEditing,
}));

export const useFocusMode = () => useAppStore(state => state.focusMode);

export const useProductivityMetrics = () => useAppStore(state => ({
  todayMetrics: state.todayMetrics,
  weeklyTrends: state.weeklyTrends,
}));

export const useNotifications = () => useAppStore(state => ({
  notifications: state.notifications,
  unreadCount: state.unreadCount,
}));

export const useAIData = () => useAppStore(state => ({
  insights: state.aiInsights,
  suggestions: state.aiSuggestions,
}));

export const useUIState = () => useAppStore(state => ({
  sidebarOpen: state.sidebarOpen,
  activeView: state.activeView,
  theme: state.theme,
  loadingStates: state.loadingStates,
}));

// Action selectors
export const useAppActions = () => useAppStore(state => ({
  setConnected: state.setConnected,
  setReconnecting: state.setReconnecting,
  setCurrentUser: state.setCurrentUser,
  setCurrentWorkspace: state.setCurrentWorkspace,
  updateActiveUsers: state.updateActiveUsers, 
  addChatMessage: state.addChatMessage,
  updateChatMessage: state.updateChatMessage,
  deleteChatMessage: state.deleteChatMessage,
  setChatRooms: state.setChatRooms,
  updateCursor: state.updateCursor,
  removeCursor: state.removeCursor,
  updateDocumentContent: state.updateDocumentContent,
  setIsEditing: state.setIsEditing,
  startFocusSession: state.startFocusSession,
  endFocusSession: state.endFocusSession,
  updateTodayMetrics: state.updateTodayMetrics,
  addNotification: state.addNotification,
  markNotificationRead: state.markNotificationRead,
  markAllNotificationsRead: state.markAllNotificationsRead,
  addAIInsight: state.addAIInsight,
  addAISuggestion: state.addAISuggestion,
  setSidebarOpen: state.setSidebarOpen,
  setActiveView: state.setActiveView,
  setTheme: state.setTheme,
  setLoadingState: state.setLoadingState,
  resetState: state.resetState,
}));
