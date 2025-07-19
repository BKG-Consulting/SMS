"use client";
import { useAuth } from "@/context/auth-context";

export function DebugUserInfo() {
  const { user } = useAuth();

  if (!user) {
    return <div className="p-4 bg-yellow-100 border border-yellow-400 rounded">No user data</div>;
  }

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

  return (
    <div className="p-4 bg-blue-100 border border-blue-400 rounded text-sm">
      <h3 className="font-bold mb-2">Debug User Info</h3>
      <div className="space-y-1">
        <div><strong>Email:</strong> {user.email}</div>
        <div><strong>Name:</strong> {user.firstName} {user.lastName}</div>
        <div><strong>Tenant:</strong> {user.tenantName} ({user.tenantId})</div>
        <div><strong>Is Super Admin:</strong> {isSuperAdmin ? 'YES' : 'NO'}</div>
        <div><strong>Routing Decision (Default Role):</strong> <span className="font-bold text-blue-600">{user.defaultRole?.name || 'No default role'}</span></div>
        <div><strong>Primary Role:</strong> {JSON.stringify(user.primaryRole)}</div>
        <div><strong>All User Roles:</strong> {JSON.stringify(user.userRoles)}</div>
        <div><strong>Legacy Roles:</strong> {JSON.stringify(user.roles)}</div>
        <div><strong>Department Roles:</strong> {JSON.stringify(user.departmentRoles)}</div>
      </div>
    </div>
  );
} 