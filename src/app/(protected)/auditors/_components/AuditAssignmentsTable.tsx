"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Target, Filter, Eye, Calendar, ClipboardList } from "lucide-react";
import QuickScheduleMeeting from "./QuickScheduleMeeting";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { useAuditStore } from "@/store/auditStore";
import type { BackendAudit, BackendAuditTeamMember } from "@/types/audit";
import type { Audit } from "@/store/auditStore";

interface AuditAssignment {
  id: string;
  auditNo: string;
  type: string;
  programTitle: string;
  status: string;
  role: 'TEAM_LEADER' | 'TEAM_MEMBER';
  startDate: string;
  endDate: string;
  progress: number;
  auditId: string;
  programId: string;
  programStatus: string;
  tenantId: string;
  scope?: string[];
  teamMembers?: Array<{
    id: string;
    userId: string;
    role: string;
    appointedAt?: string;
    status?: string;
    responseAt?: string;
    declineReason?: string;
    user: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  }>;
}

interface AuditAssignmentsTableProps {
  assignments: AuditAssignment[];
  onViewAudit: (auditId: string) => void;
}

export default function AuditAssignmentsTable({
  assignments,
  onViewAudit
}: AuditAssignmentsTableProps) {
  const { accessToken } = useAuthStore();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState<"all" | "TEAM_LEADER" | "TEAM_MEMBER">("all");
  const router = useRouter();
  const { setAudit } = useAuditStore();

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return 'bg-green-100 text-green-800';
      case 'UNDER_REVIEW':
        return 'bg-yellow-100 text-yellow-800';
      case 'DRAFT':
        return 'bg-gray-100 text-gray-800';
      case 'REJECTED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredAssignments = assignments.filter(assignment => {
    const auditNo = String(assignment.auditNo || '');
    const programTitle = String(assignment.programTitle || '');
    const type = String(assignment.type || '');
    
    const matchesSearch = auditNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         programTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         type.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesRole = filterRole === "all" || assignment.role === filterRole;
    
    return matchesSearch && matchesRole;
  });

  const handleMeetingCreated = () => {
    // Refresh the assignments or show success message
    // This could trigger a refetch of the dashboard data
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Target className="h-5 w-5" />
          My Audit Assignments
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Search and Filter */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1">
            <Input
              placeholder="Search by audit number, program, or type..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value as any)}
              className="px-3 py-2 border border-gray-300 rounded-md text-sm"
            >
              <option value="all">All Roles</option>
              <option value="TEAM_LEADER">Team Leaders</option>
              <option value="TEAM_MEMBER">Team Members</option>
            </select>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Audit No</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Program</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Progress</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAssignments.map((assignment) => (
              <TableRow key={assignment.id}>
                <TableCell className="font-medium">{String(assignment.auditNo || '')}</TableCell>
                <TableCell>{String(assignment.type || '').replace(/_/g, ' ')}</TableCell>
                <TableCell>{String(assignment.programTitle || '')}</TableCell>
                <TableCell>
                  <Badge variant={assignment.role === 'TEAM_LEADER' ? 'default' : 'secondary'}>
                    {assignment.role.replace(/_/g, ' ')}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Badge className={getStatusColor(assignment.status)}>
                    {assignment.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <Progress value={assignment.progress} className="w-20" />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => onViewAudit(assignment.id)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setAudit({
                          id: assignment.auditId,
                          auditNo: Number(assignment.auditNo),
                          tenantId: assignment.tenantId || '',
                          type: assignment.type,
                          objectives: [],
                          scope: assignment.scope || [],
                          criteria: [],
                          methods: [],
                          status: assignment.status || '',
                          auditProgramId: assignment.programId,
                          teamMembers: assignment.teamMembers || [],
                          auditProgram: {
                            id: assignment.programId,
                            title: assignment.programTitle,
                            status: assignment.programStatus,
                          },
                        });
                        router.push(`/auditors/checklists?auditId=${assignment.auditId}`);
                      }}
                      title="Manage Checklist"
                    >
                      <ClipboardList className="h-4 w-4" />
                    </Button>
                    {/* New Findings action */}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setAudit({
                          id: assignment.auditId,
                          auditNo: Number(assignment.auditNo),
                          tenantId: assignment.tenantId || '',
                          type: assignment.type,
                          objectives: [],
                          scope: assignment.scope || [],
                          criteria: [],
                          methods: [],
                          status: assignment.status || '',
                          auditProgramId: assignment.programId,
                          teamMembers: assignment.teamMembers || [],
                          auditProgram: {
                            id: assignment.programId,
                            title: assignment.programTitle,
                            status: assignment.programStatus,
                          },
                        });
                        router.push(`/auditors/findings?auditId=${assignment.auditId}`);
                      }}
                      title="Manage Findings"
                    >
                      <span className="inline-block w-4 h-4 mr-1 align-middle">🔍</span>
                      Findings
                    </Button>
                    {/* Quick Schedule Meeting for Team Leaders */}
                    {assignment.role === 'TEAM_LEADER' && accessToken && (
                      <QuickScheduleMeeting
                        auditAssignment={assignment}
                        accessToken={accessToken}
                        onMeetingCreated={handleMeetingCreated}
                      />
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        
        {filteredAssignments.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No audit assignments found</p>
            <p className="text-sm">
              {searchTerm || filterRole !== "all" 
                ? "Try adjusting your search or filter criteria"
                : "You don't have any audit assignments yet"
              }
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
