import React from 'react';

interface TypingUser {
  userId: string;
  username: string;
  timestamp: Date;
}

interface TypingIndicatorProps {
  typingUsers: TypingUser[];
}

export const TypingIndicator: React.FC<TypingIndicatorProps> = ({ typingUsers }) => {
  if (typingUsers.length === 0) return null;

  return (
    <div className="px-4 py-2 bg-gray-50 border-t border-gray-200">
      <p className="text-sm text-gray-600 italic">
        {typingUsers.map(u => u.username).join(', ')} 
        {typingUsers.length === 1 ? ' est en train de taper...' : ' sont en train de taper...'}
      </p>
    </div>
  );
};
