"use client";
import React, { createContext, useContext, useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import { toast } from "react-toastify";

interface SessionInfo {
  currentSessions: number;
  maxSessions: number;
}

interface SessionContextType {
  sessionInfo: SessionInfo | null;
  setSessionInfo: (info: SessionInfo | null) => void;
  isNearExpiry: boolean;
  sessionCountdown: number | null;
  formatTime: (seconds: number) => string;
  refreshSession: () => Promise<void>;
  logoutAllSessions: () => Promise<void>;
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

export const SessionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sessionInfo, setSessionInfo] = useState<SessionInfo | null>(null);
  const [isNearExpiry, setIsNearExpiry] = useState(false);
  const [sessionCountdown, setSessionCountdown] = useState<number | null>(null);
  const { accessToken } = useAuthStore();

  // Check session expiry
  useEffect(() => {
    const checkSessionExpiry = () => {
      if (!accessToken) return;

      try {
        const tokenData = JSON.parse(atob(accessToken.split('.')[1]));
        const expiryTime = tokenData.exp * 1000;
        const currentTime = Date.now();
        const timeUntilExpiry = expiryTime - currentTime;
        const warningThreshold = 30 * 60 * 1000; // 30 minutes - less intrusive

        if (timeUntilExpiry <= warningThreshold && timeUntilExpiry > 0) {
          setIsNearExpiry(true);
          setSessionCountdown(Math.ceil(timeUntilExpiry / 1000));
        } else if (timeUntilExpiry <= 0) {
          // Session expired
          setIsNearExpiry(false);
          setSessionCountdown(null);
          toast.error("Your session has expired. Please log in again.");
          // The auth context will handle logout
        } else {
          setIsNearExpiry(false);
          setSessionCountdown(null);
        }
      } catch (error) {
        console.error("Error parsing session token:", error);
      }
    };

    checkSessionExpiry();
    const interval = setInterval(checkSessionExpiry, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [accessToken]);

  // Session countdown timer
  useEffect(() => {
    if (sessionCountdown && sessionCountdown > 0) {
      const timer = setInterval(() => {
        setSessionCountdown(prev => {
          if (prev && prev <= 1) {
            setIsNearExpiry(false);
            return null;
          }
          return prev ? prev - 1 : null;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [sessionCountdown]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const refreshSession = async () => {
    try {
      const response = await fetch('https://dualdauth.onrender.com/api/auth/refresh-session', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to refresh session');
      }

      const data = await response.json();
      
      // Update the token in the store
      const { setAccessToken } = useAuthStore.getState();
      setAccessToken(data.accessToken);
      
      toast.success("Session refreshed successfully");
      setIsNearExpiry(false);
      setSessionCountdown(null);
    } catch (error) {
      console.error('Session refresh failed:', error);
      toast.error("Failed to refresh session");
    }
  };

  const logoutAllSessions = async () => {
    try {
      // This would call the backend to logout from all sessions
      toast.info("Logging out from all sessions...");
      // The auth context will handle the actual logout
    } catch (error) {
      toast.error("Failed to logout from all sessions");
    }
  };

  const value: SessionContextType = {
    sessionInfo,
    setSessionInfo,
    isNearExpiry,
    sessionCountdown,
    formatTime,
    refreshSession,
    logoutAllSessions,
  };

  return (
    <SessionContext.Provider value={value}>
      {children}
    </SessionContext.Provider>
  );
};

export const useSession = () => {
  const context = useContext(SessionContext);
  if (context === undefined) {
    throw new Error("useSession must be used within a SessionProvider");
  }
  return context;
}; 