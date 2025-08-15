"use client";

import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, Shield, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface RequireSuperAdminProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  redirectTo?: string;
}

export function RequireSuperAdmin({ 
  children, 
  fallback,
  redirectTo = "/dashboard" 
}: RequireSuperAdminProps) {
  const { user, loading, isSuperAdmin, isAuthenticated } = useAuth();
  const router = useRouter();
  const [showAccessDenied, setShowAccessDenied] = useState(false);

  useEffect(() => {
    if (!loading) {
      if (!isAuthenticated) {
        // Not authenticated, redirect to login
        router.push('/sign-in');
        return;
      }

      if (!isSuperAdmin) {
        // Not a super admin, show access denied
        setShowAccessDenied(true);
        // Optionally redirect after a delay
        setTimeout(() => {
          router.push(redirectTo);
        }, 3000);
        return;
      }

      // Super admin, allow access
      setShowAccessDenied(false);
    }
  }, [loading, isAuthenticated, isSuperAdmin, router, redirectTo]);

  // Show loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          <p className="text-gray-600">Verifying permissions...</p>
        </div>
      </div>
    );
  }

  // Show access denied
  if (showAccessDenied) {
    return fallback || (
      <div className="flex items-center justify-center min-h-[400px] p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 h-12 w-12 rounded-full bg-red-100 flex items-center justify-center">
              <AlertTriangle className="h-6 w-6 text-red-600" />
            </div>
            <CardTitle className="text-xl text-red-600">Access Denied</CardTitle>
            <CardDescription>
              You don't have permission to access this page. Only Super Administrators can manage institutions.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <div className="text-sm text-gray-600">
              <p>Current user: {user?.firstName} {user?.lastName}</p>
              <p>Role: {user?.primaryRole?.name || user?.defaultRole?.name}</p>
            </div>
            <Button 
              onClick={() => router.push(redirectTo)}
              className="w-full"
            >
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show super admin content
  if (isAuthenticated && isSuperAdmin) {
    return (
      <div className="space-y-4">
        {/* Super Admin Header */}
        <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-4 rounded-lg">
          <div className="flex items-center gap-3">
            <Shield className="h-6 w-6" />
            <div>
              <h2 className="text-lg font-semibold">Super Administrator Panel</h2>
              <p className="text-sm opacity-90">
                Manage institutions, users, and system-wide settings
              </p>
            </div>
          </div>
        </div>
        
        {/* Main Content */}
        {children}
      </div>
    );
  }

  // Fallback loading state
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <p className="text-gray-600">Loading...</p>
      </div>
    </div>
  );
} 