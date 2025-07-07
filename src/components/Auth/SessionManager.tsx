"use client";
import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/auth-context";
import { useSession } from "@/context/session-context";
import { toast } from "react-toastify";

interface SessionInfo {
  currentSessions: number;
  maxSessions: number;
}

interface SessionManagerProps {
  sessionInfo?: SessionInfo;
  onSessionLimitReached?: () => void;
}

export default function SessionManager({ sessionInfo, onSessionLimitReached }: SessionManagerProps) {
  const [showSessionWarning, setShowSessionWarning] = useState(false);
  const [showExpiryWarning, setShowExpiryWarning] = useState(false);
  const { logout } = useAuth();
  const { isNearExpiry, sessionCountdown, formatTime, refreshSession } = useSession();

  // Show session limit warning
  useEffect(() => {
    if (sessionInfo && sessionInfo.currentSessions >= sessionInfo.maxSessions) {
      setShowSessionWarning(true);
      onSessionLimitReached?.();
      
      // Auto-dismiss after 10 seconds
      const timer = setTimeout(() => {
        setShowSessionWarning(false);
      }, 10000);
      
      return () => clearTimeout(timer);
    }
  }, [sessionInfo, onSessionLimitReached]);

  // Show expiry warning with auto-dismiss
  useEffect(() => {
    if (isNearExpiry && sessionCountdown) {
      setShowExpiryWarning(true);
      
      // Auto-dismiss after 15 seconds
      const timer = setTimeout(() => {
        setShowExpiryWarning(false);
      }, 15000);
      
      return () => clearTimeout(timer);
    } else {
      setShowExpiryWarning(false);
    }
  }, [isNearExpiry, sessionCountdown]);

  const handleExtendSession = async () => {
    await refreshSession();
    setShowExpiryWarning(false);
  };

  const handleLogout = () => {
    logout();
  };

  return (
    <AnimatePresence>
      {/* Session Limit Warning - Less intrusive */}
      {showSessionWarning && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          className="fixed top-4 right-4 z-40 bg-blue-50 border border-blue-200 rounded-lg p-3 shadow-sm max-w-xs"
        >
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg className="h-4 w-4 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-2 flex-1">
              <p className="text-xs text-blue-800">
                {sessionInfo?.currentSessions} active sessions
              </p>
              <div className="mt-1 flex space-x-2">
                <button
                  onClick={() => setShowSessionWarning(false)}
                  className="text-xs text-blue-600 hover:text-blue-800"
                >
                  Dismiss
                </button>
                <button
                  onClick={handleLogout}
                  className="text-xs text-blue-600 hover:text-blue-800 underline"
                >
                  Logout All
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Session Expiry Warning - Less intrusive */}
      {showExpiryWarning && sessionCountdown && (
        <motion.div
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -50 }}
          className="fixed top-4 right-4 z-40 bg-amber-50 border border-amber-200 rounded-lg p-3 shadow-sm max-w-xs"
        >
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <svg className="h-4 w-4 text-amber-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-2 flex-1">
              <p className="text-xs text-amber-800">
                Session expires in {formatTime(sessionCountdown)}
              </p>
              <div className="mt-1 flex space-x-2">
                <button
                  onClick={handleExtendSession}
                  className="text-xs text-amber-600 hover:text-amber-800 underline"
                >
                  Extend
                </button>
                <button
                  onClick={() => setShowExpiryWarning(false)}
                  className="text-xs text-amber-600 hover:text-amber-800"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
} 