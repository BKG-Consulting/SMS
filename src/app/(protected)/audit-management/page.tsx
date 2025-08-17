"use client";

import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";
import { auditProgramService } from "@/api/auditProgramService";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  ClipboardList, 
  PieChart, 
  Users, 
  FileText, 
  TrendingUp,
  ArrowRight,
  Plus
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePermissionCheck } from "@/hooks/usePermissionCheck";

export default function AuditManagementPage() {
  const { user, accessToken } = useAuthStore();
  const { hasPermission } = usePermissionCheck();
  const router = useRouter();
  const [stats, setStats] = useState({
    activePrograms: 0,
    ongoingAudits: 0,
    pendingReviews: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (accessToken) {
      fetchStats();
    }
  }, [accessToken]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const response = await auditProgramService.getAuditProgramStats();
      setStats({
        activePrograms: response.stats.approved || 0,
        ongoingAudits: response.stats.totalAudits || 0,
        pendingReviews: response.stats.underReview || 0
      });
    } catch (error) {
      console.error('Error fetching audit stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    {
      title: "Create Audit Program",
      description: "Start a new audit program with objectives and scope",
      icon: ClipboardList,
      url: "/audit-management/audit-programs/create",
      permission: 'auditProgram:create',
      color: "bg-blue-500",
    },
    {
      title: "View All Audits",
      description: "Browse and manage all audit activities",
      icon: PieChart,
      url: "/audit-management/audits",
      permission: 'audit:read',
      color: "bg-green-500",
    },
    {
      title: "Team Management",
      description: "Manage audit teams and assignments",
      icon: Users,
      url: "/audit-management/audits/team-management",
      permission: 'audit:assign',
      color: "bg-purple-500",
    },
    {
      title: "Findings Review",
      description: "Review and categorize audit findings",
      icon: FileText,
      url: "/audit-management/audits/findings",
      permission: 'finding:read',
      color: "bg-orange-500",
    },
  ];

  const [filteredActions, setFilteredActions] = useState<any[]>([]);
  const [permissionsLoading, setPermissionsLoading] = useState(true);

  // Check permissions on mount
  useEffect(() => {
    const checkPermissions = async () => {
      if (!user) {
        setFilteredActions([]);
        setPermissionsLoading(false);
        return;
      }

      try {
        const permissionChecks = await Promise.all(
          quickActions.map(async (action) => {
            const hasAccess = await hasPermission(action.permission);
            return { ...action, hasAccess };
          })
        );

        const filtered = permissionChecks.filter(action => action.hasAccess);
        setFilteredActions(filtered);
      } catch (error) {
        console.error('Error checking permissions:', error);
        setFilteredActions([]);
      } finally {
        setPermissionsLoading(false);
      }
    };

    checkPermissions();
  }, [user, hasPermission]);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Audit Management
          </h1>
          <p className="text-gray-600">
            Manage audit programs, individual audits, and track progress across all phases
          </p>
        </div>

        {/* Main Navigation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Audit Programs Card */}
          {!permissionsLoading && (
            <Card className="p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Audit Programs
                  </h3>
                  <p className="text-gray-600">
                    Create and manage audit programs
                  </p>
                </div>
                <ClipboardList className="h-8 w-8 text-blue-500" />
              </div>
              <div className="flex items-center justify-between">
                <div className="text-2xl font-bold text-gray-900">
                  {stats.activePrograms}
                </div>
                <Link href="/audit-management/audit-programs">
                  <Button variant="outline" size="sm">
                    View Programs
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </Card>
          )}

          {/* Individual Audits Card */}
          {!permissionsLoading && (
            <Card className="p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    Individual Audits
                  </h3>
                  <p className="text-gray-600">
                    Manage individual audit activities
                  </p>
                </div>
                <PieChart className="h-8 w-8 text-green-500" />
              </div>
              <div className="flex items-center justify-between">
                <div className="text-2xl font-bold text-gray-900">
                  {stats.ongoingAudits}
                </div>
                <Link href="/audit-management/audits">
                  <Button variant="outline" size="sm">
                    View Audits
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </Button>
                </Link>
              </div>
            </Card>
          )}
        </div>

        {/* Quick Actions */}
        {!permissionsLoading && filteredActions.length > 0 && (
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              Quick Actions
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {filteredActions.map((action, index) => (
                <Card key={index} className="p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className={`p-2 rounded-lg ${action.color}`}>
                      <action.icon className="h-5 w-5 text-white" />
                    </div>
                    <h3 className="font-medium text-gray-900">{action.title}</h3>
                  </div>
                  <p className="text-sm text-gray-600 mb-3">{action.description}</p>
                  <Link href={action.url}>
                    <Button size="sm" className="w-full">
                      Go to {action.title}
                    </Button>
                  </Link>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Analytics Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <TrendingUp className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Active Programs</p>
                <p className="text-2xl font-bold text-gray-900">
                  {loading ? "..." : stats.activePrograms}
                </p>
              </div>
            </div>
          </Card>
          
          <Card className="p-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <PieChart className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Ongoing Audits</p>
                <p className="text-2xl font-bold text-gray-900">
                  {loading ? "..." : stats.ongoingAudits}
                </p>
              </div>
            </div>
          </Card>
          
          <Card className="p-6">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-orange-100 rounded-lg">
                <FileText className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Pending Reviews</p>
                <p className="text-2xl font-bold text-gray-900">
                  {loading ? "..." : stats.pendingReviews}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
} 