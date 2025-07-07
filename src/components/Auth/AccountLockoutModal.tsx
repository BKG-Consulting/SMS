"use client";
import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";

interface AccountLockoutModalProps {
  isOpen: boolean;
  remainingSeconds: number;
  onClose: () => void;
  onRetry: () => void;
}

export default function AccountLockoutModal({ 
  isOpen, 
  remainingSeconds, 
  onClose, 
  onRetry 
}: AccountLockoutModalProps) {
  const [countdown, setCountdown] = useState(remainingSeconds);

  useEffect(() => {
    setCountdown(remainingSeconds);
  }, [remainingSeconds]);

  useEffect(() => {
    if (isOpen && countdown > 0) {
      const timer = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [isOpen, countdown]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleRetry = () => {
    if (countdown === 0) {
      onRetry();
    }
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4 shadow-xl"
      >
        <div className="flex items-center justify-center mb-4">
          <div className="flex-shrink-0">
            <svg className="h-12 w-12 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
        </div>

        <div className="text-center">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            Account Temporarily Locked
          </h3>
          
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
            Too many failed login attempts. Your account has been temporarily locked for security reasons.
          </p>

          {countdown > 0 ? (
            <div className="mb-6">
              <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">
                You can try again in:
              </p>
              <div className="text-2xl font-mono font-bold text-red-600 dark:text-red-400">
                {formatTime(countdown)}
              </div>
            </div>
          ) : (
            <div className="mb-6">
              <p className="text-sm text-green-600 dark:text-green-400 font-medium">
                ✓ Lockout period has ended
              </p>
            </div>
          )}

          <div className="flex flex-col space-y-3">
            {countdown > 0 ? (
              <button
                onClick={onClose}
                className="w-full px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={true}
              >
                Try Again Later
              </button>
            ) : (
              <button
                onClick={handleRetry}
                className="w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                Try Again Now
              </button>
            )}
            
            <button
              onClick={onClose}
              className="w-full px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
            >
              Close
            </button>
          </div>

          <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              For security reasons, accounts are locked after 5 failed login attempts.
              The lockout period is 15 minutes.
            </p>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
} 