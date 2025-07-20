'use client';

import { formatMessageTime } from "@/lib/format-message-time";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { dashboardService } from "@/api/dashboardService";

interface RecentTenant {
  id: string;
  name: string;
  domain: string;
  email: string;
  type: string;
  status: string;
  createdAt: string;
  _count: {
    users: number;
    departments: number;
    campuses: number;
  };
}

export function RecentTenantsCard() {
  const [tenants, setTenants] = useState<RecentTenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchTenants = async () => {
      try {
        console.log('RecentTenantsCard - Starting to fetch tenants...');
        const response = await dashboardService.getTenantsWithStats(1, 5);
        console.log('RecentTenantsCard - Tenants data:', response);
        
        setTenants(response.tenants || []);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching recent tenants:', error);
        setError(error instanceof Error ? error.message : 'Unknown error');
        setLoading(false);
      }
    };

    fetchTenants();
  }, []);

  if (loading) {
    return (
      <div className="col-span-12 rounded-[10px] bg-white py-6 shadow-1 dark:bg-gray-dark dark:shadow-card xl:col-span-4">
        <h2 className="mb-5.5 px-7.5 text-body-2xlg font-bold text-dark dark:text-white">
          Recent Tenants
        </h2>
        <div className="px-7.5 py-8">
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center gap-4.5">
                <div className="size-14 rounded-full bg-gray-200"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="col-span-12 rounded-[10px] bg-white py-6 shadow-1 dark:bg-gray-dark dark:shadow-card xl:col-span-4">
        <h2 className="mb-5.5 px-7.5 text-body-2xlg font-bold text-dark dark:text-white">
          Recent Tenants
        </h2>
        <div className="px-7.5 py-8 text-center text-red-500">
          Error loading recent tenants: {error}
        </div>
      </div>
    );
  }

  return (
    <div className="col-span-12 rounded-[10px] bg-white py-6 shadow-1 dark:bg-gray-dark dark:shadow-card xl:col-span-4">
      <h2 className="mb-5.5 px-7.5 text-body-2xlg font-bold text-dark dark:text-white">
        Recent Tenants
      </h2>

      <ul>
        {tenants.map((tenant: RecentTenant, key: number) => (
          <li key={key}>
            <div className="flex items-center gap-4.5 px-7.5 py-3">
              <div className="relative shrink-0">
                <div className="size-14 rounded-full bg-gray-2 flex items-center justify-center dark:bg-dark-2">
                  <span className="text-lg font-semibold text-dark dark:text-white">
                    {tenant.name?.[0]}
                  </span>
                </div>

                <span
                  className={cn(
                    "absolute bottom-0 right-0 size-3.5 rounded-full ring-2 ring-white dark:ring-dark-2",
                    tenant.status === 'ACTIVE' ? "bg-green" : "bg-orange-light",
                  )}
                />
              </div>

              <div className="relative flex-grow">
                <h3 className="font-medium text-dark dark:text-white">
                  {tenant.name}
                </h3>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-medium text-dark-4 dark:text-dark-6 xl:max-w-[8rem]">
                    {tenant.domain}
                  </span>

                  <span className="text-xs text-dark-4 dark:text-dark-6">
                    {tenant.type}
                  </span>
                </div>

                <div className="flex items-center gap-2 mt-1">
                  <span className={cn(
                    "size-4 rounded-full",
                    tenant.status === 'ACTIVE' ? "bg-green" : "bg-orange-light"
                  )} />
                  <span className="text-xs text-dark-4 dark:text-dark-6">
                    {tenant.status}
                  </span>
                </div>

                <div className="flex items-center gap-4 mt-1 text-xs text-dark-4 dark:text-dark-6">
                  <span>{tenant._count?.users ?? 0} users</span>
                  <span>{tenant._count?.departments ?? 0} depts</span>
                  <span>{tenant._count?.campuses ?? 0} campuses</span>
                </div>

                <time
                  className="text-xs text-dark-4 dark:text-dark-6"
                  dateTime={tenant.createdAt}
                >
                  Created {formatMessageTime(tenant.createdAt)}
                </time>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {tenants.length === 0 && (
        <div className="px-7.5 py-8 text-center text-dark-4 dark:text-dark-6">
          No recent tenants found
        </div>
      )}
    </div>
  );
} 