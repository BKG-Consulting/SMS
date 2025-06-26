'use client';

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuthStore } from '@/store/authStore';
import { InstitutionDashboard } from '@/components/InstitutionManagement';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle, Shield, Building2, Users } from 'lucide-react';

export default function ManageInstitutionPage() {
  const { user, isAuthenticated } = useAuthStore();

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

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="space-y-6"
        >
          {/* Page Header */}
          <div className="text-center space-y-4">
            <div className="flex items-center justify-center space-x-3">
              <div className="p-3 bg-blue-100 rounded-full">
                <Building2 className="h-8 w-8 text-blue-600" />
              </div>
              <h1 className="text-4xl font-bold text-gray-900">
                Institution Management
              </h1>
            </div>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Manage your institution's departments, roles, users, and settings in one centralized dashboard.
            </p>
          </div>

          {/* Feature Highlights */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-lg p-6 shadow-sm border border-gray-200"
            >
              <div className="flex items-center space-x-3 mb-4">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Building2 className="h-5 w-5 text-green-600" />
                </div>
                <h3 className="font-semibold text-gray-900">Department Management</h3>
              </div>
              <p className="text-gray-600 text-sm">
                Create and manage departments, assign heads, and track organizational structure.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-lg p-6 shadow-sm border border-gray-200"
            >
              <div className="flex items-center space-x-3 mb-4">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Shield className="h-5 w-5 text-purple-600" />
                </div>
                <h3 className="font-semibold text-gray-900">Role & Permissions</h3>
              </div>
              <p className="text-gray-600 text-sm">
                Define custom roles, assign permissions, and manage access control.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white rounded-lg p-6 shadow-sm border border-gray-200"
            >
              <div className="flex items-center space-x-3 mb-4">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Users className="h-5 w-5 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-900">User Management</h3>
              </div>
              <p className="text-gray-600 text-sm">
                Add, edit, and manage users with role assignments and department affiliations.
              </p>
            </motion.div>
          </div>

          {/* Main Dashboard */}
          <InstitutionDashboard 
            tenantId={user.tenantId}
            className="bg-white rounded-xl shadow-lg border border-gray-200 p-6"
          />
        </motion.div>
      </div>
    </div>
  );
}