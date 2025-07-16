'use client';

import { compactFormat } from "@/lib/format-number";
import { useEffect } from "react";
import { OverviewCard } from "./card";
import * as icons from "./icons";
import { useSystemAdminDashboardStore } from "@/store/systemAdminDashboardStore";
import { useAuth } from "@/context/auth-context";

export function OverviewCardsGroup() {
  const { data, loading, error, fetchData } = useSystemAdminDashboardStore();
  const { token, loading: authLoading } = useAuth();

  useEffect(() => {
    console.log('[OverviewCardsGroup] authLoading:', authLoading, 'token:', token);
    if (!authLoading && token) {
      console.log('[OverviewCardsGroup] Fetching data with token:', token ? token.slice(0, 10) : token);
      fetchData(token);
    }
  }, [token, authLoading, fetchData]);

  console.log('[OverviewCardsGroup] Render - authLoading:', authLoading, 'token:', token, 'loading:', loading, 'error:', error, 'data:', data);

  if (authLoading) {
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

  if (!data?.overview) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4 2xl:gap-7.5">
        <div className="rounded-[10px] bg-white p-6 shadow-1 dark:bg-gray-dark">
          <div className="text-gray-500">No data available</div>
        </div>
      </div>
    );
  }

  const metrics = data.overview;
  const totalUsers = metrics?.totalUsers || { value: 0, growthRate: 0 };
  const activeUsers = metrics?.activeUsers || { value: 0, growthRate: 0 };
  const totalDepartments = metrics?.totalDepartments || { value: 0, growthRate: 0 };
  const totalCampuses = metrics?.totalCampuses || { value: 0, growthRate: 0 };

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
