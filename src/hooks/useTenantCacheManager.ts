import { useEffect, useRef } from 'react';
import { useOptimizedInstitutionStore } from '@/store/optimizedInstitutionStore';
import { useInstitutionBaseStore } from '@/store/institutionBaseStore';
import { useTenantsStore } from '@/store/tenantsStore';

/**
 * Custom hook to manage cache clearing when switching between tenants
 * This ensures that cached data from previous tenants doesn't contaminate
 * the current tenant's view in the institution dashboard
 */
export function useTenantCacheManager() {
  const optimizedStore = useOptimizedInstitutionStore();
  const currentInstitution = useTenantsStore(state => state.currentInstitution);
  const prevTenantIdRef = useRef<string | null>(null);

  useEffect(() => {
    const currentTenantId = currentInstitution?.id || null;
    const prevTenantId = prevTenantIdRef.current;

    // Clear cache when switching between different tenants
    if (currentTenantId && prevTenantId && currentTenantId !== prevTenantId) {
      console.log(`🧹 Tenant switch detected: ${prevTenantId} → ${currentTenantId}`);
      console.log('Clearing all institution store caches...');
      
      // Clear optimized store cache
      optimizedStore.actions.clearTenantData();
      optimizedStore.actions.setTenant(currentTenantId);
      
      // Clear base store cache (departments, roles, users)
      useInstitutionBaseStore.getState().clearTenantData();
      
      console.log('✅ All store caches cleared for tenant switch');
    } else if (currentTenantId && !prevTenantId) {
      // Initial tenant selection
      console.log(`🎯 Initial tenant selection: ${currentTenantId}`);
      optimizedStore.actions.setTenant(currentTenantId);
    }

    // Update the previous tenant ID reference
    prevTenantIdRef.current = currentTenantId;
  }, [currentInstitution?.id, optimizedStore.actions]);

  return {
    clearCache: () => {
      console.log('🧹 Manual cache clear requested');
      optimizedStore.actions.clearTenantData();
    },
    setTenant: (tenantId: string) => {
      console.log(`🎯 Manual tenant switch to: ${tenantId}`);
      optimizedStore.actions.setTenant(tenantId);
    },
    currentTenantId: currentInstitution?.id || null,
  };
}
