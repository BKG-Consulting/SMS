"use client";
import { useAuth } from "@/context/auth-context";
import { OverviewCardsGroup } from "./overview-cards";
import { useEffect } from "react";
import { getOverviewData } from "../fetch";
import { useAuditStore } from "@/store/auditStore";

console.log('[MR Overview] MrOverviewCardsClient component mounted');

export function MrOverviewCardsClient() {
  const { token } = useAuth();
  const {
    overviewData: data,
    setOverviewData,
    overviewLoading: loading,
    setOverviewLoading,
    overviewError: error,
    setOverviewError
  } = useAuditStore();

  useEffect(() => {
    if (!token) {
      setOverviewLoading(false);
      return;
    }
    if (!data) {
      console.log('[MR Overview] Fetching overview data from backend...');
      setOverviewLoading(true);
      setOverviewError(null);
      getOverviewData(token)
        .then((result) => {
          console.log('[MR Overview] Data fetched and set in store:', result);
          setOverviewData(result);
        })
        .catch((err) => {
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
        })
        .finally(() => {
          setOverviewLoading(false);
        });
    } else {
      console.log('[MR Overview] Using cached overview data from store:', data);
    }
  }, [token, data, setOverviewData, setOverviewLoading, setOverviewError]);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4 2xl:gap-7.5">
        {[...Array(8)].map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="h-32 bg-gray-200 rounded-lg"></div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    console.error('MR dashboard error for audits page:', error);
  }

  // Always render the cards with data (or empty object as fallback)
  return <OverviewCardsGroup data={data || {}} />;
} 