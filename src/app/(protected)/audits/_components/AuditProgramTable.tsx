"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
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
  AlertCircle,
  BarChart3,
  ChevronRight,
  Play,
  Pause,
  CheckSquare,
  XSquare,
  MoreHorizontal
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useAuditStore } from "@/store/auditStore";
import { useAuditPrograms } from "@/hooks/useAuditPrograms";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

import { hasDefaultRole } from "@/utils/roleUtils";

interface AuditProgramTableProps {
  className?: string;
}

export function AuditProgramTable({ className }: AuditProgramTableProps) {
  const { user } = useAuthStore();
  const router = useRouter();
  const { programs, loading, error, refresh } = useAuditPrograms();
  
  // Mock action states (replace with actual state management)
  const actionStates = new Map();
  
  // Mock functions for program actions (replace with actual implementations)
  const commitProgram = async (programId: string) => {
    console.log('Committing program:', programId);
    // TODO: Implement actual commit logic
  };
  
  const approveProgram = async (programId: string, comment: string) => {
    console.log('Approving program:', programId, comment);
    // TODO: Implement actual approve logic
  };
  
  const rejectProgram = async (programId: string, comment: string) => {
    console.log('Rejecting program:', programId, comment);
    // TODO: Implement actual reject logic
  };
  
  const deleteProgram = async (programId: string) => {
    console.log('Deleting program:', programId);
    // TODO: Implement actual delete logic
  };
  
  // Debug logging for generate report permissions
  console.log('[AuditProgramTable] Debug - User roles:', user?.roles);
  console.log('[AuditProgramTable] Debug - User defaultRole:', user?.defaultRole);
  
  // Role checks
  const isMR = user ? hasDefaultRole(user, 'MR') : false;
  const isPrincipal = user ? hasDefaultRole(user, 'PRINCIPAL') : false;
  const isAuditor = user ? hasDefaultRole(user, 'AUDITOR') : false;
  const isHodAuditor = user ? hasDefaultRole(user, 'HOD AUDITOR') : false;
  
  // Debug logging for role checks
  console.log('[AuditProgramTable] Debug - isMR:', isMR);
  console.log('[AuditProgramTable] Debug - isAuditor:', isAuditor);
  console.log('[AuditProgramTable] Debug - isHodAuditor:', isHodAuditor);
  
  const canGenerateReports = isAuditor || isHodAuditor || isMR;
  
  // Debug logging for canGenerateReports
  console.log('[AuditProgramTable] Debug - canGenerateReports:', canGenerateReports);

  const [selectedProgram, setSelectedProgram] = useState<any>(null);
  const [approvalComment, setApprovalComment] = useState("");
  const [rejectionComment, setRejectionComment] = useState("");
  const [isApprovalDialogOpen, setIsApprovalDialogOpen] = useState(false);
  const [isRejectionDialogOpen, setIsRejectionDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      DRAFT: { 
        variant: "secondary", 
        icon: FileText, 
        text: "Draft",
        color: "bg-gray-100 text-gray-700 border-gray-200",
        iconColor: "text-gray-500"
      },
      UNDER_REVIEW: { 
        variant: "default", 
        icon: Clock, 
        text: "Under Review",
        color: "bg-blue-50 text-blue-700 border-blue-200",
        iconColor: "text-blue-500"
      },
      APPROVED: { 
        variant: "default", 
        icon: CheckCircle, 
        text: "Approved",
        color: "bg-green-50 text-green-700 border-green-200",
        iconColor: "text-green-500"
      },
      REJECTED: { 
        variant: "destructive", 
        icon: XCircle, 
        text: "Rejected",
        color: "bg-red-50 text-red-700 border-red-200",
        iconColor: "text-red-500"
      },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.DRAFT;
    const IconComponent = config.icon;

    return (
      <Badge 
        variant="outline" 
        className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium ${config.color}`}
      >
        <IconComponent className={`h-3 w-3 ${config.iconColor}`} />
        {config.text}
      </Badge>
    );
  };

  const getStatusIcon = (status: string) => {
    const statusIcons = {
      DRAFT: <FileText className="h-4 w-4 text-gray-400" />,
      UNDER_REVIEW: <Clock className="h-4 w-4 text-blue-500" />,
      APPROVED: <CheckCircle className="h-4 w-4 text-green-500" />,
      REJECTED: <XCircle className="h-4 w-4 text-red-500" />,
    };
    return statusIcons[status as keyof typeof statusIcons] || statusIcons.DRAFT;
  };

  const handleProgramClick = (program: any) => {
    router.push(`/audits/${program.id}`);
  };

  const handleCommit = async (program: any) => {
    try {
      // Show loading toast
      const loadingToastId = toast.loading('Committing audit program...', {
        description: 'Submitting for approval'
      });

      await commitProgram(program.id);
      
      // Dismiss loading toast and show success
      toast.dismiss(loadingToastId);
      toast.success('Audit Program Committed Successfully!', {
        description: 'Program submitted for Principal approval',
        duration: 5000
      });

      // Refresh the programs list
      await refresh();
    } catch (error: any) {
      console.error('Error committing program:', error);
      
      let errorMessage = 'Failed to commit audit program';
      let errorDescription = 'Please try again';
      
      if (error.message) {
        if (error.message.includes('DRAFT')) {
          errorMessage = 'Program must be in DRAFT status';
          errorDescription = 'Only draft programs can be committed for approval';
        } else if (error.message.includes('audit')) {
          errorMessage = 'No audits found';
          errorDescription = 'Add at least one audit before committing';
        } else {
          errorMessage = error.message;
        }
      }
      
      toast.error(errorMessage, {
        description: errorDescription,
        duration: 6000
      });
    }
  };

  const handleApprove = async () => {
    if (!selectedProgram) return;
    
    try {
      // Show loading toast
      const loadingToastId = toast.loading('Approving audit program...', {
        description: 'Processing approval'
      });

      await approveProgram(selectedProgram.id, approvalComment);
      
      // Dismiss loading toast and show success
      toast.dismiss(loadingToastId);
      toast.success('Audit Program Approved Successfully!', {
        description: 'All users have been notified',
        duration: 5000
      });

      setIsApprovalDialogOpen(false);
      setApprovalComment("");
      setSelectedProgram(null);
      
      // Refresh the programs list
      await refresh();
    } catch (error: any) {
      console.error('Error approving program:', error);
      
      let errorMessage = 'Failed to approve audit program';
      let errorDescription = 'Please try again';
      
      if (error.message) {
        if (error.message.includes('UNDER_REVIEW')) {
          errorMessage = 'Program must be under review';
          errorDescription = 'Only programs under review can be approved';
        } else {
          errorMessage = error.message;
        }
      }
      
      toast.error(errorMessage, {
        description: errorDescription,
        duration: 6000
      });
    }
  };

  const handleReject = async () => {
    if (!selectedProgram) return;
    
    try {
      // Show loading toast
      const loadingToastId = toast.loading('Rejecting audit program...', {
        description: 'Processing rejection'
      });

      await rejectProgram(selectedProgram.id, rejectionComment);
      
      // Dismiss loading toast and show success
      toast.dismiss(loadingToastId);
      toast.success('Audit Program Rejected', {
        description: 'Program returned to draft status',
        duration: 5000
      });

      setIsRejectionDialogOpen(false);
      setRejectionComment("");
      setSelectedProgram(null);
      
      // Refresh the programs list
      await refresh();
    } catch (error: any) {
      console.error('Error rejecting program:', error);
      
      let errorMessage = 'Failed to reject audit program';
      let errorDescription = 'Please try again';
      
      if (error.message) {
        if (error.message.includes('UNDER_REVIEW')) {
          errorMessage = 'Program must be under review';
          errorDescription = 'Only programs under review can be rejected';
        } else {
          errorMessage = error.message;
        }
      }
      
      toast.error(errorMessage, {
        description: errorDescription,
        duration: 6000
      });
    }
  };

  const handleDelete = async () => {
    if (!selectedProgram) return;
    
    try {
      // Show loading toast
      const loadingToastId = toast.loading('Deleting audit program...', {
        description: 'This action cannot be undone'
      });

      await deleteProgram(selectedProgram.id);
      
      // Dismiss loading toast and show success
      toast.dismiss(loadingToastId);
      toast.success('Audit Program Deleted Successfully!', {
        description: 'Program has been permanently removed',
        duration: 5000
      });

      setIsDeleteDialogOpen(false);
      setSelectedProgram(null);
      
      // Refresh the programs list
      await refresh();
    } catch (error: any) {
      console.error('Error deleting program:', error);
      
      let errorMessage = 'Failed to delete audit program';
      let errorDescription = 'Please try again';
      
      if (error.message) {
        if (error.message.includes('DRAFT')) {
          errorMessage = 'Only draft programs can be deleted';
          errorDescription = 'Commit or approve the program first';
        } else {
          errorMessage = error.message;
        }
      }
      
      toast.error(errorMessage, {
        description: errorDescription,
        duration: 6000
      });
    }
  };

  const getActionState = (programId: string, action: string) => {
    return actionStates.get(`${action}-program-${programId}`);
  };

  // Defensive: ensure programs is always an array
  const safePrograms = Array.isArray(programs) ? programs : [];

  if (loading) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="space-y-4"
      >
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="space-y-2">
                <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-48 animate-pulse" />
                <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-64 animate-pulse" />
              </div>
              <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded w-32 animate-pulse" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="border rounded-lg p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="space-y-2 flex-1">
                      <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-3/4 animate-pulse" />
                      <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/2 animate-pulse" />
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-16 animate-pulse" />
                      <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-20 animate-pulse" />
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-24 animate-pulse" />
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32 animate-pulse" />
                    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-20 animate-pulse" />
                  </div>
                </motion.div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  if (error) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        <Card className="border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-800">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 text-red-700 dark:text-red-400">
              <AlertCircle className="h-5 w-5" />
              <div>
                <h3 className="font-medium">Failed to load audit programs</h3>
                <p className="text-sm text-red-600 dark:text-red-300 mt-1">{error}</p>
              </div>
            </div>
            <Button
              onClick={() => refresh()}
              variant="outline"
              size="sm"
              className="mt-4 border-red-200 text-red-700 hover:bg-red-100 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/30"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Try Again
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  return (
    <>
      <Card className={`${className} border-0 shadow-sm`}>
        <CardHeader className="pb-6">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl font-semibold text-gray-900 flex items-center gap-3">
                <div className="p-2 bg-blue-50 rounded-lg">
                  <BarChart3 className="h-6 w-6 text-blue-600" />
                </div>
                Audit Programs
                <Badge variant="secondary" className="ml-2 text-xs font-medium">
                  {safePrograms.length}
                </Badge>
              </CardTitle>
              <CardDescription className="text-gray-600 mt-1">
                Manage and track audit programs for your institution
              </CardDescription>
            </div>
            <div className="flex items-center gap-3">
              <Button variant="outline" size="sm" onClick={refresh} className="px-4">
                <RefreshCw className="mr-2 h-4 w-4" />
                Refresh
              </Button>
              {(isMR || isHodAuditor) && (
                <Button size="sm" className="px-4">
                  <FileText className="mr-2 h-4 w-4" />
                  Create Program
                </Button>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <AnimatePresence>
            {safePrograms.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-16"
              >
                <div className="p-4 bg-gray-50 rounded-full w-16 h-16 mx-auto mb-6 flex items-center justify-center">
                  <FileText className="h-8 w-8 text-gray-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Audit Programs</h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">
                  {(isMR || isHodAuditor)
                    ? "Create your first audit program to get started with audit management."
                    : "No audit programs have been created yet."
                  }
                </p>
                {(isMR || isHodAuditor) && (
                  <Button onClick={() => router.push('/audits')} className="px-6">
                    <FileText className="mr-2 h-4 w-4" />
                    Create Program
                  </Button>
                )}
              </motion.div>
            ) : (
              <div className="space-y-4">
                {safePrograms.map((program: any, index: number) => {
                  const commitState = getActionState(program.id, 'commit');
                  const approveState = getActionState(program.id, 'approve');
                  const rejectState = getActionState(program.id, 'reject');
                  const deleteState = getActionState(program.id, 'delete');

                  return (
                    <motion.div
                      key={program.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      transition={{ 
                        duration: 0.3, 
                        delay: index * 0.1,
                        ease: "easeOut"
                      }}
                      whileHover={{ 
                        y: -2,
                        transition: { duration: 0.2 }
                      }}
                      className="border border-gray-200 dark:border-gray-700 rounded-xl p-6 hover:shadow-md transition-all duration-200 bg-white dark:bg-gray-800"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="p-2 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
                              {getStatusIcon(program.status)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <h3 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
                                {program.title}
                              </h3>
                              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                                {program.objectives}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                            <div className="flex items-center gap-1">
                              <Users className="h-4 w-4" />
                              <span>{program.audits?.length || 0} audits</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Calendar className="h-4 w-4" />
                              <span>{new Date(program.createdAt).toLocaleDateString()}</span>
                            </div>
                            {program.createdBy && (
                              <div className="flex items-center gap-1">
                                <span>by {program.createdBy.firstName} {program.createdBy.lastName}</span>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 ml-4">
                          {getStatusBadge(program.status)}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-700">
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleProgramClick(program)}
                            className="text-blue-600 border-blue-200 hover:bg-blue-50 dark:text-blue-400 dark:border-blue-800 dark:hover:bg-blue-950/30"
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View Details
                          </Button>
                        </div>

                        <div className="flex items-center gap-2">
                          {/* MR Actions */}
                          {isMR && program.status === 'DRAFT' && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleCommit(program)}
                                disabled={commitState === 'loading'}
                                className="text-green-600 border-green-200 hover:bg-green-50 dark:text-green-400 dark:border-green-800 dark:hover:bg-green-950/30"
                              >
                                {commitState === 'loading' ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Play className="h-4 w-4 mr-1" />
                                )}
                                Commit
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedProgram(program);
                                  setIsDeleteDialogOpen(true);
                                }}
                                disabled={deleteState === 'loading'}
                                className="text-red-600 border-red-200 hover:bg-red-50 dark:text-red-400 dark:border-red-800 dark:hover:bg-red-950/30"
                              >
                                {deleteState === 'loading' ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4 mr-1" />
                                )}
                                Delete
                              </Button>
                            </>
                          )}

                          {/* Principal Actions */}
                          {isPrincipal && program.status === 'UNDER_REVIEW' && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedProgram(program);
                                  setIsApprovalDialogOpen(true);
                                }}
                                disabled={approveState === 'loading'}
                                className="text-green-600 border-green-200 hover:bg-green-50 dark:text-green-400 dark:border-green-800 dark:hover:bg-green-950/30"
                              >
                                {approveState === 'loading' ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <CheckSquare className="h-4 w-4 mr-1" />
                                )}
                                Approve
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedProgram(program);
                                  setIsRejectionDialogOpen(true);
                                }}
                                disabled={rejectState === 'loading'}
                                className="text-red-600 border-red-200 hover:bg-red-50 dark:text-red-400 dark:border-red-800 dark:hover:bg-red-950/30"
                              >
                                {rejectState === 'loading' ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <XSquare className="h-4 w-4 mr-1" />
                                )}
                                Reject
                              </Button>
                            </>
                          )}

                          {/* Generate Report Button */}
                          {canGenerateReports && program.status === 'APPROVED' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => router.push(`/audits/${program.id}/reports`)}
                              className="text-purple-600 border-purple-200 hover:bg-purple-50 dark:text-purple-400 dark:border-purple-800 dark:hover:bg-purple-950/30"
                            >
                              <BarChart3 className="h-4 w-4 mr-1" />
                              Reports
                            </Button>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>

      {/* Approval Dialog */}
      <Dialog open={isApprovalDialogOpen} onOpenChange={setIsApprovalDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckSquare className="h-5 w-5 text-green-600" />
              Approve Audit Program
            </DialogTitle>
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
                className="mt-2"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsApprovalDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleApprove} className="bg-green-600 hover:bg-green-700">
              <CheckSquare className="mr-2 h-4 w-4" />
              Approve Program
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rejection Dialog */}
      <Dialog open={isRejectionDialogOpen} onOpenChange={setIsRejectionDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <XSquare className="h-5 w-5 text-red-600" />
              Reject Audit Program
            </DialogTitle>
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
                className="mt-2"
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
              <XSquare className="mr-2 h-4 w-4" />
              Reject Program
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-red-600" />
              Delete Audit Program
            </DialogTitle>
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
              <Trash2 className="mr-2 h-4 w-4" />
              Delete Program
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
} 