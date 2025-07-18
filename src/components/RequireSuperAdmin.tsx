"use client";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getDashboardRoute } from "@/utils/institutionUtils";

export function RequireSuperAdmin({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();

  const isSuperAdmin = user?.roles?.some((r: any) => (typeof r === "string" ? r : r.name)?.toUpperCase() === "SUPER_ADMIN");

  useEffect(() => {
    if (!isSuperAdmin) {
      router.replace(getDashboardRoute(user));
    }
  }, [isSuperAdmin, user, router]);

  if (!isSuperAdmin) return null;

  return <>{children}</>;
} 