"use client";
import { useAuth } from "@/context/auth-context";
import { OverviewCardsGroup } from "./overview-cards";
import { OverviewCardsSkeleton } from "./overview-cards/skeleton";
import { useEffect, useState } from "react";
import { getOverviewData } from "../fetch";
import { useAuditStore } from "@/store/auditStore";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

console.log('[MR Overview] MrOverviewCardsClient component mounted');

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

export function MrOverviewCardsClient() {
  const { token } = useAuth();
  const {
    overviewData: data,
    setOverviewData,
    overviewLoading: loading,
    setOverviewLoading,
    overviewError: error,
    setOverviewError,
    overviewDataLastFetched,
    clearOverviewData
  } = useAuditStore();
  
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const shouldFetchData = () => {
    if (!data) return true;
    if (!overviewDataLastFetched) return true;
    return Date.now() - overviewDataLastFetched > CACHE_DURATION;
  };

  const fetchData = async () => {
    if (!token) {
      setOverviewLoading(false);
      setIsInitialLoad(false);
      return;
    }

    console.log('[MR Overview] Fetching overview data from backend...');
    setOverviewLoading(true);
    setOverviewError(null);
    
    try {
      const result = await getOverviewData(token);
      console.log('[MR Overview] Data fetched and set in store:', result);
      setOverviewData(result);
    } catch (err: any) {
      console.log('[MR Overview] Error fetching data:', err);
      setOverviewError(err.message);
      // Set default data structure on error
      setOverviewData({
        totalAuditPrograms: { value: 0, growthRate: 0 },
        activeAuditPrograms: { value: 0, growthRate: 0 },
        totalAudits: { value: 0, growthRate: 0 },
        completedAudits: { value: 0, growthRate: 0 },
        pendingAudits: { value: 0, growthRate: 0 },
        totalDocuments: { value: 0, growthRate: 0 },
        documentsUnderReview: { value: 0, growthRate: 0 },
        changeRequests: { value: 0, growthRate: 0 },
        pendingChangeRequests: { value: 0, growthRate: 0 },
      });
    } finally {
      setOverviewLoading(false);
      setIsInitialLoad(false);
    }
  };

  useEffect(() => {
    if (shouldFetchData()) {
      fetchData();
    } else {
      console.log('[MR Overview] Using cached overview data from store:', data);
      setIsInitialLoad(false);
    }
  }, [token]);

  const handleRefresh = () => {
    clearOverviewData();
    fetchData();
  };

  // Show skeleton during initial load or when loading
  if (isInitialLoad || loading) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Audit Overview
          </h2>
          <Button
            variant="outline"
            size="sm"
            disabled
            className="opacity-50"
          >
            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            Loading...
          </Button>
        </div>
        <OverviewCardsSkeleton />
      </div>
    );
  }

  if (error) {
    console.error('MR dashboard error for audits page:', error);
  }

  // Always render the cards with data (or empty object as fallback)
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
          Audit Overview
        </h2>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>
      <OverviewCardsGroup data={data || {}} />
    </div>
  );
} 