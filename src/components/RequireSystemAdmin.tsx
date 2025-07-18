"use client";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getDashboardRoute } from "@/utils/institutionUtils";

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
  const { user } = useAuth();
  const router = useRouter();

  const isSystemAdmin = hasSystemAdminRole(user);

  useEffect(() => {
    if (!isSystemAdmin) {
      router.replace(getDashboardRoute(user));
    }
  }, [isSystemAdmin, user, router]);

  if (!isSystemAdmin) return null;

  return <>{children}</>;
} 