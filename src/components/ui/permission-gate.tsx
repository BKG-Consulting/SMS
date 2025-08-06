"use client";

import React from 'react';
import { usePermissions } from '@/context/permission-context';

interface PermissionGateProps {
  children: React.ReactNode;
  permissions?: string[];
  fallback?: React.ReactNode;
  requireAll?: boolean; // If true, user needs ALL permissions. If false, user needs ANY permission
}

export function PermissionGate({ 
  children, 
  permissions = [], 
  fallback = null,
  requireAll = true 
}: PermissionGateProps) {
  const { hasPermission } = usePermissions();

  // If no permissions specified, render children
  if (!permissions || permissions.length === 0) {
    return <>{children}</>;
  }

  // Check permissions based on requireAll flag
  const hasAccess = requireAll 
    ? permissions.every(permission => hasPermission(permission)) // AND logic
    : permissions.some(permission => hasPermission(permission)); // OR logic

  if (hasAccess) {
    return <>{children}</>;
  }

  return <>{fallback}</>;
}

// Convenience components for common permission patterns
export function RequirePermission({ 
  children, 
  permission, 
  fallback 
}: { 
  children: React.ReactNode; 
  permission: string; 
  fallback?: React.ReactNode; 
}) {
  return (
    <PermissionGate permissions={[permission]} fallback={fallback}>
      {children}
    </PermissionGate>
  );
}

export function RequireAnyPermission({ 
  children, 
  permissions, 
  fallback 
}: { 
  children: React.ReactNode; 
  permissions: string[]; 
  fallback?: React.ReactNode; 
}) {
  return (
    <PermissionGate permissions={permissions} fallback={fallback} requireAll={false}>
      {children}
    </PermissionGate>
  );
}

export function RequireAllPermissions({ 
  children, 
  permissions, 
  fallback 
}: { 
  children: React.ReactNode; 
  permissions: string[]; 
  fallback?: React.ReactNode; 
}) {
  return (
    <PermissionGate permissions={permissions} fallback={fallback} requireAll={true}>
      {children}
    </PermissionGate>
  );
} 