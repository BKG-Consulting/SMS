"use client";
import { useAuth } from "@/context/auth-context";
import { OverviewCardsGroup } from "./overview-cards";
import { useEffect, useState } from "react";
import { getOverviewData } from "../fetch";

export function MrOverviewCardsClient() {
  const { token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      console.log('No token available, skipping data fetch');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    
    console.log('Fetching MR dashboard data for audits page...');
    
    getOverviewData(token)
      .then((result) => {
        console.log('MR dashboard data received for audits page:', result);
        setData(result);
      })
      .catch((err) => {
        console.error('Error fetching MR dashboard data for audits page:', err);
        setError(err.message);
        // Set default data structure on error
        setData({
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
        setLoading(false);
      });
  }, [token]);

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