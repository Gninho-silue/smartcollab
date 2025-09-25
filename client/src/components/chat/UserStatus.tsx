import React from 'react';
import { Circle } from 'lucide-react';

export type UserStatusType = 'online' | 'offline' | 'away' | 'busy' | 'dnd';

interface UserStatusProps {
  status: UserStatusType;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export const UserStatus: React.FC<UserStatusProps> = ({
  status,
  size = 'md',
  showLabel = false,
  className = ''
}) => {
  const getStatusColor = (status: UserStatusType) => {
    switch (status) {
      case 'online':
        return 'text-green-500 dark:text-green-400';
      case 'offline':
        return 'text-gray-400 dark:text-gray-500';
      case 'away':
        return 'text-yellow-500 dark:text-yellow-400';
      case 'busy':
        return 'text-red-500 dark:text-red-400';
      case 'dnd':
        return 'text-red-600 dark:text-red-500';
      default:
        return 'text-gray-400 dark:text-gray-500';
    }
  };

  const getStatusLabel = (status: UserStatusType) => {
    switch (status) {
      case 'online':
        return 'En ligne';
      case 'offline':
        return 'Hors ligne';
      case 'away':
        return 'Absent';
      case 'busy':
        return 'Occupé';
      case 'dnd':
        return 'Ne pas déranger';
      default:
        return 'Inconnu';
    }
  };

  const getSizeClasses = (size: string) => {
    switch (size) {
      case 'sm':
        return 'w-2 h-2';
      case 'md':
        return 'w-3 h-3';
      case 'lg':
        return 'w-4 h-4';
      default:
        return 'w-3 h-3';
    }
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Circle className={`${getSizeClasses(size)} ${getStatusColor(status)} fill-current`} />
      {showLabel && (
        <span className="text-xs text-gray-600 dark:text-gray-400">
          {getStatusLabel(status)}
        </span>
      )}
    </div>
  );
};

// Composant pour afficher le statut dans une liste d'utilisateurs
interface UserStatusBadgeProps {
  status: UserStatusType;
  username: string;
  avatar?: string;
  showAvatar?: boolean;
}

export const UserStatusBadge: React.FC<UserStatusBadgeProps> = ({
  status,
  username,
  avatar,
  showAvatar = true
}) => {
  return (
    <div className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
      {showAvatar && (
        <div className="relative">
          {avatar ? (
            <img
              src={avatar}
              alt={username}
              className="w-8 h-8 rounded-full object-cover"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center">
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                {username.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
          <UserStatus status={status} size="sm" className="absolute -bottom-1 -right-1" />
        </div>
      )}
      
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
          {username}
        </p>
        <UserStatus status={status} size="sm" showLabel />
      </div>
    </div>
  );
};
