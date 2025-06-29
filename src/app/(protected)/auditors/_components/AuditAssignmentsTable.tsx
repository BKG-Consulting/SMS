"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Target, Filter, Eye } from "lucide-react";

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
}

interface AuditAssignmentsTableProps {
  assignments: AuditAssignment[];
  onViewAudit: (auditId: string) => void;
}

export default function AuditAssignmentsTable({
  assignments,
  onViewAudit
}: AuditAssignmentsTableProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'OPEN': return 'bg-blue-100 text-blue-800';
      case 'IN_PROGRESS': return 'bg-yellow-100 text-yellow-800';
      case 'COMPLETED': return 'bg-green-100 text-green-800';
      case 'CANCELLED': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            My Audit Assignments
          </span>
          <div className="flex gap-2">
            <Input placeholder="Search audits..." className="w-64" />
            <Button variant="outline" size="sm">
              <Filter className="h-4 w-4" />
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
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
            {assignments.map((assignment) => (
              <TableRow key={assignment.id}>
                <TableCell className="font-medium">{assignment.auditNo}</TableCell>
                <TableCell>{assignment.type.replace(/_/g, ' ')}</TableCell>
                <TableCell>{assignment.programTitle}</TableCell>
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
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => onViewAudit(assignment.id)}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
