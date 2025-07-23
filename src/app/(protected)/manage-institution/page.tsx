'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { departmentService } from '@/api/departmentService';
import { fetchUsers } from '@/api/tenantService';
import { useAuthStore } from '@/store/authStore';
import { InstitutionDashboard } from '@/components/InstitutionManagement';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, Shield, Building2, Users } from 'lucide-react';
import { RequireSystemAdmin } from '@/components/RequireSystemAdmin';
import { UserFormModal } from '@/components/InstitutionManagement/UserFormModal';
import { DepartmentFormModal } from '@/components/InstitutionManagement/DepartmentFormModal';
import { useInstitutionBaseStore } from '@/store/institutionBaseStore';
import { useDepartments, useDepartmentActions } from '@/store/departmentStore';
import { useUsers, useUserActions } from '@/store/userStore';
import { useTenant } from '@/context/tenant-context';

export default function ManageInstitutionPage() {
  const { user, isAuthenticated } = useAuthStore();
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [departmentModalOpen, setDepartmentModalOpen] = useState(false);
  const { user: currentUser } = useAuthStore();
  const { branding } = useTenant();

  // Handle authentication check
  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 p-6 md:p-8">
        <div className="max-w-7xl mx-auto">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Authentication required. Please log in to access institution management.
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  if (!user.tenantId) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 p-6 md:p-8">
        <div className="max-w-7xl mx-auto">
          <Alert>
            <Shield className="h-4 w-4" />
            <AlertDescription>
              You don't have access to institution management. Please contact your administrator.
            </AlertDescription>
          </Alert>
        </div>
      </div>
    );
  }

  // Enhanced user creation handler
  const handleUserCreated = useCallback(async (userPayload: any) => {
    // Refetch users and departments after user creation
    try {
      if (currentUser?.tenantId) {
        await fetchUsers(currentUser.tenantId, currentUser.token);
        await departmentService.getDepartments();
      } else {
        // Fallback: reload the page if tenantId is not available
        window.location.reload();
      }
    } catch (e) {
      // As a last resort, reload the page
      window.location.reload();
    }
  }, [currentUser]);

  return (
    <RequireSystemAdmin>
      <div className="min-h-screen p-6 md:p-8" style={{ background: branding?.primaryColor ? `linear-gradient(to bottom, ${branding.primaryColor}11, #fff)` : undefined }}>
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col items-center mb-6">
            {branding?.logoUrl && branding.logoUrl !== '/images/default-logo.png' ? (
              <img src={branding.logoUrl} alt={branding.name} width={48} height={48} className="mb-2 object-contain" />
            ) : (
              <div className="mb-2 h-12 w-12 rounded-full bg-gray-200 flex items-center justify-center" />
            )}
            <h2 className="text-2xl font-bold mb-1" style={{ color: branding?.primaryColor }}>
              {branding?.name || 'Institution Management'}
            </h2>
          </div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="space-y-6"
          >
            {/* Main Dashboard - Using Optimized Components */}
            <InstitutionDashboard 
              tenantId={user.tenantId}
              useOptimizedComponents={true}
              className="bg-white rounded-xl shadow-lg border border-gray-200 p-6"
            />
          </motion.div>
        </div>
      </div>
    </RequireSystemAdmin>
  );
}