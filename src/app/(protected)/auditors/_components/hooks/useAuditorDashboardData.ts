import { useState, useEffect } from "react";
import { getAuditorDashboardData } from "../../fetch";

interface UseAuditorDashboardDataResult {
  data: any;
  isLoading: boolean;
  error: Error | null;
  reload: () => void;
}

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

  const reload = () => setReloadFlag(f => f + 1);

  useEffect(() => {
    let isMounted = true;
    if (hydrated && isAuthenticated) {
      setIsLoading(true);
      setError(null);
      getAuditorDashboardData(accessToken)
        .then(res => {
          if (isMounted) setData(res);
        })
        .catch(err => {
          if (isMounted) setError(err);
        })
        .finally(() => {
          if (isMounted) setIsLoading(false);
        });
    }
    return () => { isMounted = false; };
  }, [hydrated, isAuthenticated, accessToken, selectedTimeFrame, reloadFlag]);

  return { data, isLoading, error, reload };
} 