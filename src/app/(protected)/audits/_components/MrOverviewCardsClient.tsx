"use client";
import { useAuth } from "@/context/auth-context";
import { OverviewCardsGroup } from "./overview-cards";
import { useEffect, useState } from "react";
import { getOverviewData } from "../fetch";
import { useAuditStore } from "@/store/auditStore";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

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
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const result = await getOverviewData(token);
      setOverviewData(result);
    } catch (err: any) {
      setOverviewError(err.message);
      setOverviewData({});
    } finally {
      setOverviewLoading(false);
      setIsInitialLoad(false);
    }
  };

  useEffect(() => {
    if (shouldFetchData()) {
      fetchData();
    } else {
      setIsInitialLoad(false);
    }
  }, [token]);

  const handleRefresh = () => {
    clearOverviewData();
    fetchData();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-2">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white tracking-tight">
          Audit Overview
        </h2>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={loading}
          className="border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-[#00A79D]/30 hover:text-[#00A79D] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:border-[#00A79D]/30 dark:hover:text-[#00A79D] transition-colors"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          {loading ? "Refreshing..." : "Refresh"}
        </Button>
      </div>
      <OverviewCardsGroup data={data || {}} />
    </div>
  );
} 