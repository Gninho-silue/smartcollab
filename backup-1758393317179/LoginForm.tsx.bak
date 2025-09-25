import { useState } from "react";
import { LoginCredentials } from "../../types/index.ts";
import { useAppStore } from "../../store/appStore";
import { toast } from "react-hot-toast";
import { motion } from "framer-motion";
import { ParticleBackground } from "../ui/ParticleBackground";
import { CustomInput } from "../ui/Custom";
import { PremiumButton } from "../ui/PremiumButton";
import { Mail, Lock, LogIn } from "lucide-react";
import AuthService from "../../services/authService";

const LoginForm: React.FC<{onSuccess?: () => void; onSwitchToRegister?: () => void}> = ({ onSuccess, onSwitchToRegister }) => {
  const [credentials, setCredentials] = useState<LoginCredentials>({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');
  
  const { setCurrentUser } = useAppStore();

  const handleInputChange = (field: keyof LoginCredentials, value: string) => {
    setCredentials(prev => ({ ...prev, [field]: value }));
    setError('');
  };

  const validateForm = (): boolean => {
    if (!credentials.email.trim()) {
      setError('L\'email est requis');
      return false;
    }
    if (!credentials.password.trim()) {
      setError('Le mot de passe est requis');
      return false;
    }
    if (credentials.password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    setError('');

    try {
      const response = await AuthService.login(credentials);
      
      if (response.success && response.user) {
        setCurrentUser(response.user);
        toast.success('Connexion réussie !');
        onSuccess?.();
      } else {
        setError(response.message);
      }
    } catch (err) {
      const errorMessage = 'Erreur de connexion. Veuillez réessayer.';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="w-full max-w-md mx-auto relative"
    >
      <div className="relative bg-white/80 dark:bg-gray-800/80 backdrop-blur-2xl shadow-2xl shadow-black/10 dark:shadow-black/20 rounded-3xl p-8 border border-white/20 dark:border-gray-700/20">
        <ParticleBackground />
        
        <div className="relative z-10">
          {/* En-tête avec animation */}
          <div className="text-center mb-8">
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.1 }}
              className="mx-auto w-18 h-18 mb-6 rounded-3xl shadow-2xl bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center"
            >
              <LogIn className="w-9 h-9 text-white" />
            </motion.div>
            
            <motion.h2
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent mb-3"
            >
              Bienvenue !
            </motion.h2>
            
            <motion.p
              initial={{ opacity: 0, y: -15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-gray-600 dark:text-gray-400 text-lg font-medium"
            >
              Connectez-vous à SmartCollab
            </motion.p>
          </div>

          {/* Formulaire */}
          <div className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                Adresse email
              </label>
              <CustomInput
                id="email"
                type="email"
                value={credentials.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                placeholder="votre@email.com"
                icon={Mail}
                error={error}
                disabled={isLoading}
                autoComplete="email"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                Mot de passe
              </label>
              <CustomInput
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={credentials.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                placeholder="••••••••"
                icon={Lock}
                disabled={isLoading}
                showPassword={showPassword}
                onTogglePassword={() => setShowPassword(!showPassword)}
                autoComplete="current-password"
                error={error}
              />
            </div>

            <PremiumButton
              onClick={handleSubmit}
              isLoading={isLoading}
              variant="primary"
              disabled={isLoading}
              className="w-full"
              props={{ type: "submit" }}
              >
              <LogIn className="w-5 h-5" />
              <span>Se connecter</span>
            </PremiumButton>
          </div>

          {/* Liens */}
          <div className="mt-6 space-y-4 text-center">
            <button
              type="button"
              onClick={onSwitchToRegister}
              className="text-sm text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300 transition-colors font-medium"
            >
              Pas encore de compte ? <span className="font-semibold">S'inscrire</span>
            </button>
            
            <button
              type="button"
              className="block text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 transition-colors mx-auto"
            >
              Mot de passe oublié ?
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default LoginForm;