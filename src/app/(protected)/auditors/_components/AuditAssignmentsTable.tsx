"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Eye, Target, ClipboardList, Calendar } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuditStore } from "@/store/auditStore";
import QuickScheduleMeeting from "./QuickScheduleMeeting";
import { safeConvertTeamMembers } from "@/utils/typeGuards";
import type { Audit } from '@/types/audit';
import { auditAssignmentToAudit, AuditAssignment } from './utils/dataTransformers';

interface AuditAssignmentsTableProps {
  assignments: AuditAssignment[];
  onViewAudit: (auditId: string) => void;
  accessToken?: string;
}

export default function AuditAssignmentsTable({
  assignments,
  onViewAudit,
  accessToken
}: AuditAssignmentsTableProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState<"all" | "TEAM_LEADER" | "TEAM_MEMBER">("all");
  const router = useRouter();
  const { setCurrentAudit } = useAuditStore();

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
                        setCurrentAudit(auditAssignmentToAudit(assignment));
                        router.push(`/auditors/checklists?auditId=${assignment.auditId}`);
                      }}
                      title="Manage Checklist"
                    >
                      <ClipboardList className="h-4 w-4" />
                    </Button>
                    {/* Planning Meeting for Team Leaders */}
                    {assignment.role === 'TEAM_LEADER' && (
                      <>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => router.push(`/audits/${assignment.programId}/${assignment.auditId}/planning-meeting`)}
                          title="Planning Meeting"
                        >
                          <Calendar className="h-4 w-4" />
                        </Button>
                        {/* Audit Plan Action for Team Leaders */}
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => router.push(`/audits/${assignment.programId}/${assignment.auditId}/create-plan`)}
                          title="Audit Plan"
                          className="bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          <ClipboardList className="h-4 w-4" />
                        </Button>
                      </>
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
