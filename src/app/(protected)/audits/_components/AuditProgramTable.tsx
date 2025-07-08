"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  FileText, 
  Users, 
  Calendar, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertTriangle,
  Eye,
  Edit,
  Trash2,
  Loader2,
  RefreshCw,
  AlertCircle
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useAuditStore, selectActionState } from "@/store/auditStore";
import { useAuditPrograms } from "@/hooks/useAuditPrograms";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { auditProgramService } from "@/api/auditProgramService";

interface AuditProgramTableProps {
  className?: string;
}

export function AuditProgramTable({ className }: AuditProgramTableProps) {
  const router = useRouter();
  const { user } = useAuthStore();
  const { programs, loading, error, commitProgram, approveProgram, rejectProgram, deleteProgram, refresh } = useAuditPrograms();
  const { actionStates } = useAuditStore();
  
  const [selectedProgram, setSelectedProgram] = useState<any>(null);
  const [approvalComment, setApprovalComment] = useState("");
  const [rejectionComment, setRejectionComment] = useState("");
  const [isApprovalDialogOpen, setIsApprovalDialogOpen] = useState(false);
  const [isRejectionDialogOpen, setIsRejectionDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [fallbackLoading, setFallbackLoading] = useState(false);
  const [fallbackError, setFallbackError] = useState<string | null>(null);

  const isMR = user?.roles?.some((role: any) => role.name === 'MR');
  const isPrincipal = user?.roles?.some((role: any) => role.name === 'Principal');

  // Debug logs
  console.log('[AuditProgramTable] programs:', programs);
  console.log('[AuditProgramTable] loading:', loading, 'error:', error);

  // Fallback fetch if programs is empty and not loading
  useEffect(() => {
    if (!loading && (programs == null || programs.length === 0)) {
      setFallbackLoading(true);
      setFallbackError(null);
      auditProgramService.getAuditPrograms({ includeAudits: true, includeCreator: true })
        .then((response: any) => {
          console.log('[AuditProgramTable] Fallback API response:', response);
          if (response && response.data) {
            console.log('[AuditProgramTable] Fallback fetch loaded:', response.data);
            // Optionally update Zustand store here:
            // setPrograms(response.data);
          }
        })
        .catch((err: any) => {
          setFallbackError(err?.message || 'Failed to fetch audit programs');
        })
        .finally(() => {
          setFallbackLoading(false);
        });
    }
  }, [loading, programs]);

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      DRAFT: { variant: "secondary", icon: FileText, text: "Draft" },
      UNDER_REVIEW: { variant: "default", icon: Clock, text: "Under Review" },
      APPROVED: { variant: "default", icon: CheckCircle, text: "Approved" },
      REJECTED: { variant: "destructive", icon: XCircle, text: "Rejected" },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.DRAFT;
    const IconComponent = config.icon;

    return (
      <Badge variant={config.variant as any} className="flex items-center gap-1">
        <IconComponent className="h-3 w-3" />
        {config.text}
      </Badge>
    );
  };

  const handleProgramClick = (program: any) => {
    router.push(`/audits/${program.id}`);
  };

  const handleCommit = async (program: any) => {
    try {
      await commitProgram(program.id);
    } catch (error) {
      console.error('Error committing program:', error);
    }
  };

  const handleApprove = async () => {
    if (!selectedProgram) return;
    
    try {
      await approveProgram(selectedProgram.id, approvalComment);
      setIsApprovalDialogOpen(false);
      setApprovalComment("");
      setSelectedProgram(null);
    } catch (error) {
      console.error('Error approving program:', error);
    }
  };

  const handleReject = async () => {
    if (!selectedProgram || !rejectionComment.trim()) {
      toast.error("Please provide a rejection reason");
      return;
    }
    
    try {
      await rejectProgram(selectedProgram.id, rejectionComment);
      setIsRejectionDialogOpen(false);
      setRejectionComment("");
      setSelectedProgram(null);
    } catch (error) {
      console.error('Error rejecting program:', error);
    }
  };

  const handleDelete = async () => {
    if (!selectedProgram) return;
    
    try {
      await deleteProgram(selectedProgram.id);
      setIsDeleteDialogOpen(false);
      setSelectedProgram(null);
    } catch (error) {
      console.error('Error deleting program:', error);
    }
  };

  const getActionState = (programId: string, action: string) => {
    return actionStates[`${action}-program-${programId}`];
  };

  if (loading || fallbackLoading) {
    console.log('[AuditProgramTable] Loading state active');
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Audit Programs
          </CardTitle>
          <CardDescription>Loading audit programs...</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="h-20 bg-gray-200 rounded-lg"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || fallbackError) {
    console.log('[AuditProgramTable] Error state active:', error || fallbackError);
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Audit Programs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to Load Programs</h3>
            <p className="text-gray-500 mb-4">{error || fallbackError}</p>
            <Button onClick={() => window.location.reload()} variant="outline">
              <RefreshCw className="mr-2 h-4 w-4" />
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className={className}>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Audit Programs (Debug: {(programs || []).length})
              </CardTitle>
              <CardDescription>
                Manage and track audit programs for your institution
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={refresh}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <AnimatePresence>
            {((programs || []).length === 0
              ? (console.log('[AuditProgramTable] No programs to display:', programs),
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-center py-12"
                >
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Audit Programs</h3>
                  <p className="text-gray-500 mb-4">
                    {isMR 
                      ? "Create your first audit program to get started with audit management."
                      : "No audit programs have been created yet."
                    }
                  </p>
                  {isMR && (
                    <Button onClick={() => router.push('/audits')}>
                      <FileText className="mr-2 h-4 w-4" />
                      Create Program
                    </Button>
                  )}
                </motion.div>)
              : (console.log('[AuditProgramTable] Rendering programs:', programs),
                <div className="space-y-4">
                  {(programs || []).map((program: any, index: number) => {
                    const commitState = getActionState(program.id, 'commit');
                    const approveState = getActionState(program.id, 'approve');
                    const rejectState = getActionState(program.id, 'reject');
                    const deleteState = getActionState(program.id, 'delete');

                    return (
                      <motion.div
                        key={program.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <h3 className="font-semibold text-lg cursor-pointer hover:text-blue-600" 
                                  onClick={() => handleProgramClick(program)}>
                                {program.title}
                              </h3>
                              {getStatusBadge(program.status)}
                            </div>
                            
                            <p className="text-gray-600 mb-3 line-clamp-2">
                              {program.objectives}
                            </p>
                            
                            <div className="flex items-center gap-4 text-sm text-gray-500">
                              <div className="flex items-center gap-1">
                                <Users className="h-4 w-4" />
                                <span>{program.audits?.length || 0} audits</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Calendar className="h-4 w-4" />
                                <span>Created {new Date(program.createdAt).toLocaleDateString()}</span>
                              </div>
                              {program.createdBy && (
                                <div className="flex items-center gap-1">
                                  <span>by {program.createdBy.firstName} {program.createdBy.lastName}</span>
                                </div>
                              )}
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2 ml-4">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleProgramClick(program)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            
                            {/* MR Actions */}
                            {isMR && program.status === 'DRAFT' && (
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => handleCommit(program)}
                                disabled={commitState?.loading}
                              >
                                {commitState?.loading ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <CheckCircle className="h-4 w-4" />
                                )}
                                Commit
                              </Button>
                            )}
                            
                            {/* Principal Actions */}
                            {isPrincipal && program.status === 'UNDER_REVIEW' && (
                              <>
                                <Button
                                  variant="default"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedProgram(program);
                                    setIsApprovalDialogOpen(true);
                                  }}
                                  disabled={approveState?.loading}
                                >
                                  {approveState?.loading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <CheckCircle className="h-4 w-4" />
                                  )}
                                  Approve
                                </Button>
                                
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedProgram(program);
                                    setIsRejectionDialogOpen(true);
                                  }}
                                  disabled={rejectState?.loading}
                                >
                                  {rejectState?.loading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <XCircle className="h-4 w-4" />
                                  )}
                                  Reject
                                </Button>
                              </>
                            )}
                            
                            {/* Delete Action (MR only for DRAFT programs) */}
                            {isMR && program.status === 'DRAFT' && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedProgram(program);
                                  setIsDeleteDialogOpen(true);
                                }}
                                disabled={deleteState?.loading}
                              >
                                {deleteState?.loading ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4" />
                                )}
                              </Button>
                            )}
                          </div>
                        </div>
                        
                        {/* Action Status Messages */}
                        <AnimatePresence>
                          {commitState?.success && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-green-700 text-sm"
                            >
                              {commitState.success}
                            </motion.div>
                          )}
                          
                          {approveState?.success && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-green-700 text-sm"
                            >
                              {approveState.success}
                            </motion.div>
                          )}
                          
                          {rejectState?.success && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm"
                            >
                              {rejectState.success}
                            </motion.div>
                          )}
                          
                          {(commitState?.error || approveState?.error || rejectState?.error) && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm"
                            >
                              {commitState?.error || approveState?.error || rejectState?.error}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </div>
              ))}
          </AnimatePresence>
        </CardContent>
      </Card>

      {/* Approval Dialog */}
      <Dialog open={isApprovalDialogOpen} onOpenChange={setIsApprovalDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Audit Program</DialogTitle>
            <DialogDescription>
              Approve "{selectedProgram?.title}" for execution. You can add an optional comment.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="approval-comment">Approval Comment (Optional)</Label>
              <Textarea
                id="approval-comment"
                placeholder="Add any comments or conditions for approval..."
                value={approvalComment}
                onChange={(e) => setApprovalComment(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsApprovalDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleApprove}>
              Approve Program
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rejection Dialog */}
      <Dialog open={isRejectionDialogOpen} onOpenChange={setIsRejectionDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Audit Program</DialogTitle>
            <DialogDescription>
              Reject "{selectedProgram?.title}". Please provide a reason for rejection.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="rejection-comment">Rejection Reason *</Label>
              <Textarea
                id="rejection-comment"
                placeholder="Please provide a detailed reason for rejection..."
                value={rejectionComment}
                onChange={(e) => setRejectionComment(e.target.value)}
                rows={3}
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsRejectionDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleReject}
              disabled={!rejectionComment.trim()}
            >
              Reject Program
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Audit Program</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{selectedProgram?.title}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDelete}
            >
              Delete Program
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
} 