import React, { useState, useRef, useEffect } from 'react';
import EmojiPicker, { EmojiClickData } from 'emoji-picker-react';
import { Smile } from 'lucide-react';

interface EmojiPickerProps {
  onEmojiSelect: (emoji: string) => void;
  isOpen: boolean;
  onToggle: () => void;
  position?: 'top' | 'bottom';
}

export const EmojiPickerCustom: React.FC<EmojiPickerProps> = ({
  onEmojiSelect,
  isOpen,
  onToggle,
  position = 'bottom'
}) => {
  const pickerRef = useRef<HTMLDivElement>(null);

  // Fermer le picker si on clique à l'extérieur
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        onToggle();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onToggle]);

  const handleEmojiClick = (emojiData: EmojiClickData) => {
    onEmojiSelect(emojiData.emoji);
    onToggle();
  };

  return (
    <div className="relative" ref={pickerRef}>
      <button
        onClick={onToggle}
        className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
        title="Ajouter une réaction"
      >
        <Smile className="w-5 h-5" />
      </button>

      {isOpen && (
        <div
          className={`absolute z-50 ${
            position === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}
        >
          <EmojiPicker
            onEmojiClick={handleEmojiClick}
            autoFocusSearch={false}
            searchDisabled={false}
            skinTonesDisabled={false}
            width={350}
            height={400}
          />
        </div>
      )}
    </div>
  );
};
