"use client";

import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
// DataTable component removed - using simple table instead
import { 
  Calendar, 
  Search, 
  Filter, 
  Plus, 
  Eye,
  Users,
  Clock,
  FileText,
  TrendingUp,
  AlertTriangle,
  CheckCircle
} from "lucide-react";
import { toast } from "sonner";
import PlanningMeetingQuickAction from "@/components/audit/PlanningMeetingQuickAction";

interface Audit {
  id: string;
  auditNo: string;
  title: string;
  type: string;
  status: string;
  programId: string;
  programTitle: string;
  assignedDate: string;
  targetDate: string;
  teamMembers: Array<{
    user: { id: string; firstName: string; lastName: string; email: string };
    role: string;
  }>;
  existingMeeting?: {
    id: string;
    status: string;
    scheduledAt: string;
    attendees: number;
    agendaItems: number;
  } | null;
}

interface AuditsTableWithMeetingActionsProps {
  audits: Audit[];
  currentUserId: string;
  currentUserRole?: string;
  onAuditSelect?: (audit: Audit) => void;
  onMeetingAction?: (auditId: string, action: string) => void;
  onRefresh?: () => void;
}

export default function AuditsTableWithMeetingActions({
  audits,
  currentUserId,
  currentUserRole,
  onAuditSelect,
  onMeetingAction,
  onRefresh
}: AuditsTableWithMeetingActionsProps) {
  const [filteredAudits, setFilteredAudits] = useState<Audit[]>(audits);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');

  // Update filtered audits when props change
  useEffect(() => {
    setFilteredAudits(audits);
  }, [audits]);

  // Apply filters
  useEffect(() => {
    let filtered = audits;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(audit =>
        audit.auditNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        audit.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        audit.programTitle.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter(audit => audit.status === statusFilter);
    }

    // Role filter - show only audits where user has specific role
    if (roleFilter !== 'all') {
      filtered = filtered.filter(audit =>
        audit.teamMembers.some(member =>
          member.user.id === currentUserId && member.role === roleFilter
        )
      );
    }

    setFilteredAudits(filtered);
  }, [audits, searchTerm, statusFilter, roleFilter, currentUserId]);

  const getUserRoleForAudit = (audit: Audit) => {
    const teamMember = audit.teamMembers.find(member => member.user.id === currentUserId);
    return teamMember?.role || 'NONE';
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { variant: any; icon: any; label: string }> = {
      'PLANNING': { variant: 'outline', icon: Calendar, label: 'Planning' },
      'IN_PROGRESS': { variant: 'default', icon: TrendingUp, label: 'In Progress' },
      'UNDER_REVIEW': { variant: 'secondary', icon: Eye, label: 'Under Review' },
      'COMPLETED': { variant: 'outline', icon: CheckCircle, label: 'Completed' },
      'ON_HOLD': { variant: 'destructive', icon: AlertTriangle, label: 'On Hold' }
    };

    const config = statusConfig[status] || statusConfig['PLANNING'];
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const getMeetingStatusSummary = () => {
    const totalAudits = filteredAudits.filter(audit => getUserRoleForAudit(audit) === 'TEAM_LEADER').length;
    const withMeetings = filteredAudits.filter(audit => 
      getUserRoleForAudit(audit) === 'TEAM_LEADER' && audit.existingMeeting
    ).length;
    const activeMeetings = filteredAudits.filter(audit => 
      getUserRoleForAudit(audit) === 'TEAM_LEADER' && 
      audit.existingMeeting?.status === 'ACTIVE'
    ).length;

    return { totalAudits, withMeetings, activeMeetings };
  };

  const handleMeetingCreated = () => {
    toast.success('Meeting created successfully!');
    if (onRefresh) onRefresh();
  };

  const handleMeetingUpdated = () => {
    if (onRefresh) onRefresh();
  };

  const summary = getMeetingStatusSummary();

  const columns = [
    {
      key: 'auditNo',
      label: 'Audit #',
      render: (audit: Audit) => (
        <div className="font-medium">{audit.auditNo}</div>
      ),
    },
    {
      key: 'title',
      label: 'Audit Title',
      render: (audit: Audit) => (
        <div className="max-w-[200px]">
          <p className="font-medium truncate">{audit.title}</p>
          <p className="text-sm text-gray-600 truncate">{audit.programTitle}</p>
        </div>
      ),
    },
    {
      key: 'type',
      label: 'Type',
      render: (audit: Audit) => (
        <Badge variant="outline">{audit.type}</Badge>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (audit: Audit) => getStatusBadge(audit.status),
    },
    {
      key: 'userRole',
      label: 'Your Role',
      render: (audit: Audit) => {
        const role = getUserRoleForAudit(audit);
        return role !== 'NONE' ? (
          <Badge variant={role === 'TEAM_LEADER' ? 'default' : 'secondary'}>
            {role.replace('_', ' ')}
          </Badge>
        ) : (
          <span className="text-gray-400">-</span>
        );
      },
    },
    {
      key: 'teamMembers',
      label: 'Team',
      render: (audit: Audit) => (
        <div className="flex items-center gap-1 text-sm">
          <Users className="h-4 w-4 text-gray-500" />
          <span>{audit.teamMembers.length}</span>
        </div>
      ),
    },
    {
      key: 'targetDate',
      label: 'Target Date',
      render: (audit: Audit) => (
        <div className="text-sm">
          {new Date(audit.targetDate).toLocaleDateString()}
        </div>
      ),
    },
    {
      key: 'meetingAction',
      label: 'Planning Meeting',
      render: (audit: Audit) => {
        const userRole = getUserRoleForAudit(audit);

        // Only show meeting actions for team leaders or if meeting exists
        if (userRole !== 'TEAM_LEADER' && !audit.existingMeeting) {
          return <span className="text-gray-400 text-sm">-</span>;
        }

        return (
          <PlanningMeetingQuickAction
            auditId={audit.id}
            programId={audit.programId}
            auditNo={audit.auditNo}
            auditTitle={audit.title}
            teamMembers={audit.teamMembers}
            existingMeeting={audit.existingMeeting}
            onMeetingCreated={handleMeetingCreated}
            onMeetingUpdated={handleMeetingUpdated}
          />
        );
      },
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (audit: Audit) => (
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onAuditSelect?.(audit)}
            className="flex items-center gap-1"
          >
            <Eye className="h-4 w-4" />
            View
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header with Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Your Audits</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{filteredAudits.length}</div>
            <p className="text-xs text-gray-600">Total assigned audits</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Team Leader Role</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{summary.totalAudits}</div>
            <p className="text-xs text-gray-600">Audits you lead</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Planning Meetings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{summary.withMeetings}</div>
            <p className="text-xs text-gray-600">Meetings scheduled</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Active Meetings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{summary.activeMeetings}</div>
            <p className="text-xs text-gray-600">Currently running</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Audits & Planning Meetings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search audits..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm bg-white"
              >
                <option value="all">All Statuses</option>
                <option value="PLANNING">Planning</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="COMPLETED">Completed</option>
                <option value="ON_HOLD">On Hold</option>
              </select>

              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm bg-white"
              >
                <option value="all">All Roles</option>
                <option value="TEAM_LEADER">Team Leader</option>
                <option value="TEAM_MEMBER">Team Member</option>
              </select>

              {onRefresh && (
                <Button
                  variant="outline"
                  onClick={onRefresh}
                  className="flex items-center gap-2"
                >
                  <TrendingUp className="h-4 w-4" />
                  Refresh
                </Button>
              )}
            </div>
          </div>

          {/* Data Table */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-gray-200">
              <thead>
                <tr className="bg-gray-50">
                  {columns.map((column) => (
                    <th key={column.key} className="border border-gray-200 px-4 py-2 text-left text-sm font-medium text-gray-700">
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredAudits.map((audit) => (
                  <tr key={audit.id} className="hover:bg-gray-50">
                    {columns.map((column) => (
                      <td key={column.key} className="border border-gray-200 px-4 py-2">
                        {column.render(audit)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredAudits.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>No audits found matching your criteria</p>
              <p className="text-sm">Try adjusting your search or filter settings</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions for Team Leaders */}
      {summary.totalAudits > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 border rounded-lg">
                <h4 className="font-medium mb-2">Schedule Meetings</h4>
                <p className="text-sm text-gray-600 mb-3">
                  Create planning meetings for your {summary.totalAudits - summary.withMeetings} audits without meetings
                </p>
                <Button size="sm" className="w-full">
                  Bulk Schedule
                </Button>
              </div>

              <div className="p-4 border rounded-lg">
                <h4 className="font-medium mb-2">Meeting Templates</h4>
                <p className="text-sm text-gray-600 mb-3">
                  Use pre-defined templates for different audit types
                </p>
                <Button size="sm" variant="outline" className="w-full">
                  Manage Templates
                </Button>
              </div>

              <div className="p-4 border rounded-lg">
                <h4 className="font-medium mb-2">Meeting Reports</h4>
                <p className="text-sm text-gray-600 mb-3">
                  View analytics and reports for your planning meetings
                </p>
                <Button size="sm" variant="outline" className="w-full">
                  View Reports
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
