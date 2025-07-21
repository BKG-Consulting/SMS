"use client";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getDashboardRoute } from "@/utils/institutionUtils";
import { SidebarSkeleton } from '@/components/Layouts/sidebar/SidebarSkeleton';

function hasSystemAdminRole(user: any) {
  if (!user) return false;
  const allRoles = [
    ...(user.roles || []),
    ...(user.userRoles || []),
    user.defaultRole,
    user.primaryRole,
  ].filter(Boolean);
  return allRoles.some((r: any) => (typeof r === "string" ? r : r.name)?.toUpperCase() === "SYSTEM_ADMIN");
}

export function RequireSystemAdmin({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  const isSystemAdmin = hasSystemAdminRole(user);

  useEffect(() => {
    // Only redirect if not loading and user is present
    if (!loading && user && !isSystemAdmin) {
      router.replace(getDashboardRoute(user));
    }
  }, [isSystemAdmin, user, loading, router]);

  if (loading || !user) return <SidebarSkeleton />;
  if (!isSystemAdmin) return null;

  return <>{children}</>;
} 