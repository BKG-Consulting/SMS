import { useState, useEffect, useCallback, useMemo } from "react";
import { getAuditorDashboardData } from "../../fetch";

interface UseAuditorDashboardDataResult {
  data: any;
  isLoading: boolean;
  error: Error | null;
  reload: () => void;
  isStale: boolean;
}

// Cache for dashboard data
const dashboardCache = new Map<string, { data: any; timestamp: number; ttl: number }>();

// Cache TTL in milliseconds (5 minutes)
const CACHE_TTL = 5 * 60 * 1000;

// Helper to generate cache key
const getCacheKey = (accessToken: string, selectedTimeFrame: string) => {
  return `dashboard_${accessToken.slice(-10)}_${selectedTimeFrame}`;
};

// Helper to check if cache is valid
const isCacheValid = (cacheEntry: { timestamp: number; ttl: number }) => {
  return Date.now() - cacheEntry.timestamp < cacheEntry.ttl;
};

// Export function to clear dashboard cache
export const clearDashboardCache = () => {
  dashboardCache.clear();
};

// Export function to clear specific cache entry
export const clearDashboardCacheForToken = (accessToken: string, selectedTimeFrame: string = 'This Month') => {
  const cacheKey = getCacheKey(accessToken, selectedTimeFrame);
  dashboardCache.delete(cacheKey);
};

// Global event system for dashboard refresh
const dashboardRefreshListeners = new Set<() => void>();

export const subscribeToDashboardRefresh = (callback: () => void) => {
  dashboardRefreshListeners.add(callback);
  return () => {
    dashboardRefreshListeners.delete(callback);
  };
};

export const notifyDashboardRefresh = () => {
  dashboardRefreshListeners.forEach(callback => callback());
};

// Enhanced clear cache function that also notifies listeners
export const clearDashboardCacheAndNotify = () => {
  dashboardCache.clear();
  notifyDashboardRefresh();
};

export function useAuditorDashboardData(
  accessToken: string,
  hydrated: boolean,
  isAuthenticated: boolean,
  selectedTimeFrame: string
): UseAuditorDashboardDataResult {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [reloadFlag, setReloadFlag] = useState(0);
  const [isStale, setIsStale] = useState(false);

  const cacheKey = useMemo(() => getCacheKey(accessToken, selectedTimeFrame), [accessToken, selectedTimeFrame]);

  const reload = useCallback(() => {
    setReloadFlag(f => f + 1);
    // Clear cache for this key to force fresh data
    dashboardCache.delete(cacheKey);
  }, [cacheKey]);

  // Check cache first
  const getCachedData = useCallback(() => {
    const cached = dashboardCache.get(cacheKey);
    if (cached && isCacheValid(cached)) {
      return cached.data;
    }
    return null;
  }, [cacheKey]);

  // Set cache data
  const setCachedData = useCallback((newData: any) => {
    dashboardCache.set(cacheKey, {
      data: newData,
      timestamp: Date.now(),
      ttl: CACHE_TTL
    });
  }, [cacheKey]);

  useEffect(() => {
    let isMounted = true;
    
    if (hydrated && isAuthenticated) {
      setIsLoading(true);
      setError(null);

      // Check cache first
      const cachedData = getCachedData();
      if (cachedData) {
        if (isMounted) {
          setData(cachedData);
          setIsLoading(false);
          setIsStale(false);
        }
        return;
      }

      // Fetch fresh data
      getAuditorDashboardData(accessToken)
        .then(res => {
          if (isMounted) {
            setData(res);
            setCachedData(res);
            setIsLoading(false);
            setIsStale(false);
          }
        })
        .catch(err => {
          if (isMounted) {
            setError(err);
            setIsLoading(false);
            // If we have stale data, keep it but mark as stale
            const staleData = getCachedData();
            if (staleData) {
              setData(staleData);
              setIsStale(true);
            }
          }
        });
    }
    
    return () => { isMounted = false; };
  }, [hydrated, isAuthenticated, accessToken, selectedTimeFrame, reloadFlag, getCachedData, setCachedData]);

  return { data, isLoading, error, reload, isStale };
} 