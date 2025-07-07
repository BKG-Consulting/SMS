"use client";
import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";

interface SessionInfo {
  currentSessions: number;
  maxSessions: number;
}

export const useSessionManagement = () => {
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
        const warningThreshold = 10 * 60 * 1000; // 10 minutes

        if (timeUntilExpiry <= warningThreshold && timeUntilExpiry > 0) {
          setIsNearExpiry(true);
          setSessionCountdown(Math.ceil(timeUntilExpiry / 1000));
        } else if (timeUntilExpiry <= 0) {
          // Session expired
          setIsNearExpiry(false);
          setSessionCountdown(null);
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

  return {
    sessionInfo,
    setSessionInfo,
    isNearExpiry,
    sessionCountdown,
    formatTime,
  };
}; 