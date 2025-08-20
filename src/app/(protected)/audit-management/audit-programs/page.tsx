"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  Plus, 
  Search, 
  Filter,
  Calendar,
  Users,
  FileText,
  TrendingUp,
  Eye,
  Edit,
  Send,
  Clock,
  CheckCircle,
  AlertCircle
} from "lucide-react";
import { toast } from "sonner";
import { permissionAwareAuditProgramService } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import { usePermissionAction } from "@/hooks/usePermissionAction";
import { usePermissionCheck } from "@/hooks/usePermissionCheck";
import Link from "next/link";

interface AuditProgram {
  id: string;
  title: string;
  objectives: string;
  status: 'DRAFT' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  updatedAt: string;
  createdBy?: {
    firstName: string;
    lastName: string;
    email: string;
  };
  audits?: Array<{
    id: string;
    auditNo: number;
    type: string;
    status: string;
  }>;
}

export default function AuditProgramsPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { hasPermission, getCachedPermission, isLoadingPermission } = usePermissionCheck();
  const [programs, setPrograms] = useState<AuditProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [stats, setStats] = useState({
    total: 0,
    draft: 0,
    underReview: 0,
    approved: 0,
    rejected: 0
  });
  
  // Permission states for conditional rendering
  const [canCreateProgram, setCanCreateProgram] = useState<boolean | null>(null);
  const [canUpdateProgram, setCanUpdateProgram] = useState<boolean | null>(null);

  useEffect(() => {
    fetchPrograms();
    fetchStats();
    checkPermissions();
  }, []);

  // Check permissions on mount
  const checkPermissions = async () => {
    try {
      const [createPermission, updatePermission] = await Promise.all([
        hasPermission('auditProgram:create'),
        hasPermission('auditProgram:update')
      ]);
      
      setCanCreateProgram(createPermission);
      setCanUpdateProgram(updatePermission);
    } catch (error) {
      console.error('Error checking permissions:', error);
      // Default to false on error
      setCanCreateProgram(false);
      setCanUpdateProgram(false);
    }
  };

  const fetchPrograms = async () => {
    try {
      setLoading(true);
      const response = await permissionAwareAuditProgramService.getAuditPrograms({
        includeAudits: true,
        includeCreator: true
      });
      setPrograms(response.data);
    } catch (error) {
      console.error('Error fetching audit programs:', error);
      toast.error('Failed to fetch audit programs');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      // For now, calculate stats from programs data
      // In a real implementation, you'd call a stats endpoint
      const response = await permissionAwareAuditProgramService.getAuditPrograms({
        includeAudits: true
      });
      
      const allPrograms = response.data;
      setStats({
        total: allPrograms.length,
        draft: allPrograms.filter((p: AuditProgram) => p.status === 'DRAFT').length,
        underReview: allPrograms.filter((p: AuditProgram) => p.status === 'UNDER_REVIEW').length,
        approved: allPrograms.filter((p: AuditProgram) => p.status === 'APPROVED').length,
        rejected: allPrograms.filter((p: AuditProgram) => p.status === 'REJECTED').length
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const filteredPrograms = programs.filter(program => {
    const matchesSearch = program.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         program.objectives.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || program.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    const variants = {
      DRAFT: { variant: "secondary" as const, icon: Clock, text: "Draft" },
      UNDER_REVIEW: { variant: "default" as const, icon: AlertCircle, text: "Under Review" },
      APPROVED: { variant: "default" as const, icon: CheckCircle, text: "Approved" },
      REJECTED: { variant: "destructive" as const, icon: AlertCircle, text: "Rejected" }
    };
    
    const config = variants[status as keyof typeof variants] || variants.DRAFT;
    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <config.icon className="h-3 w-3" />
        {config.text}
      </Badge>
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'text-gray-600';
      case 'UNDER_REVIEW': return 'text-blue-600';
      case 'APPROVED': return 'text-green-600';
      case 'REJECTED': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-24 bg-gray-200 rounded"></div>
              ))}
            </div>
            <div className="h-96 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Audit Programs
            </h1>
            <p className="text-gray-600">
              Manage and track all audit programs
            </p>
          </div>
          {canCreateProgram === null ? (
            // Loading state
            <Button disabled className="flex items-center gap-2">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Checking...
            </Button>
          ) : canCreateProgram ? (
            // Show button if user has permission
            <Link href="/audit-management/audit-programs/create">
              <Button className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Create Program
              </Button>
            </Link>
          ) : null}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <FileText className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Programs</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gray-100 rounded-lg">
                  <Clock className="h-5 w-5 text-gray-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Draft</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.draft}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Under Review</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.underReview}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Approved</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.approved}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-red-100 rounded-lg">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Rejected</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.rejected}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search programs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Status</option>
            <option value="DRAFT">Draft</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>

        {/* Programs Table */}
        <Card>
          <CardHeader>
            <CardTitle>Audit Programs</CardTitle>
            <CardDescription>
              {filteredPrograms.length} program{filteredPrograms.length !== 1 ? 's' : ''} found
            </CardDescription>
          </CardHeader>
          <CardContent>
            {filteredPrograms.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Program Title</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created By</TableHead>
                    <TableHead>Audits</TableHead>
                    <TableHead>Created Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
          {filteredPrograms.map((program) => (
                    <TableRow key={program.id} className="hover:bg-gray-50">
                      <TableCell>
                        <div>
                          <div className="font-medium text-gray-900">{program.title}</div>
                          <div className="text-sm text-gray-500 line-clamp-2 mt-1">
                            <div dangerouslySetInnerHTML={{ __html: program.objectives }} />
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                    {getStatusBadge(program.status)}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-900">
                          {program.createdBy ? `${program.createdBy.firstName} ${program.createdBy.lastName}` : 'Unknown'}
                        </div>
                        {program.createdBy && (
                          <div className="text-xs text-gray-500">{program.createdBy.email}</div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-900">{program.audits?.length || 0}</div>
                        <div className="text-xs text-gray-500">audit{program.audits?.length !== 1 ? 's' : ''}</div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-900">
                          {new Date(program.createdAt).toLocaleDateString()}
                        </div>
                        <div className="text-xs text-gray-500">
                          {new Date(program.createdAt).toLocaleTimeString()}
                  </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                    <Link href={`/audit-management/audit-programs/${program.id}`}>
                            <Button variant="outline" size="sm">
                              <Eye className="h-4 w-4 mr-1" />
                              View
                      </Button>
                    </Link>
                    {program.status === 'DRAFT' && canUpdateProgram && (
                      <Link href={`/audit-management/audit-programs/${program.id}/edit`}>
                              <Button variant="outline" size="sm">
                                <Edit className="h-4 w-4 mr-1" />
                                Edit
                        </Button>
                      </Link>
                    )}
                  </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No audit programs found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || statusFilter !== "all" 
                ? "Try adjusting your search or filter criteria."
                : "Get started by creating your first audit program."
              }
            </p>
            {!searchTerm && statusFilter === "all" && canCreateProgram && (
              <Link href="/audit-management/audit-programs/create">
                <Button className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Create First Program
                </Button>
              </Link>
            )}
          </div>
        )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 