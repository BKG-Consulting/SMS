"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { TenantInfo, getSubdomain, getTenantFromSubdomain, getTenantBranding } from '@/utils/tenantUtils';

interface TenantContextType {
  tenant: TenantInfo | null;
  branding: ReturnType<typeof getTenantBranding>;
  loading: boolean;
  error: string | null;
  subdomain: string | null;
}

const TenantContext = createContext<TenantContextType | undefined>(undefined);

export function TenantProvider({ children }: { children: React.ReactNode }) {
  const [tenant, setTenant] = useState<TenantInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [subdomain, setSubdomain] = useState<string | null>(null);

  useEffect(() => {
    // Only run on client side
    if (typeof window === 'undefined') return;

    async function loadTenant() {
      try {
        setLoading(true);
        setError(null);
        
        const currentSubdomain = getSubdomain();
        setSubdomain(currentSubdomain);
        
        console.log('Loading tenant for subdomain:', currentSubdomain);
        
        if (currentSubdomain) {
          const tenantData = await getTenantFromSubdomain(currentSubdomain);
          console.log('Tenant data received:', tenantData);
          setTenant(tenantData);
        } else {
          console.log('No subdomain found');
        }
      } catch (err) {
        console.error('Failed to load tenant:', err);
        setError('Failed to load tenant information');
      } finally {
        setLoading(false);
      }
    }

    loadTenant();
  }, []);

  // Debug: Log the tenant object after fetch
  useEffect(() => {
    if (tenant) {
      console.log('Tenant loaded in context:', tenant);
    }
  }, [tenant]);

  const branding = getTenantBranding(tenant);

  return (
    <TenantContext.Provider value={{
      tenant,
      branding,
      loading,
      error,
      subdomain
    }}>
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  const context = useContext(TenantContext);
  if (context === undefined) {
    throw new Error('useTenant must be used within a TenantProvider');
  }
  return context;
} 