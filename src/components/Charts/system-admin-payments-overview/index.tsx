"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { PeriodPicker } from "@/components/period-picker";
import { standardFormat } from "@/lib/format-number";
import { cn } from "@/lib/utils";
import { getSystemAdminPaymentsOverviewData } from "@/api/charts.services";
import { PaymentsOverviewChart } from "../payments-overview/chart";

type PropsType = {
  timeFrame?: string;
  className?: string;
};

export function SystemAdminPaymentsOverview({
  timeFrame = "monthly",
  className,
}: PropsType) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();
  
  // Get the current timeFrame from URL params
  const currentTimeFrame = searchParams.get('selected_time_frame')?.includes('system_admin_payments_overview:') 
    ? searchParams.get('selected_time_frame')?.split(',').find(param => param.includes('system_admin_payments_overview:'))?.split(':')[1] || timeFrame
    : timeFrame;

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        console.log('SystemAdminPaymentsOverview: Fetching data for timeFrame:', currentTimeFrame);
        const result = await getSystemAdminPaymentsOverviewData(currentTimeFrame);
        console.log('SystemAdminPaymentsOverview: Data received:', result);
        setData(result);
      } catch (err: any) {
        console.error('SystemAdminPaymentsOverview: Error fetching data:', err);
        setError(err.message || 'Failed to fetch data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [currentTimeFrame]);

  if (loading) {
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
          <p className="text-gray-500">Loading chart data...</p>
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

  if (!data) {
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
          <p className="text-gray-500">No data available</p>
        </div>
      </div>
    );
  }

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

      <PaymentsOverviewChart data={data} />

      <dl className="grid divide-stroke text-center dark:divide-dark-3 sm:grid-cols-2 sm:divide-x [&>div]:flex [&>div]:flex-col-reverse [&>div]:gap-1">
        <div className="dark:border-dark-3 max-sm:mb-3 max-sm:border-b max-sm:pb-3">
          <dt className="text-xl font-bold text-dark dark:text-white">
            {standardFormat(data.received.reduce((acc: number, { y }: { y: number }) => acc + y, 0))}
          </dt>
          <dd className="font-medium dark:text-dark-6">Total Users</dd>
        </div>

        <div>
          <dt className="text-xl font-bold text-dark dark:text-white">
            {standardFormat(data.due.reduce((acc: number, { y }: { y: number }) => acc + y, 0))}
          </dt>
          <dd className="font-medium dark:text-dark-6">Active Users</dd>
        </div>
      </dl>
    </div>
  );
} 