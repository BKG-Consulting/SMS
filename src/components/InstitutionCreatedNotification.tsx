import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle, X } from "lucide-react";

interface InstitutionCreatedNotificationProps {
  isVisible: boolean;
  onClose: () => void;
  institutionName?: string;
}

export const InstitutionCreatedNotification: React.FC<InstitutionCreatedNotificationProps> = ({
  isVisible,
  onClose,
  institutionName = "New Institution"
}) => {
  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => {
        onClose();
      }, 5000); // Auto-close after 5 seconds

      return () => clearTimeout(timer);
    }
  }, [isVisible, onClose]);

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: -100, scale: 0.3 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.2 } }}
          transition={{ 
            type: "spring", 
            damping: 25, 
            stiffness: 300 
          }}
          className="fixed top-4 right-4 z-50 max-w-sm w-full"
        >
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-green-200 dark:border-green-700 overflow-hidden">
            {/* Success header with gradient */}
            <div className="bg-gradient-to-r from-green-500 to-emerald-500 px-4 py-3">
              <div className="flex items-center justify-between">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: "spring" }}
                  className="flex items-center"
                >
                  <CheckCircle className="w-6 h-6 text-white mr-2" />
                  <span className="text-white font-semibold">Success!</span>
                </motion.div>
                <motion.button
                  onClick={onClose}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="text-white hover:text-gray-200 transition-colors"
                >
                  <X className="w-5 h-5" />
                </motion.button>
              </div>
            </div>
            
            {/* Content */}
            <div className="p-4">
              <motion.h3
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
                className="font-semibold text-gray-900 dark:text-white mb-1"
              >
                Institution Created Successfully
              </motion.h3>
              <motion.p
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 }}
                className="text-sm text-gray-600 dark:text-gray-400 mb-3"
              >
                <span className="font-medium text-green-600 dark:text-green-400">
                  {institutionName}
                </span> has been successfully added to your institutions.
              </motion.p>
              
              {/* Action buttons */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="flex space-x-3"
              >
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="flex-1 text-sm bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 py-2 px-3 rounded-lg font-medium hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors"
                >
                  View Details
                </motion.button>
                <motion.button
                  onClick={onClose}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="text-sm text-gray-500 dark:text-gray-400 py-2 px-3 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                >
                  Dismiss
                </motion.button>
              </motion.div>
            </div>
            
            {/* Progress bar for auto-close */}
            <div className="h-1 bg-gray-200 dark:bg-gray-700">
              <motion.div
                initial={{ width: "100%" }}
                animate={{ width: "0%" }}
                transition={{ duration: 5, ease: "linear" }}
                className="h-full bg-gradient-to-r from-green-500 to-emerald-500"
              />
            </div>
          </div>
          
          {/* Celebration particles */}
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              initial={{ 
                opacity: 0, 
                scale: 0, 
                x: 0, 
                y: 0 
              }}
              animate={{
                opacity: [0, 1, 0],
                scale: [0, 1, 0],
                x: Math.random() * 200 - 100,
                y: Math.random() * 200 - 100
              }}
              transition={{
                duration: 2,
                delay: 0.6 + i * 0.1,
                ease: "easeOut"
              }}
              className="absolute w-2 h-2 bg-green-400 rounded-full pointer-events-none"
              style={{
                left: '50%',
                top: '50%'
              }}
            />
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
