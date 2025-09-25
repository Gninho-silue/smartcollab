import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Plus, 
  Filter, 
  Search, 
  Calendar, 
  Clock, 
  User, 
  Flag,
  MoreVertical,
  Edit,
  Trash2,
  CheckCircle,
  AlertCircle,
  Eye,
  TrendingUp
} from 'lucide-react';
import { TaskCreationModal } from './TaskCreationModal';
import { TaskEditModal } from './TaskEditModal';
import taskService from '../../services/taskService';
import { Task } from '../../types';
import toast from 'react-hot-toast';

interface TaskBoardProps {
  workspaceId: string;
  userId?: string;
}

export const TaskBoard: React.FC<TaskBoardProps> = ({
  workspaceId,
  userId
}) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [analytics, setAnalytics] = useState<any>(null);

  const statusColumns = [
    { id: 'todo', title: 'À faire', color: 'bg-gray-100 dark:bg-gray-700' },
    { id: 'in_progress', title: 'En cours', color: 'bg-blue-100 dark:bg-blue-900' },
    { id: 'review', title: 'En révision', color: 'bg-yellow-100 dark:bg-yellow-900' },
    { id: 'done', title: 'Terminé', color: 'bg-green-100 dark:bg-green-900' }
  ];

  const priorityColors = {
    low: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
    medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
    high: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300',
    urgent: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
  };

  const priorityIcons = {
    low: '🟢',
    medium: '🟡',
    high: '🟠',
    urgent: '🔴'
  };

  // Charger les tâches
  const fetchTasks = async () => {
    try {
      const tasks = await taskService.getWorkspaceTasks(workspaceId);
      setTasks(tasks);
    } catch (error) {
      console.error('Error fetching tasks:', error);
      toast.error('Erreur lors du chargement des tâches');
    } finally {
      setIsLoading(false);
    }
  };

  // Charger les analytics
  const fetchAnalytics = async () => {
    try {
      const analyticsData = await taskService.getTaskAnalytics(workspaceId, userId);
      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Error fetching analytics:', error);
    }
  };

  useEffect(() => {
    fetchTasks();
    fetchAnalytics();
  }, [workspaceId, userId]);

  const handleTaskCreated = (newTask: Task) => {
    setTasks(prev => [...prev, newTask]);
    fetchAnalytics(); // Refresh analytics
  };

  const handleStatusChange = async (taskId: string, newStatus: string) => {
    try {
      // Utiliser la méthode changeTaskStatus du service
      const updatedTask = await taskService.changeTaskStatus(taskId, newStatus);
      
      setTasks(prev => prev.map(task => 
        task.id === taskId ? updatedTask : task
      ));

      toast.success('Statut de la tâche mis à jour');
      fetchAnalytics(); // Refresh analytics

    } catch (error) {
      console.error('Error updating task status:', error);
      toast.error('Erreur lors de la mise à jour');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette tâche ?')) {
      try {
        await taskService.deleteTask(taskId);
        setTasks(prev => prev.filter(task => task.id !== taskId));
        toast.success('Tâche supprimée avec succès');
        fetchAnalytics(); // Refresh analytics
      } catch (error: any) {
        console.error('Error deleting task:', error);
        const errorMessage = error.message || 'Erreur lors de la suppression';
        toast.error(`Erreur: ${errorMessage}`);
      }
    }
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setShowEditModal(true);
  };

  const handleTaskUpdated = (updatedTask: Task) => {
    setTasks(prev => prev.map(task => 
      task.id === updatedTask.id ? updatedTask : task
    ));
    fetchAnalytics(); // Refresh analytics
    setShowEditModal(false);
    setEditingTask(null);
  };

  const filteredTasks = tasks.filter(task => {
    const matchesSearch = task.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (task.description && task.description.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = filterStatus === 'all' || task.status === filterStatus;
    const matchesPriority = filterPriority === 'all' || task.priority === filterPriority;
    
    return matchesSearch && matchesStatus && matchesPriority;
  });

  const getTasksByStatus = (status: string) => {
    return filteredTasks.filter(task => task.status === status);
  };

  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const isOverdue = (dueDate: Date | string) => {
    return new Date(dueDate) < new Date() && new Date(dueDate).toDateString() !== new Date().toDateString();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header avec Analytics */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-gray-700">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Tableau des Tâches
          </h2>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all duration-200 flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Nouvelle tâche
          </button>
        </div>

        {/* Analytics Cards */}
        {analytics && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                <span className="text-sm font-medium text-blue-600">Total</span>
              </div>
              <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                {analytics.totalTasks}
              </p>
            </div>
            
            <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span className="text-sm font-medium text-green-600">Terminées</span>
              </div>
              <p className="text-2xl font-bold text-green-700 dark:text-green-300">
                {analytics.completedTasks}
              </p>
            </div>
            
            <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-yellow-600" />
                <span className="text-sm font-medium text-yellow-600">En cours</span>
              </div>
              <p className="text-2xl font-bold text-yellow-700 dark:text-yellow-300">
                {analytics.inProgressTasks}
              </p>
            </div>
            
            <div className="bg-red-50 dark:bg-red-900/20 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <span className="text-sm font-medium text-red-600">En retard</span>
              </div>
              <p className="text-2xl font-bold text-red-700 dark:text-red-300">
                {analytics.overdueTasks}
              </p>
            </div>
          </div>
        )}

        {/* Filtres */}
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-64">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Rechercher une tâche..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
          </div>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="all">Tous les statuts</option>
            <option value="todo">À faire</option>
            <option value="in_progress">En cours</option>
            <option value="review">En révision</option>
            <option value="done">Terminé</option>
          </select>

          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
          >
            <option value="all">Toutes les priorités</option>
            <option value="urgent">Urgente</option>
            <option value="high">Élevée</option>
            <option value="medium">Moyenne</option>
            <option value="low">Faible</option>
          </select>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statusColumns.map((column) => (
          <div key={column.id} className={`rounded-xl p-4 ${column.color}`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900 dark:text-white">
                {column.title}
              </h3>
              <span className="bg-white/50 dark:bg-gray-800/50 text-gray-700 dark:text-gray-300 px-2 py-1 rounded-full text-sm">
                {getTasksByStatus(column.id).length}
              </span>
            </div>

            <div className="space-y-3">
              <AnimatePresence>
                {getTasksByStatus(column.id).map((task) => (
                  <motion.div
                    key={task.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="bg-white dark:bg-gray-800 rounded-lg p-4 shadow-sm border border-gray-200 dark:border-gray-700 cursor-pointer hover:shadow-md transition-shadow"
                  >
                    {/* Priority Badge */}
                    <div className="flex items-center justify-between mb-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${priorityColors[task.priority]}`}>
                        {priorityIcons[task.priority]} {task.priority.toUpperCase()}
                      </span>
                      <div className="flex items-center gap-1">
                        <button 
                          onClick={() => handleEditTask(task)}
                          className="p-1 hover:bg-blue-100 dark:hover:bg-blue-900 rounded transition-colors"
                          title="Modifier la tâche"
                        >
                          <Edit className="w-4 h-4 text-blue-500" />
                        </button>
                        <button 
                          onClick={() => handleDeleteTask(task.id)}
                          className="p-1 hover:bg-red-100 dark:hover:bg-red-900 rounded transition-colors"
                          title="Supprimer la tâche"
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </button>
                      </div>
                    </div>

                    {/* Task Title */}
                    <h4 className="font-medium text-gray-900 dark:text-white mb-2 line-clamp-2">
                      {task.title}
                    </h4>

                    {/* Task Details */}
                    <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                      {task.description && (
                        <p className="line-clamp-2">{task.description}</p>
                      )}

                      {task.assigned_to && (
                        <div className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          <span>{task.assigned_to}</span>
                        </div>
                      )}

                      {task.estimated_time && (
                        <div className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{formatTime(task.estimated_time / 60)}</span>
                        </div>
                      )}

                      {task.due_date && (
                        <div className={`flex items-center gap-1 ${isOverdue(task.due_date) ? 'text-red-600 dark:text-red-400' : ''}`}>
                          <Calendar className="w-3 h-3" />
                          <span>{formatDate(task.due_date)}</span>
                          {isOverdue(task.due_date) && <AlertCircle className="w-3 h-3" />}
                        </div>
                      )}

                      {/* Tags */}
                      {task.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {task.tags.slice(0, 2).map((tag, index) => (
                            <span
                              key={index}
                              className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded text-xs"
                            >
                              {tag}
                            </span>
                          ))}
                          {task.tags.length > 2 && (
                            <span className="text-xs text-gray-500">
                              +{task.tags.length - 2}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Status Change Buttons */}
                    {column.id !== 'done' && (
                      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                        <button
                          onClick={() => {
                            const nextStatus = column.id === 'todo' ? 'in_progress' :
                                             column.id === 'in_progress' ? 'review' :
                                             column.id === 'review' ? 'done' : 'done';
                            handleStatusChange(task.id, nextStatus);
                          }}
                          className="w-full py-1 px-3 bg-blue-500 text-white text-sm rounded hover:bg-blue-600 transition-colors"
                        >
                          {column.id === 'todo' ? 'Commencer' :
                           column.id === 'in_progress' ? 'Mettre en révision' :
                           column.id === 'review' ? 'Marquer comme terminé' : 'Suivant'}
                        </button>
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
        ))}
      </div>

      {/* Task Creation Modal */}
      <TaskCreationModal
        isVisible={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        workspaceId={workspaceId}
        onTaskCreated={handleTaskCreated}
      />

      {/* Task Edit Modal */}
      <TaskEditModal
        isVisible={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setEditingTask(null);
        }}
        task={editingTask || null}
        onTaskUpdated={handleTaskUpdated}
      />
    </div>
  );
};
