import { useState } from "react";
import { RegisterData } from "../../types/index.ts";
import { useAppStore } from "../../store/appStore";
import { toast } from "react-hot-toast";
import { motion } from "framer-motion";
import { ParticleBackground } from "../ui/ParticleBackground";
import { CustomInput } from "../ui/Custom";
import { PremiumButton } from "../ui/PremiumButton";
import { Mail, Lock, UserPlus, User } from "lucide-react";
import AuthService from "../../services/authService";

const RegisterForm: React.FC<{onSuccess?: () => void; onSwitchToLogin?: () => void}> = ({ onSuccess, onSwitchToLogin }) => {
  const [userData, setUserData] = useState<RegisterData>({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string>('');
  
  const { setCurrentUser } = useAppStore();

  const handleInputChange = (field: keyof RegisterData, value: string) => {
    setUserData(prev => ({ ...prev, [field]: value }));
    setError('');
  };

  const validateForm = (): boolean => {
    if (!userData.username.trim()) {
      setError('Le nom d\'utilisateur est requis');
      return false;
    }
    if (userData.username.length < 3) {
      setError('Le nom d\'utilisateur doit contenir au moins 3 caractères');
      return false;
    }
    if (!userData.email.trim()) {
      setError('L\'email est requis');
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userData.email)) {
      setError('Format d\'email invalide');
      return false;
    }
    if (!userData.password.trim()) {
      setError('Le mot de passe est requis');
      return false;
    }
    if (userData.password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return false;
    }
    if (userData.password !== userData.confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    setError('');

    try {
      const response = await AuthService.register(userData);
      
      if (response.success && response.user) {
        setCurrentUser(response.user);
        toast.success('Inscription réussie ! Bienvenue !');
        onSuccess?.();
      } else {
        setError(response.message);
      }
    } catch (err) {
      const errorMessage = 'Erreur d\'inscription. Veuillez réessayer.';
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
          <div className="text-center mb-8">
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.1 }}
              className="mx-auto w-18 h-18 mb-6 rounded-3xl shadow-2xl bg-gradient-to-r from-green-500 to-blue-600 flex items-center justify-center"
            >
              <UserPlus className="w-9 h-9 text-white" />
            </motion.div>
            
            <motion.h2
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="text-3xl font-bold bg-gradient-to-r from-gray-900 to-gray-600 dark:from-white dark:to-gray-300 bg-clip-text text-transparent mb-3"
            >
              Rejoignez-nous !
            </motion.h2>
            
            <motion.p
              initial={{ opacity: 0, y: -15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-gray-600 dark:text-gray-400 text-lg font-medium"
            >
              Créez votre compte SmartCollab
            </motion.p>
          </div>

          <div className="space-y-6">
            <div>
              <label htmlFor="username" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                Nom d'utilisateur
              </label>
              <CustomInput
                id="username"
                type="text"
                value={userData.username}
                onChange={(e) => handleInputChange('username', e.target.value)}
                placeholder="votre_username"
                icon={User}
                error={error}
                disabled={isLoading}
                autoComplete="username"
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                Adresse email
              </label>
              <CustomInput
                id="email"
                type="email"
                value={userData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                placeholder="votre@email.com"
                icon={Mail}
                disabled={isLoading}
                autoComplete="email"
                error={error}
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                Mot de passe
              </label>
              <CustomInput
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={userData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                placeholder="••••••••"
                icon={Lock}
                disabled={isLoading}
                showPassword={showPassword}
                onTogglePassword={() => setShowPassword(!showPassword)}
                autoComplete="new-password"
                error={error}
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                Confirmer le mot de passe
              </label>
              <CustomInput
                id="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                value={userData.confirmPassword}
                onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                placeholder="••••••••"
                icon={Lock}
                disabled={isLoading}
                showPassword={showConfirmPassword}
                onTogglePassword={() => setShowConfirmPassword(!showConfirmPassword)}
                autoComplete="new-password"
                error={error}
                />
            </div>

            <PremiumButton
              onClick={handleSubmit}
              isLoading={isLoading}
              variant="success"
              disabled={isLoading}
              className="w-full"
              props={{ type: "submit" }}  
            >
              <UserPlus className="w-5 h-5" />
              <span>Créer mon compte</span>
            </PremiumButton>
          </div>

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={onSwitchToLogin}
              className="text-sm text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300 transition-colors font-medium"
            >
              Déjà un compte ? <span className="font-semibold">Se connecter</span>
            </button>
          </div>

          <div className="mt-6 text-center">
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              En vous inscrivant, vous acceptez nos{' '}
              <button className="text-blue-600 hover:text-blue-500 underline">
                conditions d'utilisation
              </button>
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
export default RegisterForm;