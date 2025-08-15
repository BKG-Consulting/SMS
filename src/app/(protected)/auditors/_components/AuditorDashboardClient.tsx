"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  BarChart3,
  FileText,
  Users,
  Calendar,
  Clock,
  CheckCircle,
  AlertTriangle,
  Plus,
  Eye,
  ChevronRight,
  TrendingUp,
  Loader2,
  RefreshCw
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";
import { useAuditPrograms } from "@/hooks/useAuditPrograms";
import { getOverviewData } from '@/app/(protected)/documents/fetch';
import { hasDefaultRole } from "@/utils/roleUtils";
import { usePermissions } from "@/context/permission-context";

interface AuditorDashboardClientProps {
  selectedTimeFrame: string;
}

export default function AuditorDashboardClient({ selectedTimeFrame }: AuditorDashboardClientProps) {
  const router = useRouter();
  const { user: currentUser, accessToken, hydrated } = useAuthStore();
  const { programs, loading: programsLoading } = useAuditPrograms();
  const { hasPermission } = usePermissions();

  // Documents data
  const [documentsData, setDocumentsData] = useState<any>(null);
  const [documentsLoading, setDocumentsLoading] = useState(true);

  // Permission-based checks (same as audit programs page)
  const canCreateProgram = hasPermission('auditProgram:create');
  const canManageDocuments = hasPermission('document:create');
  const canViewDocuments = hasPermission('document:view');
  const canManageChecklists = hasPermission('checklist:create');
  const canScheduleMeetings = hasPermission('meeting:create');

  // Role checks (for backward compatibility)
  const isMR = currentUser ? hasDefaultRole(currentUser, 'MR') : false;
  
  // Load documents overview data
  useEffect(() => {
    if (!accessToken) return;
    
    const loadDocumentsData = async () => {
      try {
        setDocumentsLoading(true);
        const data = await getOverviewData(accessToken);
        setDocumentsData(data);
      } catch (error) {
        console.error('Failed to load documents data:', error);
        toast.error('Failed to load documents overview');
      } finally {
        setDocumentsLoading(false);
      }
    };

    loadDocumentsData();
  }, [accessToken]);

  const handleRefresh = () => {
    toast.success("Dashboard refreshed");
    // Add refresh logic here
  };

  if (!hydrated) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
        <span className="ml-4 text-lg text-gray-600">Loading authentication...</span>
      </div>
    );
  }

  // Safe programs array
  const safePrograms = Array.isArray(programs) ? programs : [];

  // Helper function to get status icon
  const getStatusIcon = (status: string) => {
    const statusIcons = {
      DRAFT: <FileText className="h-4 w-4 text-gray-400" />,
      UNDER_REVIEW: <Clock className="h-4 w-4 text-blue-500" />,
      APPROVED: <CheckCircle className="h-4 w-4 text-green-500" />,
      REJECTED: <AlertTriangle className="h-4 w-4 text-red-500" />,
      OBSOLETE: <AlertTriangle className="h-4 w-4 text-orange-500" />,
    };
    return statusIcons[status as keyof typeof statusIcons] || statusIcons.DRAFT;
  };

  // Render permission-based quick actions
  const renderQuickActions = () => {
    return (
      <>
        {canCreateProgram && (
          <Button 
            variant="outline" 
            className="h-20 flex flex-col items-center justify-center gap-2 p-4"
            onClick={() => router.push('/audit-management/audit-programs')}
          >
            <BarChart3 className="h-6 w-6 text-blue-600" />
            <span className="text-sm font-medium">Create Audit Program</span>
          </Button>
        )}
        
        {canManageDocuments && (
          <Button 
            variant="outline" 
            className="h-20 flex flex-col items-center justify-center gap-2 p-4"
            onClick={() => router.push('/documents')}
          >
            <FileText className="h-6 w-6 text-green-600" />
            <span className="text-sm font-medium">Upload Document</span>
          </Button>
        )}
        
        {!canManageDocuments && canViewDocuments && (
          <Button 
            variant="outline" 
            className="h-20 flex flex-col items-center justify-center gap-2 p-4"
            onClick={() => router.push('/documents')}
          >
            <Eye className="h-6 w-6 text-blue-600" />
            <span className="text-sm font-medium">View Documents</span>
          </Button>
        )}
        
        {canManageChecklists && (
          <Button 
            variant="outline" 
            className="h-20 flex flex-col items-center justify-center gap-2 p-4"
            onClick={() => router.push('/auditors/checklists')}
          >
            <Users className="h-6 w-6 text-purple-600" />
            <span className="text-sm font-medium">Manage Checklists</span>
          </Button>
        )}
        
        {canScheduleMeetings && (
          <Button 
            variant="outline" 
            className="h-20 flex flex-col items-center justify-center gap-2 p-4"
            onClick={() => router.push('/auditors')}
          >
            <Calendar className="h-6 w-6 text-orange-600" />
            <span className="text-sm font-medium">Schedule Meeting</span>
          </Button>
        )}
        
        {/* Fallback actions for users without specific permissions */}
        {!canCreateProgram && !canManageDocuments && !canViewDocuments && !canManageChecklists && !canScheduleMeetings && (
          <>
            <Button 
              variant="outline" 
              className="h-20 flex flex-col items-center justify-center gap-2 p-4"
              onClick={() => router.push('/auditors/checklists')}
            >
              <Users className="h-6 w-6 text-green-600" />
              <span className="text-sm font-medium">View Checklists</span>
            </Button>
          </>
        )}
      </>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back, {currentUser?.firstName} {currentUser?.lastName}
          </h1>
          <p className="text-gray-600 mt-1">
            Here's an overview of your audit management activities
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="px-3 py-1">
            {selectedTimeFrame}
          </Badge>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRefresh}
            className="px-4"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Domain Overview Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Audit Programs Summary */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-50 rounded-lg">
                  <BarChart3 className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <CardTitle className="text-lg font-semibold">Audit Programs</CardTitle>
                  <CardDescription className="text-sm">Program management overview</CardDescription>
                </div>
              </div>
              <Badge variant="secondary" className="text-xs">
                {safePrograms.length}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {programsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-100 rounded w-1/2 mt-2"></div>
                  </div>
                ))}
              </div>
            ) : safePrograms.length === 0 ? (
              <div className="text-center py-6">
                <FileText className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm text-gray-500">No audit programs</p>
              </div>
            ) : (
              <div className="space-y-3">
                {safePrograms.slice(0, 3).map((program: any) => (
                  <div key={program.id} className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => router.push(`/audit-management/audit-programs/${program.id}`)}>
                    {getStatusIcon(program.status)}
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium text-gray-900 truncate">{program.title}</h4>
                      <p className="text-xs text-gray-500">{program.audits?.length || 0} audits</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-gray-400" />
                  </div>
                ))}
                {safePrograms.length > 3 && (
                  <div className="text-center pt-2">
                    <Button variant="ghost" size="sm" onClick={() => router.push('/audit-management/audit-programs')}>
                      View all {safePrograms.length} programs
                    </Button>
                  </div>
                )}
              </div>
            )}
            <div className="pt-3 border-t">
              <Button variant="outline" size="sm" className="w-full" onClick={() => router.push('/audit-management/audit-programs')}>
                <Plus className="h-4 w-4 mr-2" />
                {canCreateProgram ? 'Manage Programs' : 'View Programs'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Documents Summary */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-50 rounded-lg">
                  <FileText className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <CardTitle className="text-lg font-semibold">Documents</CardTitle>
                  <CardDescription className="text-sm">Document control overview</CardDescription>
                </div>
              </div>
              <Badge variant="secondary" className="text-xs">
                {documentsData?.total?.value || 0}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {documentsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="animate-pulse">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-100 rounded w-1/2 mt-2"></div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-blue-50">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-blue-500" />
                    <span className="text-sm font-medium">Pending Review</span>
                  </div>
                  <Badge variant="outline" className="text-blue-700 bg-blue-100">
                    {documentsData?.pending?.value || 0}
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-green-50">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <span className="text-sm font-medium">Approved</span>
                  </div>
                  <Badge variant="outline" className="text-green-700 bg-green-100">
                    {documentsData?.approved?.value || 0}
                  </Badge>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-orange-50">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-orange-500" />
                    <span className="text-sm font-medium">Obsolete</span>
                  </div>
                  <Badge variant="outline" className="text-orange-700 bg-orange-100">
                    {documentsData?.obsolete?.value || 0}
                  </Badge>
                </div>
              </div>
            )}
            <div className="pt-3 border-t">
              <Button variant="outline" size="sm" className="w-full" onClick={() => router.push('/documents')}>
                <Eye className="h-4 w-4 mr-2" />
                {canManageDocuments ? 'Manage Documents' : 'View Documents'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Checklists Summary */}
        <Card className="border-0 shadow-sm">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-50 rounded-lg">
                  <Users className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <CardTitle className="text-lg font-semibold">Checklists</CardTitle>
                  <CardDescription className="text-sm">Audit checklist management</CardDescription>
                </div>
              </div>
              <Badge variant="secondary" className="text-xs">
                0
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="text-center py-8">
              <Users className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-500">No checklists available</p>
              <p className="text-xs text-gray-400 mt-1">Checklists will appear here when assigned</p>
            </div>
            <div className="pt-3 border-t">
              <Button variant="outline" size="sm" className="w-full" onClick={() => router.push('/auditors/checklists')}>
                <Plus className="h-4 w-4 mr-2" />
                {isMR ? 'Manage Checklists' : 'View Checklists'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions Section */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-blue-600" />
            Quick Actions
          </CardTitle>
          <CardDescription>
            {canCreateProgram 
              ? "Common tasks for Management Representative"
              : canManageDocuments
              ? "Common tasks for Document Management"
              : "Common tasks and shortcuts for your daily workflow"
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {renderQuickActions()}
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity Section */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Recent Activity</CardTitle>
          <CardDescription>
            Latest updates and activities across all domains
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Clock className="h-8 w-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-500">No recent activity</p>
            <p className="text-xs text-gray-400 mt-1">Activity feed will show your latest actions</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 