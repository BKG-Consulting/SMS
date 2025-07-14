"use client";
import { useAuth } from "@/context/auth-context";
import { OverviewCardsGroup } from "./overview-cards";
import { OverviewCardsSkeleton } from "./overview-cards/skeleton";
import { useEffect, useState } from "react";
import { useMRDashboardStore } from "@/store/mrDashboardStore";
import { Button } from "@/components/ui/button";
import { RefreshCw, TrendingUp, FileText, ClipboardList, Edit3, Archive, Users } from "lucide-react";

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
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Management Overview
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Key metrics for audit programs and document management
            </p>
          </div>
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Management Overview
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Key metrics for audit programs and document management
          </p>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleRefresh}
          disabled={loading}
          className="border-gray-300 hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-800"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>
      
      {/* Error State */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg dark:bg-red-900/10 dark:border-red-800">
          <div className="flex items-center gap-2">
            <div className="p-1 bg-red-100 dark:bg-red-900/30 rounded">
              <TrendingUp className="h-4 w-4 text-red-600 dark:text-red-400" />
            </div>
            <p className="text-red-600 dark:text-red-400 text-sm font-medium">
              Error loading dashboard data
            </p>
          </div>
          <p className="text-red-500 dark:text-red-300 text-sm mt-1">
            {error}
          </p>
        </div>
      )}
      
      {/* Success State with Data */}
      {data && !error && (
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
            <div className="p-1 bg-green-100 dark:bg-green-900/30 rounded">
              <FileText className="h-3 w-3" />
            </div>
            <span>Dashboard data loaded successfully</span>
          </div>
        </div>
      )}
      
      {/* Dashboard Cards */}
      <OverviewCardsGroup data={data || {}} />
      
      {/* Quick Actions */}
      {data && !error && (
        <div className="mt-8 p-6 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <TrendingUp className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Quick Actions
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Access key management functions
              </p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* View All Audit Programs */}
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.location.href = '/audits'}
              className="h-auto p-4 flex flex-col items-start gap-2 border-blue-300 text-blue-700 hover:bg-blue-50 dark:border-blue-600 dark:text-blue-300 dark:hover:bg-blue-900/20"
            >
              <div className="flex items-center gap-2 w-full">
                <ClipboardList className="h-4 w-4" />
                <span className="text-sm font-medium">View All Audit Programs</span>
              </div>
              <span className="text-xs text-blue-600 dark:text-blue-400">
                Manage audit programs and schedules
              </span>
            </Button>

            {/* Review Documents */}
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.location.href = '/documents'}
              className="h-auto p-4 flex flex-col items-start gap-2 border-teal-300 text-teal-700 hover:bg-teal-50 dark:border-teal-600 dark:text-teal-300 dark:hover:bg-teal-900/20"
            >
              <div className="flex items-center gap-2 w-full">
                <FileText className="h-4 w-4" />
                <span className="text-sm font-medium">Review Documents</span>
              </div>
              <span className="text-xs text-teal-600 dark:text-teal-400">
                Review and approve documents
              </span>
            </Button>

            {/* Handle Change Requests */}
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.location.href = '/change-requests'}
              className="h-auto p-4 flex flex-col items-start gap-2 border-orange-300 text-orange-700 hover:bg-orange-50 dark:border-orange-600 dark:text-orange-300 dark:hover:bg-orange-900/20"
            >
              <div className="flex items-center gap-2 w-full">
                <Edit3 className="h-4 w-4" />
                <span className="text-sm font-medium">Handle Change Requests</span>
              </div>
              <span className="text-xs text-orange-600 dark:text-orange-400">
                Review and process change requests
              </span>
            </Button>

            {/* Go to Documents */}
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.location.href = '/documents'}
              className="h-auto p-4 flex flex-col items-start gap-2 border-purple-300 text-purple-700 hover:bg-purple-50 dark:border-purple-600 dark:text-purple-300 dark:hover:bg-purple-900/20"
            >
              <div className="flex items-center gap-2 w-full">
                <Archive className="h-4 w-4" />
                <span className="text-sm font-medium">Go to Documents</span>
              </div>
              <span className="text-xs text-purple-600 dark:text-purple-400">
                Access document management
              </span>
            </Button>

            {/* Go to Audits */}
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.location.href = '/audits'}
              className="h-auto p-4 flex flex-col items-start gap-2 border-indigo-300 text-indigo-700 hover:bg-indigo-50 dark:border-indigo-600 dark:text-indigo-300 dark:hover:bg-indigo-900/20"
            >
              <div className="flex items-center gap-2 w-full">
                <Users className="h-4 w-4" />
                <span className="text-sm font-medium">Go to Audits</span>
              </div>
              <span className="text-xs text-indigo-600 dark:text-indigo-400">
                Access audit management
              </span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}