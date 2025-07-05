"use client";
import { useAuth } from "@/context/auth-context";
import { OverviewCardsGroup } from "./overview-cards";
import { OverviewCardsSkeleton } from "./overview-cards/skeleton";
import { useEffect, useState } from "react";
import { useMRDashboardStore } from "@/store/mrDashboardStore";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";

export function MrOverviewCardsClient() {
  const { token } = useAuth();
  const { data, loading, error, fetchData } = useMRDashboardStore();
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  useEffect(() => {
    if (token) {
      fetchData(token);
      setIsInitialLoad(false);
    }
  }, [token, fetchData]);

  const handleRefresh = () => {
    if (token) {
      fetchData(token, true); // Force refresh
    }
  };

  // Show skeleton during initial load or when loading without data
  if (isInitialLoad || (loading && !data)) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Overview
          </h2>
          <Button variant="outline" size="sm" disabled>
            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            Loading...
          </Button>
        </div>
        <OverviewCardsSkeleton />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
          Overview
        </h2>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleRefresh}
          disabled={loading}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>
      
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-600 text-sm">Error: {error}</p>
        </div>
      )}
      
      {/* Always render the cards with data (or empty object as fallback) */}
      <OverviewCardsGroup data={data || {}} />
    </div>
  );
}