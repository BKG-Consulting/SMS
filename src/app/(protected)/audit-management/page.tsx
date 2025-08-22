"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Search, 
  Filter,
  Calendar,
  Users, 
  FileText, 
  TrendingUp,
  Eye,
  ClipboardList,
  AlertCircle,
  CheckCircle,
  Clock,
  MapPin,
  Target,
  Plus,
  Settings,
  BarChart3,
  UserCheck,
  UserX
} from "lucide-react";
import { toast } from "sonner";
import { auditProgramService } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import { usePermissionCheck } from "@/hooks/usePermissionCheck";
import { usePermissionAction } from "@/hooks/usePermissionAction";
import Link from "next/link";

interface AuditProgram {
  id: string;
  title: string;
  status: 'DRAFT' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  audits: Array<{
    id: string;
    auditNo: number;
    type: string;
    status: 'DRAFT' | 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
    auditDateFrom: string | undefined;
    auditDateTo: string | undefined;
    teamMembers?: Array<{
      id: string;
      role: string;
      status: string;
      user: {
        id: string;
        firstName: string;
        lastName: string;
        email: string;
      };
    }>;
  }>;
}

interface AuditStats {
  totalAudits: number;
  openAudits: number;
  completedAudits: number;
  cancelledAudits: number;
  totalPrograms: number;
  approvedPrograms: number;
  pendingTeamResponses: number;
  activeTeamMembers: number;
}

export default function AuditManagementPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, accessToken } = useAuthStore();
  const { hasPermission } = usePermissionCheck();
  const { executeWithPermission } = usePermissionAction();
  
  // State
  const [auditPrograms, setAuditPrograms] = useState<AuditProgram[]>([]);
  const [stats, setStats] = useState<AuditStats>({
    totalAudits: 0,
    openAudits: 0,
    completedAudits: 0,
    cancelledAudits: 0,
    totalPrograms: 0,
    approvedPrograms: 0,
    pendingTeamResponses: 0,
    activeTeamMembers: 0
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [programFilter, setProgramFilter] = useState('all');

  // Permission states
  const [canViewAudits, setCanViewAudits] = useState<boolean | null>(null);
  const [canManageTeams, setCanManageTeams] = useState<boolean | null>(null);
  const [canManageFindings, setCanManageFindings] = useState<boolean | null>(null);
  const [canViewReports, setCanViewReports] = useState<boolean | null>(null);
  const [canManageChecklists, setCanManageChecklists] = useState<boolean | null>(null);

  useEffect(() => {
    if (accessToken) {
      checkPermissions();
      fetchAuditPrograms();
    }
  }, [accessToken]);

  useEffect(() => {
    if (accessToken && canViewAudits) {
      fetchStats();
    }
  }, [accessToken, canViewAudits]);

  const checkPermissions = async () => {
    try {
      const [viewAudits, manageTeams, manageFindings, viewReports, manageChecklists] = await Promise.all([
        hasPermission('audit:read'),
        hasPermission('audit:assign'),
        hasPermission('finding:read'),
        hasPermission('auditReport:read'),
        hasPermission('checklist:read')
      ]);
      
      setCanViewAudits(viewAudits);
      setCanManageTeams(manageTeams);
      setCanManageFindings(manageFindings);
      setCanViewReports(viewReports);
      setCanManageChecklists(manageChecklists);
    } catch (error) {
      console.error('Error checking permissions:', error);
      setCanViewAudits(false);
      setCanManageTeams(false);
      setCanManageFindings(false);
      setCanViewReports(false);
      setCanManageChecklists(false);
    }
  };

  const fetchAuditPrograms = async () => {
    if (!accessToken) return;
    
    try {
      setLoading(true);
      const response = await auditProgramService.getAuditPrograms({
        includeAudits: true,
        includeCreator: false
      });
      
      const transformedPrograms: AuditProgram[] = response.data.map(program => ({
        id: program.id,
        title: program.title,
        status: program.status,
        audits: program.audits?.map(audit => ({
          id: audit.id,
          auditNo: audit.auditNo,
          type: audit.type,
          status: audit.status,
          auditDateFrom: audit.auditDateFrom,
          auditDateTo: audit.auditDateTo,
          teamMembers: audit.teamMembers
        })) || []
      }));
      
      setAuditPrograms(transformedPrograms);
    } catch (error) {
      console.error('Failed to fetch audit programs:', error);
      toast.error('Failed to load audit programs');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    if (!accessToken) return;
    
    try {
      const response = await auditProgramService.getAuditProgramStats();
      
      // Calculate additional stats from programs data
      let totalAudits = 0;
      let openAudits = 0;
      let completedAudits = 0;
      let cancelledAudits = 0;
      let pendingTeamResponses = 0;
      let activeTeamMembers = 0;

      auditPrograms.forEach(program => {
        program.audits.forEach(audit => {
          totalAudits++;
          switch (audit.status) {
            case 'OPEN':
            case 'IN_PROGRESS':
              openAudits++;
              break;
            case 'COMPLETED':
              completedAudits++;
              break;
            case 'CANCELLED':
              cancelledAudits++;
              break;
          }

          // Count team members and pending responses
          if (audit.teamMembers) {
            audit.teamMembers.forEach(member => {
              if (member.status === 'PENDING') {
                pendingTeamResponses++;
              } else if (member.status === 'ACCEPTED') {
                activeTeamMembers++;
              }
            });
          }
        });
      });

      setStats({
        totalAudits,
        openAudits,
        completedAudits,
        cancelledAudits,
        totalPrograms: response.stats.total || 0,
        approvedPrograms: response.stats.approved || 0,
        pendingTeamResponses,
        activeTeamMembers
      });
    } catch (error) {
      console.error('Error fetching audit stats:', error);
    }
  };

  const handleViewAudit = (audit: AuditProgram['audits'][0] & { program: AuditProgram }, program: AuditProgram) => {
    router.push(`/audit-management/audits/${audit.id}`);
  };

  const handleManageTeam = async (audit: AuditProgram['audits'][0] & { program: AuditProgram }) => {
    await executeWithPermission(
      'audit:assign',
      async () => {
        router.push(`/audit-management/audits/${audit.id}/team`);
      },
      {
        permissionDeniedMessage: 'You don\'t have permission to manage audit teams.'
      }
    );
  };

  const handleManageChecklists = async (audit: AuditProgram['audits'][0] & { program: AuditProgram }) => {
    await executeWithPermission(
      'checklist:read',
      async () => {
        router.push(`/auditors/checklists?auditId=${audit.id}`);
      },
      {
        permissionDeniedMessage: 'You don\'t have permission to manage checklists.'
      }
    );
  };

  const handleManageFindings = async (audit: AuditProgram['audits'][0] & { program: AuditProgram }, program: AuditProgram) => {
    await executeWithPermission(
      'finding:read',
      async () => {
        router.push(`/audit-management/audits/findings?auditId=${audit.id}&programId=${program.id}`);
      },
      {
        permissionDeniedMessage: 'You don\'t have permission to manage findings.'
      }
    );
  };

  const handleViewReport = async (audit: AuditProgram['audits'][0] & { program: AuditProgram }) => {
    await executeWithPermission(
      'auditReport:read',
      async () => {
        router.push(`/audit-management/audits/${audit.id}/report`);
      },
      {
        permissionDeniedMessage: 'You don\'t have permission to view audit reports.'
      }
    );
  };

  // Get all audits from all programs
  const allAudits = auditPrograms.flatMap(program => 
    program.audits.map(audit => ({ ...audit, program }))
  );

  // Filter audits based on search and filters
  const filteredAudits = allAudits.filter(audit => {
    const matchesSearch = searchTerm === '' || 
      audit.auditNo.toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
      audit.program.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      audit.type.toLowerCase().replace(/_/g, ' ').includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || audit.status === statusFilter.toUpperCase();
    const matchesType = typeFilter === 'all' || audit.type === typeFilter.toUpperCase();
    const matchesProgram = programFilter === 'all' || audit.program.id === programFilter;
    
    return matchesSearch && matchesStatus && matchesType && matchesProgram;
  });

  const getStatusBadge = (status: string) => {
    const variants = {
      DRAFT: { variant: "secondary" as const, icon: Clock, text: "Draft", color: "bg-gray-100 text-gray-800" },
      OPEN: { variant: "default" as const, icon: Clock, text: "Open", color: "bg-yellow-100 text-yellow-800" },
      IN_PROGRESS: { variant: "default" as const, icon: Clock, text: "In Progress", color: "bg-blue-100 text-blue-800" },
      COMPLETED: { variant: "default" as const, icon: CheckCircle, text: "Completed", color: "bg-green-100 text-green-800" },
      CANCELLED: { variant: "destructive" as const, icon: AlertCircle, text: "Cancelled", color: "bg-red-100 text-red-800" }
    };
    
    const config = variants[status as keyof typeof variants] || variants.OPEN;
    return (
      <Badge className={config.color}>
        <config.icon className="h-3 w-3 mr-1" />
        {config.text}
      </Badge>
    );
  };

  const getTypeBadge = (type: string) => {
    const typeMap: { [key: string]: string } = {
      'FIRST_INTERNAL': 'First Internal',
      'FIRST_SURVEILLANCE': 'First Surveillance',
      'SECOND_INTERNAL': 'Second Internal',
      'SECOND_SURVEILLANCE': 'Second Surveillance',
      'THIRD_INTERNAL': 'Third Internal',
      'RECERTIFICATION': 'Recertification'
    };
    
    return (
      <Badge variant="outline" className="text-xs">
        {typeMap[type] || type.replace(/_/g, ' ')}
      </Badge>
    );
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Check if current user is team member for an audit
  const isTeamMemberForAudit = (audit: AuditProgram['audits'][0] & { program: AuditProgram }) => {
    if (!user?.id || !audit.teamMembers) return false;
    
    return audit.teamMembers.some((member: any) => {
      const userMatch = member.user?.id === user.id;
      const roleMatch = member.role === 'TEAM_LEADER' || member.role === 'TEAM_MEMBER';
      const statusMatch = member.status === 'ACCEPTED' || member.status === 'PENDING';
      
      return userMatch && roleMatch && statusMatch;
    });
  };

  // Show skeleton while checking permissions
  if (canViewAudits === null) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  // Show access denied if user doesn't have view permission
  if (!canViewAudits) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Access Denied</h3>
          <p className="text-gray-600">You don't have permission to view audits.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
        {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Audit Management</h1>
          <p className="text-gray-600">
            {programFilter !== 'all' 
              ? `Showing audits for ${auditPrograms.find(p => p.id === programFilter)?.title}`
              : 'Manage and track all audit activities'
            }
          </p>
          {programFilter !== 'all' && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setProgramFilter('all')}
              className="mt-2"
            >
              Clear Program Filter
            </Button>
          )}
        </div>
        <div className="flex items-center gap-3">
          <Button 
            variant="outline"
            onClick={() => router.push('/audit-management/audit-programs')}
          >
            <Settings className="h-4 w-4 mr-2" />
            Manage Programs
          </Button>
          <Button 
            onClick={() => router.push('/audit-management/audits/team-management')}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Users className="h-4 w-4 mr-2" />
            Team Management
          </Button>
                </div>
              </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FileText className="h-5 w-5 text-blue-600" />
              </div>
                <div>
                <p className="text-sm text-gray-600">Total Audits</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalAudits}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Clock className="h-5 w-5 text-yellow-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Open Audits</p>
                <p className="text-2xl font-bold text-gray-900">{stats.openAudits}</p>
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
                <p className="text-sm text-gray-600">Completed</p>
                <p className="text-2xl font-bold text-gray-900">{stats.completedAudits}</p>
              </div>
            </div>
          </CardContent>
          </Card>
          
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Users className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Active Team Members</p>
                <p className="text-2xl font-bold text-gray-900">{stats.activeTeamMembers}</p>
              </div>
            </div>
          </CardContent>
          </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search audits by number, program, or type..."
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
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
            
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Types</option>
              <option value="FIRST_INTERNAL">First Internal</option>
              <option value="FIRST_SURVEILLANCE">First Surveillance</option>
              <option value="SECOND_INTERNAL">Second Internal</option>
              <option value="SECOND_SURVEILLANCE">Second Surveillance</option>
              <option value="THIRD_INTERNAL">Third Internal</option>
              <option value="RECERTIFICATION">Recertification</option>
            </select>
            
            <select
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Programs</option>
              {auditPrograms.map(program => (
                <option key={program.id} value={program.id}>
                  {program.title}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Audits Table */}
      <Card>
        <CardHeader>
          <CardTitle>Audits</CardTitle>
          <CardDescription>
            {filteredAudits.length} audit{filteredAudits.length !== 1 ? 's' : ''} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16" />
              ))}
            </div>
          ) : filteredAudits.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Audit</TableHead>
                    <TableHead>Program</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Dates</TableHead>
                    <TableHead>Team</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAudits.map((audit) => (
                    <TableRow key={audit.id} className="hover:bg-gray-50">
                      <TableCell>
                        <div>
                          <div className="font-medium text-gray-900">
                            #{audit.auditNo}
                          </div>
                          <div className="text-sm text-gray-500">
                            {audit.program.title}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-900">
                          {audit.program.title}
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {audit.program.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {getTypeBadge(audit.type)}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(audit.status)}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-900">
                          {formatDate(audit.auditDateFrom || '')}
                        </div>
                        <div className="text-xs text-gray-500">
                          to {formatDate(audit.auditDateTo || '')}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-900">
                          {audit.teamMembers?.filter((m: any) => m.status === 'ACCEPTED').length || 0} members
                        </div>
                        {audit.teamMembers?.some((m: any) => m.status === 'PENDING') && (
                          <Badge variant="secondary" className="text-xs">
                            <UserCheck className="h-3 w-3 mr-1" />
                            Pending
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleViewAudit(audit, audit.program)}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
                          
                          {canManageTeams && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleManageTeam(audit)}
                            >
                              <Users className="h-4 w-4 mr-1" />
                              Team
                            </Button>
                          )}
                          
                          {canManageChecklists && isTeamMemberForAudit(audit) && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleManageChecklists(audit)}
                            >
                              <ClipboardList className="h-4 w-4 mr-1" />
                              Checklists
                            </Button>
                          )}
                          
                          {canManageFindings && isTeamMemberForAudit(audit) && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleManageFindings(audit, audit.program)}
                            >
                              <AlertCircle className="h-4 w-4 mr-1" />
                              Findings
                            </Button>
                          )}
                          
                          {canViewReports && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleViewReport(audit)}
                            >
                              <FileText className="h-4 w-4 mr-1" />
                              Report
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No audits found</h3>
              <p className="text-gray-600 mb-4">
                {searchTerm || statusFilter !== "all" || typeFilter !== "all" || programFilter !== "all"
                  ? "Try adjusting your search or filter criteria."
                  : "No audits have been created yet."
                }
              </p>
              {!searchTerm && statusFilter === "all" && typeFilter === "all" && programFilter === "all" && (
                <Button onClick={() => router.push('/audit-management/audit-programs')}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Audit Program
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
} 