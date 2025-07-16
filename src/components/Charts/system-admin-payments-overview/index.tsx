"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { PeriodPicker } from "@/components/period-picker";
import { standardFormat } from "@/lib/format-number";
import { cn } from "@/lib/utils";
import { PaymentsOverviewChart } from "../payments-overview/chart";
import { useSystemAdminDashboardStore } from "@/store/systemAdminDashboardStore";
import { useAuth } from "@/context/auth-context";

type PropsType = {
  timeFrame?: string;
  className?: string;
};

export function SystemAdminPaymentsOverview({
  timeFrame = "monthly",
  className,
}: PropsType) {
  const searchParams = useSearchParams();
  const { token, loading: authLoading } = useAuth();
  const { data, loading, error, fetchPaymentsOverview } = useSystemAdminDashboardStore();

  // Get the current timeFrame from URL params
  const currentTimeFrame = searchParams.get('selected_time_frame')?.includes('system_admin_payments_overview:') 
    ? searchParams.get('selected_time_frame')?.split(',').find(param => param.includes('system_admin_payments_overview:'))?.split(':')[1] || timeFrame
    : timeFrame;

  useEffect(() => {
    if (!authLoading && token) {
      fetchPaymentsOverview(token, currentTimeFrame);
    }
  }, [token, authLoading, currentTimeFrame, fetchPaymentsOverview]);

  // Robustly extract user growth data from overview
  const overview = data?.overview;
  const totalUsers = overview?.totalUsers?.value ?? null;
  const totalUsersGrowth = overview?.totalUsers?.growthRate ?? null;
  const activeUsers = overview?.activeUsers?.value ?? null;
  const activeUsersGrowth = overview?.activeUsers?.growthRate ?? null;

  // Defensive: If no data, show a message
  const hasUserData = totalUsers !== null && activeUsers !== null;

  if (authLoading || loading) {
    return (
      <div className={cn(
        "grid gap-2 rounded-[10px] bg-white px-7.5 pb-6 pt-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card",
        className,
      )}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-body-2xlg font-bold text-dark dark:text-white">
            User Growth Overview
          </h2>
          <PeriodPicker defaultValue={currentTimeFrame} sectionKey="system_admin_payments_overview" />
        </div>
        <div className="h-64 flex items-center justify-center">
          <p className="text-gray-500">Loading user growth data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={cn(
        "grid gap-2 rounded-[10px] bg-white px-7.5 pb-6 pt-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card",
        className,
      )}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-body-2xlg font-bold text-dark dark:text-white">
            User Growth Overview
          </h2>
          <PeriodPicker defaultValue={currentTimeFrame} sectionKey="system_admin_payments_overview" />
        </div>
        <div className="h-64 flex items-center justify-center">
          <p className="text-red-500">Error: {error}</p>
        </div>
      </div>
    );
  }

  if (!hasUserData) {
    return (
      <div className={cn(
        "grid gap-2 rounded-[10px] bg-white px-7.5 pb-6 pt-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card",
        className,
      )}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-body-2xlg font-bold text-dark dark:text-white">
            User Growth Overview
          </h2>
          <PeriodPicker defaultValue={currentTimeFrame} sectionKey="system_admin_payments_overview" />
        </div>
        <div className="h-64 flex items-center justify-center">
          <p className="text-gray-500">No user growth data available</p>
        </div>
      </div>
    );
  }

  // Prepare data for the chart (simple bar chart for total vs active users, with growth rates)
  const chartData = [
    {
      label: "Total Users",
      value: totalUsers,
      growth: totalUsersGrowth,
    },
    {
      label: "Active Users",
      value: activeUsers,
      growth: activeUsersGrowth,
    },
  ];

  // Use PaymentsOverviewChart if it supports this, else render a simple chart
  return (
    <div
      className={cn(
        "grid gap-2 rounded-[10px] bg-white px-7.5 pb-6 pt-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-body-2xlg font-bold text-dark dark:text-white">
          User Growth Overview
        </h2>
        <PeriodPicker 
          defaultValue={currentTimeFrame} 
          sectionKey="system_admin_payments_overview"
        />
      </div>

      {/* Simple bar chart for user growth */}
      <div className="flex flex-col md:flex-row gap-8 justify-center items-center mt-6 mb-4">
        {chartData.map((item) => (
          <div key={item.label} className="flex flex-col items-center">
            <div className="text-3xl font-bold text-primary mb-1">{standardFormat(item.value)}</div>
            <div className="text-sm text-gray-600 dark:text-gray-300 mb-1">{item.label}</div>
            <div className={
              item.growth > 0
                ? "text-green-600 dark:text-green-400"
                : item.growth < 0
                ? "text-red-600 dark:text-red-400"
                : "text-gray-500 dark:text-gray-400"
            }>
              {item.growth > 0 && '+'}{item.growth}%
            </div>
          </div>
        ))}
      </div>

      {/* Optionally, you can add a chart visualization here if you want trends */}
    </div>
  );
} 