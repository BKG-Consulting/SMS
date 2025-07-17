'use client';

import { formatMessageTime } from "@/lib/format-message-time";
import { cn } from "@/lib/utils";
import { useEffect } from "react";
import { useSystemAdminDashboardStore } from "@/store/systemAdminDashboardStore";
import { useAuth } from "@/context/auth-context";

interface RecentUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  verified: boolean;
  createdAt: string;
  department?: {
    name: string;
  };
}

export function RecentUsersCard({ className = "" }: { className?: string }) {
  const { data, loading, error, fetchData } = useSystemAdminDashboardStore();
  const { token, loading: authLoading } = useAuth();

  useEffect(() => {
    console.log('[RecentUsersCard] authLoading:', authLoading, 'token:', token);
    if (!authLoading && token) {
      console.log('[RecentUsersCard] Fetching data with token:', token ? token.slice(0, 10) : token);
      fetchData(token);
    }
  }, [token, authLoading, fetchData]);

  console.log('[RecentUsersCard] Render - authLoading:', authLoading, 'token:', token, 'loading:', loading, 'error:', error, 'data:', data);

  if (authLoading) {
    return (
      <div className="col-span-12 rounded-[10px] bg-white py-6 shadow-1 dark:bg-gray-dark dark:shadow-card xl:col-span-4">
        <h2 className="mb-5.5 px-7.5 text-body-2xlg font-bold text-dark dark:text-white">
          Recent Users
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
          Recent Users
        </h2>
        <div className="px-7.5 py-8 text-center text-red-500">
          Error loading recent users: {typeof error === 'string' ? error : (error as any)?.message || JSON.stringify(error)}
        </div>
      </div>
    );
  }

  const users = data?.recentUsers || [];

  return (
    <div className={cn("w-full bg-white border border-gray-200 rounded-lg shadow-sm overflow-x-auto", className)}>
      <h2 className="px-6 pt-6 pb-2 text-lg font-semibold text-gray-900 border-b border-b-[#00A79D] tracking-wide">
        Recent Users
      </h2>
      <table className="min-w-full divide-y divide-gray-100">
        <thead className="bg-white">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-b-[#00A79D]">Name</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-b-[#00A79D]">Email</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-b-[#00A79D]">Department</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-b-[#00A79D]">Status</th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-b-[#00A79D]">Joined</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-100">
          {users.map((user: RecentUser, key: number) => (
            <tr key={key} className="hover:bg-[#F6FAF9] transition-colors">
              <td className="px-6 py-4 whitespace-nowrap flex items-center gap-3">
                <span className="inline-flex items-center justify-center h-9 w-9 rounded-full border border-gray-200 bg-white text-base font-semibold text-gray-700" style={{ borderColor: '#00A79D' }}>
                  {user.firstName?.[0]}{user.lastName?.[0]}
                </span>
                <span className="font-medium text-gray-900">{user.firstName} {user.lastName}</span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-gray-700">{user.email}</td>
              <td className="px-6 py-4 whitespace-nowrap text-gray-600">{user.department?.name || 'No Department'}</td>
              <td className="px-6 py-4 whitespace-nowrap">
                <span className="inline-flex items-center gap-2">
                  <span className={cn(
                    "h-2.5 w-2.5 rounded-full",
                    user.verified ? "bg-[#00A79D]" : "bg-[#EF8201]"
                  )} />
                  <span className="text-xs text-gray-600">{user.verified ? 'Verified' : 'Pending'}</span>
                </span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500">{formatMessageTime(user.createdAt)}</td>
            </tr>
          ))}
          {users.length === 0 && (
            <tr>
              <td colSpan={5} className="px-6 py-8 text-center text-gray-400">No recent users found</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
} 