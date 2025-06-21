'use client';

import { compactFormat } from "@/lib/format-number";
import { useEffect, useState } from "react";
import { OverviewCard } from "./card";
import * as icons from "./icons";
import { dashboardService } from "@/api/dashboardService";

export function OverviewCardsGroup() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        console.log('System Admin Dashboard - Starting to fetch metrics...');
        const response = await dashboardService.getSystemAdminDashboard();
        console.log('System Admin Dashboard - Raw response:', response);
        const { data: metrics } = response;
        console.log('System Admin Dashboard - Metrics data:', metrics);
        
        const result = {
          totalUsers: {
            value: metrics.totalUsers,
            growthRate: 0,
          },
          activeUsers: {
            value: metrics.activeUsers,
            growthRate: 0,
          },
          totalDepartments: {
            value: metrics.totalDepartments,
            growthRate: 0,
          },
          totalCampuses: {
            value: metrics.totalCampuses,
            growthRate: 0,
          },
        };

        console.log('System Admin Dashboard - Processed overview data:', result);
        setData(result);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching system admin overview data:', error);
        setError(error instanceof Error ? error.message : 'Unknown error');
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4 2xl:gap-7.5">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-[10px] bg-white p-6 shadow-1 dark:bg-gray-dark animate-pulse">
            <div className="h-4 bg-gray-200 rounded mb-4"></div>
            <div className="h-8 bg-gray-200 rounded"></div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4 2xl:gap-7.5">
        <div className="rounded-[10px] bg-white p-6 shadow-1 dark:bg-gray-dark">
          <div className="text-red-500">Error loading dashboard data: {error}</div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4 2xl:gap-7.5">
        <div className="rounded-[10px] bg-white p-6 shadow-1 dark:bg-gray-dark">
          <div className="text-gray-500">No data available</div>
        </div>
      </div>
    );
  }

  const { totalUsers, activeUsers, totalDepartments, totalCampuses } = data;

  return (
    <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4 2xl:gap-7.5">
      <OverviewCard
        label="Total Users"
        data={{
          ...totalUsers,
          value: compactFormat(totalUsers.value),
        }}
        Icon={icons.Users}
      />

      <OverviewCard
        label="Active Users"
        data={{
          ...activeUsers,
          value: compactFormat(activeUsers.value),
        }}
        Icon={icons.Institution}
      />

      <OverviewCard
        label="Total Departments"
        data={{
          ...totalDepartments,
          value: compactFormat(totalDepartments.value),
        }}
        Icon={icons.Product}
      />

      <OverviewCard
        label="Total Campuses"
        data={{
          ...totalCampuses,
          value: compactFormat(totalCampuses.value),
        }}
        Icon={icons.NewClients}
      />
    </div>
  );
}
