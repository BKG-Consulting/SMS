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
    return actionStates.get(`${action}-program-${programId}`);
  };

  // Defensive: ensure programs is always an array
  const safePrograms = Array.isArray(programs) ? programs : [];

  if (loading) {
    return (
      <Card className={`${className} border-0 shadow-sm`}>
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl font-semibold text-gray-900 flex items-center gap-3">
                <div className="p-2 bg-blue-50 rounded-lg">
                  <BarChart3 className="h-6 w-6 text-blue-600" />
                </div>
                Audit Programs
              </CardTitle>
              <CardDescription className="text-gray-600 mt-1">
                Manage and track audit programs for your institution
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" disabled>
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
              Loading...
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="animate-pulse">
                <div className="h-24 bg-gray-100 rounded-xl"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={`${className} border-0 shadow-sm`}>
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl font-semibold text-gray-900 flex items-center gap-3">
                <div className="p-2 bg-blue-50 rounded-lg">
                  <BarChart3 className="h-6 w-6 text-blue-600" />
                </div>
                Audit Programs
              </CardTitle>
              <CardDescription className="text-gray-600 mt-1">
                Manage and track audit programs for your institution
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <div className="p-4 bg-red-50 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
              <AlertCircle className="h-8 w-8 text-red-500" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Failed to Load Programs</h3>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">{error}</p>
            <Button onClick={refresh} variant="outline" className="px-6">
              <RefreshCw className="mr-2 h-4 w-4" />
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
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
                      transition={{ delay: index * 0.05 }}
                      className="group relative bg-white border border-gray-200 rounded-xl p-6 hover:border-blue-300 hover:shadow-md transition-all duration-200"
                    >
                      <div className="flex items-start gap-4">
                        {/* Status Icon */}
                        <div className="flex-shrink-0 mt-1">
                          {getStatusIcon(program.status)}
                        </div>

                        {/* Main Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1 min-w-0">
                              <h3 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600 transition-colors cursor-pointer truncate" 
                                  onClick={() => handleProgramClick(program)}>
                                {program.title}
                              </h3>
                              <div className="flex items-center gap-3 mt-2">
                                {getStatusBadge(program.status)}
                                <span className="text-sm text-gray-500">
                                  {program.audits?.length || 0} audits
                                </span>
                              </div>
                            </div>
                          </div>
                          
                          <p className="text-gray-600 mb-4 line-clamp-2 leading-relaxed">
                            {program.objectives}
                          </p>
                          
                          <div className="flex items-center gap-6 text-sm text-gray-500">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4" />
                              <span>Created {new Date(program.createdAt).toLocaleDateString()}</span>
                            </div>
                            {program.createdBy && (
                              <div className="flex items-center gap-2">
                                <Users className="h-4 w-4" />
                                <span>{program.createdBy.firstName} {program.createdBy.lastName}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {/* Primary Action Button */}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleProgramClick(program)}
                            className="px-4 py-2"
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            View
                            <ChevronRight className="h-4 w-4 ml-1" />
                          </Button>
                          
                          {/* Role-specific Actions */}
                          <div className="flex items-center gap-1">
                            {/* MR Actions */}
                            {(isMR || isHodAuditor) && program.status === 'DRAFT' && (
                              <>
                                <Button
                                  variant="default"
                                  size="sm"
                                  onClick={() => handleCommit(program)}
                                  disabled={commitState?.loading}
                                  className="px-3 py-2"
                                >
                                  {commitState?.loading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <Play className="h-4 w-4" />
                                  )}
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedProgram(program);
                                    setIsDeleteDialogOpen(true);
                                  }}
                                  disabled={deleteState?.loading}
                                  className="px-3 py-2"
                                >
                                  {deleteState?.loading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <Trash2 className="h-4 w-4" />
                                  )}
                                </Button>
                              </>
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
                                  className="px-3 py-2"
                                >
                                  {approveState?.loading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <CheckSquare className="h-4 w-4" />
                                  )}
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedProgram(program);
                                    setIsRejectionDialogOpen(true);
                                  }}
                                  disabled={rejectState?.loading}
                                  className="px-3 py-2"
                                >
                                  {rejectState?.loading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <XSquare className="h-4 w-4" />
                                  )}
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      {/* Action Status Messages */}
                      <AnimatePresence>
                        {commitState?.success && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm"
                          >
                            {commitState.success}
                          </motion.div>
                        )}
                        
                        {approveState?.success && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg text-green-700 text-sm"
                          >
                            {approveState.success}
                          </motion.div>
                        )}
                        
                        {rejectState?.success && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm"
                          >
                            {rejectState.success}
                          </motion.div>
                        )}
                        
                        {(commitState?.error || approveState?.error || rejectState?.error) && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm"
                          >
                            {commitState?.error || approveState?.error || rejectState?.error}
                          </motion.div>
                        )}
                      </AnimatePresence>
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