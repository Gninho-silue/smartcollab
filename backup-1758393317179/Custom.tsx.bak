import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Eye, EyeOff, Check, X } from "lucide-react";

export const CustomInput = ({ 
    id, 
    type = 'text', 
    value, 
    onChange, 
    onBlur,
    placeholder, 
    icon: Icon, 
    error, 
    disabled = false,
    showPassword,
    onTogglePassword,
    autoComplete
  }: {
    id: string;
    type?: string;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void;
    placeholder: string;
    icon: React.ElementType;
    error: string;
    disabled?: boolean;
    showPassword?: boolean;
    onTogglePassword?: () => void;
    autoComplete?: string;
  }) => {
    const [isFocused, setIsFocused] = useState(false);
    const hasError = error && error.length > 0;
    const isValid = value && value.length > 0 && !hasError;
  
    return (
      <div className="space-y-2">
        <div className="relative group">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none z-10">
            <motion.div
              animate={{ 
                scale: isFocused ? 1.1 : 1,
                color: hasError ? '#ef4444' : isValid ? '#10b981' : isFocused ? '#3b82f6' : '#9ca3af'
              }}
              transition={{ duration: 0.2 }}
            >
              <Icon className="h-5 w-5" />
            </motion.div>
          </div>
  
          <input
            id={id}
            type={type}
            value={value}
            onChange={onChange}
            onFocus={() => setIsFocused(true)}
            onBlur={(e) => {
              setIsFocused(false);
              onBlur?.(e);
            }}
            className={`
              block w-full pl-12 ${onTogglePassword ? 'pr-20' : 'pr-12'} py-4 
              border-2 rounded-2xl shadow-lg
              bg-white/70 dark:bg-gray-800/70 backdrop-blur-xl
              border-gray-200/50 dark:border-gray-600/50
              text-gray-900 dark:text-white placeholder-gray-400
              transition-all duration-300 ease-out
              focus:outline-none focus:ring-0
              focus:border-blue-400 focus:bg-white/80 dark:focus:bg-gray-800/80
              focus:shadow-xl focus:shadow-blue-500/10
              hover:border-gray-300/70 dark:hover:border-gray-500/70
              hover:shadow-lg hover:bg-white/75 dark:hover:bg-gray-800/75
              group-hover:scale-[1.01]
              ${hasError ? 'border-red-400/70 bg-red-50/50 dark:bg-red-900/10' : ''}
              ${isValid ? 'border-green-400/70 bg-green-50/30 dark:bg-green-900/10' : ''}
              ${disabled ? 'opacity-60 cursor-not-allowed' : 'cursor-text'}
            `}
            placeholder={placeholder}
            disabled={disabled}
            autoComplete={autoComplete}
          />
  
          {onTogglePassword && (
            <motion.button
              type="button"
              onClick={onTogglePassword}
              className="absolute inset-y-0 right-12 flex items-center px-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              disabled={disabled}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <AnimatePresence mode="wait">
                {showPassword ? (
                  <motion.div
                    key="eyeoff"
                    initial={{ rotate: 180, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: -180, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <EyeOff className="h-5 w-5" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="eye"
                    initial={{ rotate: -180, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={{ rotate: 180, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Eye className="h-5 w-5" />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          )}
  
          <div className="absolute inset-y-0 right-0 pr-4 flex items-center">
            <AnimatePresence>
              {hasError && (
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  exit={{ scale: 0, rotate: 180 }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className="text-red-400"
                >
                  <X className="h-5 w-5" />
                </motion.div>
              )}
              {isValid && (
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  exit={{ scale: 0, rotate: 180 }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className="text-green-400"
                >
                  <Check className="h-5 w-5" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
  
          <motion.div 
            className="absolute bottom-0 left-1/2 h-0.5 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full"
            initial={{ width: 0, x: "-50%" }}
            animate={{ width: isFocused ? "100%" : 0 }}
            transition={{ duration: 0.3 }}
          />
        </div>
  
        <AnimatePresence>
          {hasError && (
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.9 }}
              transition={{ duration: 0.2 }}
              className="flex items-center space-x-2 text-red-500 text-sm"
            >
              <motion.div
                animate={{ rotate: [0, -10, 10, -5, 5, 0] }}
                transition={{ duration: 0.5 }}
              >
                <X className="h-4 w-4" />
              </motion.div>
              <span className="font-medium">{error}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };
