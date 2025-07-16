"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { PeriodPicker } from "@/components/period-picker";
import { cn } from "@/lib/utils";
import { getSystemAdminWeeksProfitData } from "@/api/charts.services";
import { WeeksProfitChart } from "../weeks-profit/chart";

type PropsType = {
  timeFrame?: string;
  className?: string;
};

// Module-level cache to persist across component unmounts/remounts
const weeksProfitCache: { [key: string]: { data: any, lastFetched: number } } = {};

export function SystemAdminWeeksProfit({ className, timeFrame }: PropsType) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const searchParams = useSearchParams();

  // Get the current timeFrame from URL params
  const currentTimeFrame = searchParams.get('selected_time_frame')?.includes('system_admin_weeks_profit:') 
    ? searchParams.get('selected_time_frame')?.split(',').find(param => param.includes('system_admin_weeks_profit:'))?.split(':')[1] || timeFrame || "this week"
    : timeFrame || "this week";

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      const now = Date.now();
      const cache = weeksProfitCache[currentTimeFrame];
      const cacheValid = cache && cache.lastFetched && now - cache.lastFetched < 5 * 60 * 1000; // 5 min
      if (cache && cacheValid) {
        setData(cache.data);
        setLoading(false);
        return;
      }
      try {
        const result = await getSystemAdminWeeksProfitData(currentTimeFrame);
        weeksProfitCache[currentTimeFrame] = { data: result, lastFetched: now };
        setData(result);
      } catch (err: any) {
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
        "rounded-[10px] bg-white px-7.5 pt-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card",
        className,
      )}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-body-2xlg font-bold text-dark dark:text-white">
            Department & Campus Activity {currentTimeFrame}
          </h2>
          <PeriodPicker
            items={["this week", "last week"]}
            defaultValue={currentTimeFrame}
            sectionKey="system_admin_weeks_profit"
          />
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
        "rounded-[10px] bg-white px-7.5 pt-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card",
        className,
      )}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-body-2xlg font-bold text-dark dark:text-white">
            Department & Campus Activity {currentTimeFrame}
          </h2>
          <PeriodPicker
            items={["this week", "last week"]}
            defaultValue={currentTimeFrame}
            sectionKey="system_admin_weeks_profit"
          />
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
        "rounded-[10px] bg-white px-7.5 pt-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card",
        className,
      )}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-body-2xlg font-bold text-dark dark:text-white">
            Department & Campus Activity {currentTimeFrame}
          </h2>
          <PeriodPicker
            items={["this week", "last week"]}
            defaultValue={currentTimeFrame}
            sectionKey="system_admin_weeks_profit"
          />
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
        "rounded-[10px] bg-white px-7.5 pt-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-body-2xlg font-bold text-dark dark:text-white">
          Department & Campus Activity {currentTimeFrame}
        </h2>

        <PeriodPicker
          items={["this week", "last week"]}
          defaultValue={currentTimeFrame}
          sectionKey="system_admin_weeks_profit"
        />
      </div>

      <WeeksProfitChart data={data} />
    </div>
  );
} 