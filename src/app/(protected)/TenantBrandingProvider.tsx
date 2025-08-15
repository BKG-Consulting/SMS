"use client";

import { useTenantStyles } from '@/hooks/useTenantStyles';
import { ReactNode, useState, useEffect } from 'react';

interface TenantBrandingProviderProps {
  children: ReactNode;
}

/**
 * Client-only wrapper to prevent SSR issues
 */
function ClientOnlyTenantBranding({ children }: TenantBrandingProviderProps) {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) {
    return <>{children}</>;
  }

  return <TenantBrandingContent>{children}</TenantBrandingContent>;
}

/**
 * Provider component that applies tenant branding styles to the entire protected area
 */
function TenantBrandingContent({ children }: TenantBrandingProviderProps) {
  // Apply tenant styles globally
  useTenantStyles();

  return <>{children}</>;
}

export function TenantBrandingProvider({ children }: TenantBrandingProviderProps) {
  return <ClientOnlyTenantBranding>{children}</ClientOnlyTenantBranding>;
}
