'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { auditProgramService } from '@/api/auditProgramService';
import { usePermissions } from '@/context/permission-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ThumbsUp, ThumbsDown, Eye, Plus, ArrowLeft, CheckCircle, XCircle, Calendar, Users, Target } from 'lucide-react';
import { toast } from 'sonner';
import { ApprovalModal } from '@/components/ui/ApprovalModal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Audit, AuditProgram } from '@/types/audit';

export default function AuditProgramDetails() {
  const { programId } = useParams();
  const router = useRouter();
  const { user, accessToken } = useAuthStore();
  const [program, setProgram] = useState<AuditProgram | null>(null);
  const [loading, setLoading] = useState(true);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [selectedAudit, setSelectedAudit] = useState<Audit | null>(null);
  const [showAuditDetails, setShowAuditDetails] = useState(false);

  const { hasPermission } = usePermissions();
  const canCreateAudits = hasPermission('audit:create');
  const canApprovePrograms = hasPermission('auditProgram:approve');
  const canUpdatePrograms = hasPermission('auditProgram:update');
  const canManageTeams = hasPermission('audit:assign');

  useEffect(() => {
    if (programId && accessToken) {
      fetchProgramDetails();
    }
  }, [programId, accessToken]);

  const fetchProgramDetails = async () => {
    try {
      setLoading(true);
      const response = await auditProgramService.getAuditProgramById(programId as string);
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
      await auditProgramService.approveAuditProgram(programId as string, approvalComment);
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
      await auditProgramService.rejectAuditProgram(programId as string, rejectionComment);
      toast.success('Audit program rejected');
      fetchProgramDetails();
      setShowApprovalModal(false);
    } catch (error) {
      console.error('Error rejecting program:', error);
      toast.error('Failed to reject program');
    }
  };

  const handleCommitProgram = async () => {
    try {
      await auditProgramService.commitAuditProgram(programId as string);
      toast.success('Audit program submitted for approval');
      fetchProgramDetails();
    } catch (error) {
      console.error('Error committing program:', error);
      toast.error('Failed to submit program for approval');
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Not set';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'Invalid date';
      }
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
      DRAFT: { color: 'bg-gray-100 text-gray-800', label: 'Draft' },
      UNDER_REVIEW: { color: 'bg-orange-100 text-orange-800', label: 'Under Review' },
      APPROVED: { color: 'bg-green-100 text-green-800', label: 'Approved' },
      REJECTED: { color: 'bg-red-100 text-red-800', label: 'Rejected' }
    };
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.DRAFT;
    return <Badge className={config.color}>{config.label}</Badge>;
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
    <div className="container mx-auto px-4 py-8">
          {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
            <Button
              variant="ghost"
            onClick={() => router.push('/audit-management/audit-programs')}
              className="mb-4"
            >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Programs
          </Button>
          <h1 className="text-3xl font-bold text-gray-900">{program.title}</h1>
          <div className="flex items-center gap-4 mt-2">
            {getStatusBadge(program.status)}
            <span className="text-gray-600">
              Created on {formatDate(program.createdAt)}
            </span>
          </div>
        </div>
        
        {/* Approval Button */}
        {canApprovePrograms && program.status === 'UNDER_REVIEW' && (
          <Button 
            onClick={() => setShowApprovalModal(true)}
            className="bg-orange-600 hover:bg-orange-700"
          >
            <ThumbsUp className="h-4 w-4 mr-2" />
            Review & Approve
            </Button>
        )}
      </div>

      {/* Review Banner */}
      {canApprovePrograms && program.status === 'UNDER_REVIEW' && (
        <Card className="bg-orange-50 border-orange-200 mb-6">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <CheckCircle className="h-5 w-5 text-orange-600" />
              <div>
                <h3 className="font-semibold text-orange-900">Pending Your Review</h3>
                <p className="text-orange-700 text-sm">
                  This audit program is waiting for your approval. Please review the details below.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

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
                Individual Audits
                {canApprovePrograms && program.status === 'UNDER_REVIEW' && (
                  <Badge className="bg-orange-100 text-orange-800">Review Required</Badge>
                )}
              </CardTitle>
                  <CardDescription>
                {canApprovePrograms 
                  ? "Review each audit's details before approval"
                  : `${program.audits?.length || 0} audits in this program`
                }
                  </CardDescription>
                </div>
            
            <div className="flex items-center gap-2">
            {canUpdatePrograms && program.status === 'DRAFT' && (
                <Button onClick={() => router.push(`/audit-management/audit-programs/${programId}/add-audit`)}>
                  <Plus className="h-4 w-4 mr-2" />
                Add Audit
              </Button>
            )}
              {canManageTeams && program.status === 'APPROVED' && program.audits && program.audits.length > 0 && (
                <Button 
                  onClick={() => router.push('/audit-management/audits/team-management')}
                  className="bg-purple-600 hover:bg-purple-700"
                >
                  <Users className="h-4 w-4 mr-2" />
                  Manage Teams
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {program.audits && program.audits.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Audit #</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Audit Dates</TableHead>
                    <TableHead>Team Appointment Dates</TableHead>
                    <TableHead>Follow-up Dates</TableHead>
                    <TableHead>Management Review Dates</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {program.audits.map((audit) => (
                    <TableRow 
                      key={audit.id}
                      className={canApprovePrograms && program.status === 'UNDER_REVIEW' 
                        ? 'hover:bg-orange-50 border-orange-200 bg-orange-50/50' 
                        : ''
                      }
                    >
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-bold">
                            {audit.auditNo}
                          </div>
                          {canApprovePrograms && program.status === 'UNDER_REVIEW' && (
                            <span className="text-xs text-orange-600">⚠️ Review required</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{audit.type}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            <span>From: {formatDate(audit.auditDateFrom || '')}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            <span>To: {formatDate(audit.auditDateTo || '')}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>Team Leader: {formatDate(audit.teamLeaderAppointmentDate || '')}</div>
                          <div>Team Member: {formatDate(audit.teamMemberAppointmentDate || '')}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>From: {audit.followUpDateFrom ? formatDate(audit.followUpDateFrom) : 'Not set'}</div>
                          <div>To: {audit.followUpDateTo ? formatDate(audit.followUpDateTo) : 'Not set'}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>From: {audit.managementReviewDateFrom ? formatDate(audit.managementReviewDateFrom) : 'Not set'}</div>
                          <div>To: {audit.managementReviewDateTo ? formatDate(audit.managementReviewDateTo) : 'Not set'}</div>
                      </div>
                      </TableCell>
                      <TableCell>
                        <Dialog>
                          <DialogTrigger asChild>
                        <Button
                          variant="outline"
                          size="sm"
                              onClick={() => setSelectedAudit(audit)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                              {canApprovePrograms ? 'Review' : 'View'}
                        </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                            <DialogHeader>
                              <DialogTitle>Audit #{audit.auditNo} - {audit.type}</DialogTitle>
                              <DialogDescription>
                                Detailed information for this audit
                              </DialogDescription>
                            </DialogHeader>
                            <div className="space-y-6">
                              {/* Objectives */}
                              <div>
                                <h4 className="font-semibold mb-2">Objectives</h4>
                                <div className="prose max-w-none p-4 bg-gray-50 rounded-lg">
                                  {Array.isArray(audit.objectives) ? (
                                    audit.objectives.map((objective, index) => (
                                      <div 
                                        key={index}
                                        className="rich-text-content"
                                        dangerouslySetInnerHTML={{ __html: objective }}
                                      />
                                    ))
                                  ) : (
                                    <div 
                                      className="rich-text-content"
                                      dangerouslySetInnerHTML={{ __html: audit.objectives || '' }}
                                    />
                                  )}
                                </div>
                              </div>
                              
                              {/* Criteria */}
                              <div>
                                <h4 className="font-semibold mb-2">Criteria</h4>
                                <div className="prose max-w-none p-4 bg-gray-50 rounded-lg">
                                  {Array.isArray(audit.criteria) ? (
                                    audit.criteria.map((criterion, index) => (
                                      <div 
                                        key={index}
                                        className="rich-text-content"
                                        dangerouslySetInnerHTML={{ __html: criterion }}
                                      />
                                    ))
                                  ) : (
                                    <div 
                                      className="rich-text-content"
                                      dangerouslySetInnerHTML={{ __html: audit.criteria || '' }}
                                    />
                                  )}
                                </div>
                              </div>
                              
                              {/* Methods */}
                              <div>
                                <h4 className="font-semibold mb-2">Methods</h4>
                                <div className="prose max-w-none p-4 bg-gray-50 rounded-lg">
                                  {Array.isArray(audit.methods) ? (
                                    audit.methods.map((method, index) => (
                                      <div 
                                        key={index}
                                        className="rich-text-content"
                                        dangerouslySetInnerHTML={{ __html: method }}
                                      />
                                    ))
                                  ) : (
                                    <div 
                                      className="rich-text-content"
                                      dangerouslySetInnerHTML={{ __html: audit.methods || '' }}
                                    />
                                  )}
                                </div>
                              </div>
                              
                              {/* Scope */}
                              <div>
                                <h4 className="font-semibold mb-2">Scope (Departments)</h4>
                                <div className="flex flex-wrap gap-2">
                                  {audit.scope.map((dept, index) => (
                                    <Badge key={index} variant="secondary">{dept}</Badge>
                                  ))}
                                </div>
                      </div>
                    </div>
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Audits Yet</h3>
              <p className="text-gray-600 mb-4">
                This program doesn't have any audits yet.
              </p>
              {canUpdatePrograms && program.status === 'DRAFT' && (
                <Button onClick={() => router.push(`/audit-management/audit-programs/${programId}/add-audit`)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Audit
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Program Actions */}
      {canUpdatePrograms && program.status === 'DRAFT' && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Actions</CardTitle>
            <CardDescription>
              Submit this program for Principal approval when ready
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <Button 
                onClick={handleCommitProgram}
                disabled={!program.audits || program.audits.length === 0}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Submit for Approval
              </Button>
              <Button variant="outline" onClick={() => router.push(`/audit-management/audit-programs/${programId}/add-audit`)}>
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
  );
} 