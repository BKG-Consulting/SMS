"use client";

import { useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Eye, Edit, Trash2, Play, Pause, CheckCircle, XCircle } from "lucide-react";
import { auditProgramService, AuditProgram } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useAuditStore } from "@/store/auditStore";

interface UserRole {
  id: string;
  name: string;
}

export function AuditProgramTable() {
  const { user } = useAuthStore();
  const router = useRouter();
  const {
    programs: auditPrograms,
    setPrograms,
    addProgram,
    updateProgram,
    removeProgram,
    isLoading: loading,
    setIsLoading,
    error,
    setError
  } = useAuditStore();

  useEffect(() => {
    if (!auditPrograms || auditPrograms.length === 0) {
      fetchAuditPrograms();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchAuditPrograms = async () => {
    try {
      setIsLoading(true);
      const response = await auditProgramService.getAuditPrograms({
        includeAudits: true,
        includeCreator: true
      });
      setPrograms(response.auditPrograms);
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to fetch audit programs");
      console.error("Error fetching audit programs:", err);
      toast.error("Failed to load audit programs");
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      DRAFT: { variant: "secondary" as const, label: "Draft", color: "bg-gray-100 text-gray-800" },
      UNDER_REVIEW: { variant: "outline" as const, label: "Under Review", color: "bg-yellow-100 text-yellow-800" },
      APPROVED: { variant: "default" as const, label: "Approved", color: "bg-green-100 text-green-800" },
      REJECTED: { variant: "destructive" as const, label: "Rejected", color: "bg-red-100 text-red-800" }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.DRAFT;
    return <Badge variant={config.variant} className={config.color}>{config.label}</Badge>;
  };

  const handleView = (program: AuditProgram) => {
    router.push(`/audits/${program.id}`);
  };

  const handleEdit = (program: AuditProgram) => {
    if (program.status !== 'DRAFT') {
      toast.error("Only draft programs can be edited");
      return;
    }
    router.push(`/audits/${program.id}/edit`);
  };

  const handleDelete = async (program: AuditProgram) => {
    if (program.status !== 'DRAFT') {
      toast.error("Only draft programs can be deleted");
      return;
    }
    if (confirm(`Are you sure you want to delete "${program.title}"?`)) {
      try {
        // TODO: Implement delete API call
        // await auditProgramService.deleteAuditProgram(program.id);
        removeProgram(program.id);
        toast.success("Audit program deleted successfully");
      } catch (error: any) {
        toast.error(error.response?.data?.message || "Failed to delete audit program");
      }
    }
  };

  const handleCommit = async (program: AuditProgram) => {
    if (program.status !== 'DRAFT') {
      toast.error("Only draft programs can be committed");
      return;
    }
    try {
      await auditProgramService.commitAuditProgram(program.id);
      toast.success("Audit program committed for approval");
      updateProgram({ ...program, status: 'UNDER_REVIEW' });
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to commit audit program");
    }
  };

  const handleApprove = async (program: AuditProgram) => {
    if (program.status !== 'UNDER_REVIEW') {
      toast.error("Only programs under review can be approved");
      return;
    }
    const approvalComment = prompt("Please provide an approval comment (optional):");
    try {
      await auditProgramService.approveAuditProgram(program.id, approvalComment || undefined);
      toast.success("Audit program approved successfully");
      updateProgram({ ...program, status: 'APPROVED' });
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to approve audit program");
    }
  };

  const handleReject = async (program: AuditProgram) => {
    if (program.status !== 'UNDER_REVIEW') {
      toast.error("Only programs under review can be rejected");
      return;
    }
    const rejectionComment = prompt("Please provide a rejection reason:");
    if (!rejectionComment) {
      toast.error("Rejection reason is required");
      return;
    }
    try {
      await auditProgramService.rejectAuditProgram(program.id, rejectionComment);
      toast.success("Audit program rejected");
      updateProgram({ ...program, status: 'REJECTED' });
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to reject audit program");
    }
  };

  const canEdit = (program: AuditProgram) => {
    return program.status === 'DRAFT' && user?.roles?.some((role: UserRole) => role.name === 'MR');
  };

  const canCommit = (program: AuditProgram) => {
    return program.status === 'DRAFT' && user?.roles?.some((role: UserRole) => role.name === 'MR');
  };

  const canApprove = (program: AuditProgram) => {
    return program.status === 'UNDER_REVIEW' && user?.roles?.some((role: UserRole) => role.name === 'PRINCIPAL');
  };

  const canReject = (program: AuditProgram) => {
    return program.status === 'UNDER_REVIEW' && user?.roles?.some((role: UserRole) => role.name === 'PRINCIPAL');
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Audit Programs</CardTitle>
          <CardDescription>Loading audit programs...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-200 rounded"></div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Audit Programs</CardTitle>
          <CardDescription>Error loading audit programs</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-red-600 mb-4">{error}</div>
          <Button onClick={fetchAuditPrograms}>
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Audit Programs</CardTitle>
        <CardDescription>
          Manage your audit programs and schedules
        </CardDescription>
      </CardHeader>
      <CardContent>
        {auditPrograms.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-500 mb-4">No audit programs found</p>
            <Button onClick={() => router.push('/audits')}>
              Create New Audit Program
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created By</TableHead>
                <TableHead>Created Date</TableHead>
                <TableHead>Audits</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {auditPrograms.map((program) => (
                <TableRow key={program.id}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{program.title}</div>
                      <div className="text-sm text-gray-500 truncate max-w-xs">
                        {program.objectives}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>{getStatusBadge(program.status)}</TableCell>
                  <TableCell>
                    <div className="text-sm">
                      <div>{program.createdBy?.firstName} {program.createdBy?.lastName}</div>
                      <div className="text-gray-500">{program.createdBy?.email}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {new Date(program.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {program.audits?.length || 0} audit{(program.audits?.length || 0) !== 1 ? 's' : ''}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleView(program)}>
                          <Eye className="mr-2 h-4 w-4" />
                          View Details
                        </DropdownMenuItem>
                        
                        {canEdit(program) && (
                          <DropdownMenuItem onClick={() => handleEdit(program)}>
                            <Edit className="mr-2 h-4 w-4" />
                            Edit Program
                          </DropdownMenuItem>
                        )}
                        
                        {canCommit(program) && (
                          <DropdownMenuItem onClick={() => handleCommit(program)}>
                            <CheckCircle className="mr-2 h-4 w-4" />
                            Commit for Approval
                          </DropdownMenuItem>
                        )}
                        
                        {canApprove(program) && (
                          <DropdownMenuItem onClick={() => handleApprove(program)}>
                            <CheckCircle className="mr-2 h-4 w-4" />
                            Approve
                          </DropdownMenuItem>
                        )}
                        
                        {canReject(program) && (
                          <DropdownMenuItem onClick={() => handleReject(program)}>
                            <XCircle className="mr-2 h-4 w-4" />
                            Reject
                          </DropdownMenuItem>
                        )}
                        
                        {canEdit(program) && (
                          <DropdownMenuItem onClick={() => handleDelete(program)} className="text-red-600">
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
} 