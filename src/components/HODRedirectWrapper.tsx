"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/store/authStore";

interface HODRedirectWrapperProps {
  children: React.ReactNode;
}

export default function HODRedirectWrapper({ children }: HODRedirectWrapperProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuthStore();

  useEffect(() => {
    // Check if user is HOD and is accessing findings-manager
    const isHOD = user?.roles?.some(role => role.name === 'HOD');
    const currentPath = window.location.pathname;
    const isFindingsManager = currentPath.includes('/findings-manager');
    
    if (isHOD && isFindingsManager) {
      // Extract parameters from the current URL
      const urlParts = currentPath.split('/');
      const auditIdIndex = urlParts.findIndex(part => part === 'audits') + 2;
      const auditId = urlParts[auditIdIndex];
      
      // Get department from search params
      const department = searchParams.get('department');
      
      if (auditId) {
        // Redirect HOD to the proper review page
        const params = new URLSearchParams();
        params.set('auditId', auditId);
        if (department) {
          params.set('department', decodeURIComponent(department));
        }
        
        const redirectUrl = `/hod/findings-review?${params.toString()}`;
        router.replace(redirectUrl);
        return;
      }
    }
  }, [user, router, searchParams]);

  return <>{children}</>;
}
