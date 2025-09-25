import { motion, AnimatePresence } from "framer-motion";
import { Loader2 } from "lucide-react";

export const PremiumButton = ({ 
    children, 
    isLoading = false, 
    variant = 'primary', 
    onClick,
    disabled = false,
    ...props 
  }: {
    children: React.ReactNode;
    isLoading: boolean;
    variant: 'primary' | 'success';
    onClick: () => void;
    disabled: boolean;
    className: string;
    props: React.ButtonHTMLAttributes<HTMLButtonElement>;
  }) => {
    const variants = {
      primary: {
        bg: "bg-gradient-to-r from-blue-600 via-blue-700 to-purple-600",
        hover: "hover:from-blue-700 hover:via-blue-800 hover:to-purple-700",
        shadow: "shadow-xl shadow-blue-500/25 hover:shadow-2xl hover:shadow-blue-500/40",
      },
      success: {
        bg: "bg-gradient-to-r from-green-600 via-green-700 to-teal-600",
        hover: "hover:from-green-700 hover:via-green-800 hover:to-teal-700",
        shadow: "shadow-xl shadow-green-500/25 hover:shadow-2xl hover:shadow-green-500/40",
      }
    };
  
    const currentVariant = variants[variant];
  
    return (
      <motion.button
        onClick={onClick}
        disabled={disabled || isLoading}
        className={`
          relative w-full overflow-hidden group
          py-4 px-6 rounded-2xl font-semibold text-white
          ${currentVariant.bg} ${currentVariant.hover} ${currentVariant.shadow}
          transition-all duration-300 transform
          focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500
          disabled:opacity-60 disabled:cursor-not-allowed
          active:scale-[0.98]
        `}  
        whileHover={{ scale: disabled || isLoading ? 1 : 1.02 }}
        whileTap={{ scale: disabled || isLoading ? 1 : 0.98 }}
        {...props}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out" />
        
        <div className="relative flex items-center justify-center space-x-3">
          <AnimatePresence mode="wait">
            {isLoading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="flex items-center space-x-3"
              >
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Chargement...</span>
              </motion.div>
            ) : (
              <motion.div
                key="content"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="flex items-center space-x-3"
              >
                {children}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.button>
    );  
  };
  