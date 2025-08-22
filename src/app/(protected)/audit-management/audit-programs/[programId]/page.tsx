'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { permissionAwareAuditProgramService } from '@/api/auditProgramService';
import { usePermissionAction } from '@/hooks/usePermissionAction';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ThumbsUp, Eye, Plus, ArrowLeft, CheckCircle, Calendar, Users, Target, Settings } from 'lucide-react';
import { toast } from 'sonner';
import { ApprovalModal } from '@/components/ui/ApprovalModal';
import { Audit, AuditProgram } from '@/types/audit';

export default function AuditProgramDetails() {
  const { programId } = useParams();
  const router = useRouter();
  const { user, accessToken } = useAuthStore();
  const [program, setProgram] = useState<AuditProgram | null>(null);
  const [loading, setLoading] = useState(true);
  const [committing, setCommitting] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);

  const { executeWithPermission } = usePermissionAction();

  useEffect(() => {
    if (programId && accessToken) {
      fetchProgramDetails();
    }
  }, [programId, accessToken]);

  const fetchProgramDetails = async () => {
    try {
      setLoading(true);
      const response = await permissionAwareAuditProgramService.getAuditProgramById(programId as string);
      setProgram(response.auditProgram || response);
    } catch (error) {
      console.error('Error fetching program details:', error);
      toast.error('Failed to fetch program details');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveProgram = async (approvalComment: string) => {
    try {
      await permissionAwareAuditProgramService.approveAuditProgram(programId as string, approvalComment);
      toast.success('Audit program approved successfully');
      fetchProgramDetails();
      setShowApprovalModal(false);
    } catch (error) {
      console.error('Error approving program:', error);
      toast.error('Failed to approve program');
    }
  };

  const handleRejectProgram = async (rejectionComment: string) => {
    try {
      await permissionAwareAuditProgramService.rejectAuditProgram(programId as string, rejectionComment);
      toast.success('Audit program rejected');
      fetchProgramDetails();
      setShowApprovalModal(false);
    } catch (error) {
      console.error('Error rejecting program:', error);
      toast.error('Failed to reject program');
    }
  };

  const handleCommitProgram = async () => {
    await executeWithPermission(
      'auditProgram:submit',
      async () => {
        setCommitting(true);
        await permissionAwareAuditProgramService.commitAuditProgram(programId as string);
        toast.success('Audit program submitted for approval');
        fetchProgramDetails();
      },
      {
        permissionDeniedMessage: 'You don\'t have permission to submit audit programs for approval.'
      }
    ).finally(() => {
      setCommitting(false);
    });
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Not set';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return 'Invalid date';
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      return 'Error';
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      DRAFT: { variant: "secondary" as const, label: 'Draft' },
      UNDER_REVIEW: { variant: "default" as const, label: 'Under Review' },
      APPROVED: { variant: "default" as const, label: 'Approved' },
      REJECTED: { variant: "destructive" as const, label: 'Rejected' }
    };
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.DRAFT;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!program) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Program Not Found</h2>
          <p className="text-gray-600 mb-4">The audit program you're looking for doesn't exist.</p>
          <Button onClick={() => router.push('/audit-management/audit-programs')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Programs
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
          {/* Header */}
      <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
            onClick={() => router.push('/audit-management/audit-programs')}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
            Back to Programs
          </Button>
            <div>
          <h1 className="text-3xl font-bold text-gray-900">{program.title}</h1>
          <div className="flex items-center gap-4 mt-2">
            {getStatusBadge(program.status)}
            <span className="text-gray-600">
              Created on {formatDate(program.createdAt)}
            </span>
              </div>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          {/* Manage Audits Button - Always render, check permission on click */}
          <Button 
            variant="outline"
            onClick={async () => {
              await executeWithPermission(
                'auditProgram:create',
                async () => router.push('/audit-management/audits/team-management'),
                {
                  permissionDeniedMessage: 'You don\'t have permission to manage audits.'
                }
              );
            }}
            className="flex items-center gap-2"
          >
            <Settings className="h-4 w-4" />
            Manage Audits
          </Button>
          
          {/* Approval Button - Always render, check permission on click */}
          {program.status === 'UNDER_REVIEW' && (
            <Button 
              onClick={async () => {
                await executeWithPermission(
                  'auditProgram:approve',
                  async () => setShowApprovalModal(true),
                  {
                    permissionDeniedMessage: 'You don\'t have permission to approve audit programs.'
                  }
                );
              }}
              className="flex items-center gap-2"
            >
              <ThumbsUp className="h-4 w-4" />
              Review & Approve
            </Button>
          )}
        </div>
      </div>

      {/* Program Overview */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Program Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="prose max-w-none">
            <div 
              className="rich-text-content"
              dangerouslySetInnerHTML={{ __html: program.objectives }}
            />
          </div>

          {program.approvedBy && (
            <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2 text-green-800">
                <CheckCircle className="h-4 w-4" />
                <span className="font-medium">
                  Approved by {typeof program.approvedBy === 'string' 
                    ? program.approvedBy 
                    : `${program.approvedBy.firstName} ${program.approvedBy.lastName}`
                  }
                </span>
              </div>
              {program.approvalComment && (
                <p className="text-green-700 text-sm mt-1">{program.approvalComment}</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Audits Table */}
      <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Audits
              </CardTitle>
                  <CardDescription>
                  {program.audits?.length || 0} audits in this program
                  </CardDescription>
                </div>
            
            <div className="flex items-center gap-2">
                {/* Add Audit Button - Always render, check permission on click */}
                {program.status === 'DRAFT' && (
                <Button onClick={async () => {
                  await executeWithPermission(
                    'audit:create',
                    async () => router.push(`/audit-management/audit-programs/${programId}/add-audit`),
                    {
                      permissionDeniedMessage: 'You don\'t have permission to create audits.'
                    }
                  );
                }}>
                  <Plus className="h-4 w-4 mr-2" />
                Add Audit
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {program.audits && program.audits.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Audit #</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Audit Period</TableHead>
                    <TableHead>Team Appointment</TableHead>
                    <TableHead>Follow-up Period</TableHead>
                    <TableHead>Management Review</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {program.audits.map((audit) => (
                    <TableRow key={audit.id} className="hover:bg-gray-50">
                      <TableCell>
                        <div className="font-medium text-gray-900">{audit.auditNo}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{audit.type}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-900">
                          {formatDate(audit.auditDateFrom || '')} - {formatDate(audit.auditDateTo || '')}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-900">
                          <div>Leader: {formatDate(audit.teamLeaderAppointmentDate || '')}</div>
                          <div>Member: {formatDate(audit.teamMemberAppointmentDate || '')}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-900">
                          {audit.followUpDateFrom ? (
                            `${formatDate(audit.followUpDateFrom)} - ${formatDate(audit.followUpDateTo || '')}`
                          ) : (
                            'Not set'
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-900">
                          {audit.managementReviewDateFrom ? (
                            `${formatDate(audit.managementReviewDateFrom)} - ${formatDate(audit.managementReviewDateTo || '')}`
                          ) : (
                            'Not set'
                          )}
                      </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => router.push(`/audit-management/audits/${audit.id}`)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          View
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
          ) : (
            <div className="text-center py-8">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Audits Yet</h3>
              <p className="text-gray-600 mb-4">
                This program doesn't have any audits yet.
              </p>
                {/* Add First Audit Button - Always render, check permission on click */}
                {program.status === 'DRAFT' && (
                <Button onClick={async () => {
                  await executeWithPermission(
                    'audit:create',
                    async () => router.push(`/audit-management/audit-programs/${programId}/add-audit`),
                    {
                      permissionDeniedMessage: 'You don\'t have permission to create audits.'
                    }
                  );
                }}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Audit
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Program Actions - Always render, check permissions on click */}
        {program.status === 'DRAFT' && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Actions</CardTitle>
            <CardDescription>
                Submit this program for approval when ready
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <Button 
                onClick={handleCommitProgram}
                disabled={!program.audits || program.audits.length === 0 || committing}
                  className="flex items-center gap-2"
              >
                {committing ? (
                  <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Submitting...
                  </>
                ) : (
                  <>
                      <CheckCircle className="h-4 w-4" />
                    Submit for Approval
                  </>
                )}
              </Button>
                <Button 
                  variant="outline" 
                  onClick={async () => {
                    await executeWithPermission(
                      'audit:create',
                      async () => router.push(`/audit-management/audit-programs/${programId}/add-audit`),
                      {
                        permissionDeniedMessage: 'You don\'t have permission to create audits.'
                      }
                    );
                  }}
                >
                <Plus className="h-4 w-4 mr-2" />
                Add Another Audit
              </Button>
        </div>
            {(!program.audits || program.audits.length === 0) && (
              <p className="text-sm text-gray-600 mt-2">
                You need to add at least one audit before submitting for approval.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Approval Modal */}
      <ApprovalModal
        isOpen={showApprovalModal}
        onClose={() => setShowApprovalModal(false)}
        onApprove={handleApproveProgram}
        onReject={handleRejectProgram}
        programTitle={program?.title || 'Audit Program'}
      />
      </div>
      </div>
  );
} 