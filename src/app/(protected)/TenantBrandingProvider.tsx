"use client";

import { useTenantStyles } from '@/hooks/useTenantStyles';
import { ReactNode } from 'react';

interface TenantBrandingProviderProps {
  children: ReactNode;
}

/**
 * Provider component that applies tenant branding styles to the entire protected area
 */
export function TenantBrandingProvider({ children }: TenantBrandingProviderProps) {
  // Apply tenant styles globally
  useTenantStyles();

  return <>{children}</>;
}
