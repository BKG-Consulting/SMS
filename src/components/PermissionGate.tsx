"use client";

import { useState, useEffect, ReactNode } from 'react';
import { usePermissionCheck } from '@/hooks/usePermissionCheck';
import { Loader2 } from 'lucide-react';

interface PermissionGateProps {
  permission: string;
  children: ReactNode;
  fallback?: ReactNode;
  loadingFallback?: ReactNode;
  showLoading?: boolean;
}

/**
 * PermissionGate component that shows/hides content based on permissions
 * Uses on-demand permission checking instead of complex permission context
 */
export function PermissionGate({ 
  permission, 
  children, 
  fallback = null,
  loadingFallback = null,
  showLoading = true
}: PermissionGateProps) {
  const { hasPermission, getCachedPermission, isLoadingPermission } = usePermissionCheck();
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const checkPermission = async () => {
      // Check cache first
      const cached = getCachedPermission(permission);
      if (cached !== undefined) {
        setHasAccess(cached);
        return;
      }

      // Check if already loading
      if (isLoadingPermission(permission)) {
        setIsLoading(true);
        return;
      }

      // Perform permission check
      setIsLoading(true);
      try {
        const result = await hasPermission(permission);
        setHasAccess(result);
      } catch (error) {
        console.error(`Error checking permission ${permission}:`, error);
        setHasAccess(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkPermission();
  }, [permission, hasPermission, getCachedPermission, isLoadingPermission]);

  // Show loading fallback
  if (isLoading && showLoading) {
    return loadingFallback ? (
      <>{loadingFallback}</>
    ) : (
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Loader2 className="h-3 w-3 animate-spin" />
        Checking permissions...
      </div>
    );
  }

  // Show content if user has permission
  if (hasAccess === true) {
    return <>{children}</>;
  }

  // Show fallback if user doesn't have permission
  return <>{fallback}</>;
}

/**
 * Hook for conditional rendering based on permissions
 */
export function usePermissionGate(permission: string) {
  const { hasPermission, getCachedPermission, isLoadingPermission } = usePermissionCheck();
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const checkPermission = async () => {
      // Check cache first
      const cached = getCachedPermission(permission);
      if (cached !== undefined) {
        setHasAccess(cached);
        return;
      }

      // Check if already loading
      if (isLoadingPermission(permission)) {
        setIsLoading(true);
        return;
      }

      // Perform permission check
      setIsLoading(true);
      try {
        const result = await hasPermission(permission);
        setHasAccess(result);
      } catch (error) {
        console.error(`Error checking permission ${permission}:`, error);
        setHasAccess(false);
      } finally {
        setIsLoading(false);
      }
    };

    checkPermission();
  }, [permission, hasPermission, getCachedPermission, isLoadingPermission]);

  return {
    hasAccess,
    isLoading,
    checkPermission: () => hasPermission(permission)
  };
} 