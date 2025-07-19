"use client";
import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { getDashboardRoute } from "@/utils/institutionUtils";

export function RequireSuperAdmin({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();

  // For routing decisions, use the default role as the primary context
  const isSuperAdmin = user && (
    // Primary check: default role (for routing context)
    user.defaultRole?.name?.toUpperCase() === "SUPER_ADMIN" ||
    // Fallback checks for other role locations
    user.primaryRole?.name?.toUpperCase() === "SUPER_ADMIN" ||
    user.userRoles?.some((r: any) => (typeof r === "string" ? r : r.name)?.toUpperCase() === "SUPER_ADMIN") ||
    user.roles?.some((r: any) => (typeof r === "string" ? r : r.name)?.toUpperCase() === "SUPER_ADMIN") ||
    user.departmentRoles?.some((dr: any) => dr.role?.name?.toUpperCase() === "SUPER_ADMIN")
  );

  useEffect(() => {
    console.log('RequireSuperAdmin Debug:', {
      user: user ? 'exists' : 'null',
      defaultRole: user?.defaultRole,
      primaryRole: user?.primaryRole,
      userRoles: user?.userRoles,
      roles: user?.roles,
      departmentRoles: user?.departmentRoles,
      isSuperAdmin,
      routingDecision: user?.defaultRole?.name || 'No default role'
    });

    if (!user) return; // Wait for user to load
    
    if (!isSuperAdmin) {
      console.log('RequireSuperAdmin: User is not super admin, redirecting based on default role:', user.defaultRole?.name);
      console.log('User roles:', user.userRoles, user.roles, user.primaryRole, user.defaultRole);
      router.replace(getDashboardRoute(user));
    } else {
      console.log('RequireSuperAdmin: User is super admin (default role), allowing access');
    }
  }, [isSuperAdmin, user, router]);

  if (!user) {
    console.log('RequireSuperAdmin: No user yet, showing loading');
    return <div>Loading...</div>; // Show loading instead of null
  }
  
  if (!isSuperAdmin) {
    console.log('RequireSuperAdmin: Not super admin, showing nothing');
    return null;
  }

  console.log('RequireSuperAdmin: Rendering children for super admin');
  return <>{children}</>;
} 