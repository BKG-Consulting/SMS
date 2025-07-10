import React, { useEffect, useState } from "react";

interface RateLimitModalProps {
  isOpen: boolean;
  seconds: number;
  onClose: () => void;
}

const RateLimitModal: React.FC<RateLimitModalProps> = ({ isOpen, seconds, onClose }) => {
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    if (!isOpen) return;
    setRemaining(seconds);
    if (seconds <= 0) return;
    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onClose();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen, seconds, onClose]);

  if (!isOpen) return null;

  const minutes = Math.floor(remaining / 60);
  const secs = remaining % 60;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-8 max-w-md w-full text-center border border-gray-200 dark:border-gray-700">
        <div className="mb-4">
          <svg className="mx-auto h-12 w-12 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9 9 4.03 9 9z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Too Many Login Attempts</h2>
        <p className="text-gray-700 dark:text-gray-300 mb-4">You have made too many login attempts. Please wait before trying again.</p>
        <div className="text-lg font-semibold text-red-600 dark:text-red-400 mb-4">
          Try again in {minutes}:{secs.toString().padStart(2, '0')}
        </div>
        <button
          className="mt-2 px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 focus:outline-none"
          onClick={onClose}
          disabled={remaining > 0}
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default RateLimitModal; 