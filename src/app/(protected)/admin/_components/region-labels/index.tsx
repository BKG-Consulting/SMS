"use client";

import { getTenantDistribution } from "@/api/tenantService";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const Map = dynamic(() => import("./map"), { ssr: false });

type RegionData = {
  county: string;
  tenantCount: number;
};

export function RegionLabels() {
  const [data, setData] = useState<RegionData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDistribution() {
      try {
        const response = await getTenantDistribution();
        setData(response.data || []);
      } catch (err: any) {
        console.error("Failed to fetch tenant distribution", err);
        setError(err.message || "Failed to fetch tenant distribution");
      } finally {
        setLoading(false);
      }
    }

    fetchDistribution();
  }, []);

  if (loading) {
    return (
      <div className="col-span-12 rounded-[10px] bg-white p-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card xl:col-span-7">
        <h2 className="mb-7 text-body-2xlg font-bold text-dark dark:text-white">
          Region labels
        </h2>
        <div className="h-[422px] flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="col-span-12 rounded-[10px] bg-white p-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card xl:col-span-7">
        <h2 className="mb-7 text-body-2xlg font-bold text-dark dark:text-white">
          Region labels
        </h2>
        <div className="h-[422px] flex items-center justify-center">
          <div className="text-center">
            <p className="text-red-500 mb-2">Failed to load map data</p>
            <p className="text-sm text-gray-500">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="col-span-12 rounded-[10px] bg-white p-7.5 shadow-1 dark:bg-gray-dark dark:shadow-card xl:col-span-7">
      <h2 className="mb-7 text-body-2xlg font-bold text-dark dark:text-white">
        Region labels
      </h2>

      <Map data={data} />
    </div>
  );
}
