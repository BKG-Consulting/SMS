"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Calendar, 
  Users, 
  Target, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  FileText,
  ArrowLeft,
  Edit,
  Trash2,
  Eye,
  Send,
  Bell
} from "lucide-react";
import { toast } from "sonner";
import { auditProgramService } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import { useAuditStore } from "@/store/auditStore";
import { AddAuditModal } from "./_components/AddAuditModal";
import { CreateAuditData } from "@/api/auditProgramService";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogClose } from "@/components/ui/dialog";
import { Timeline, TimelineItem } from "@/components/ui/timeline";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface AuditProgramDetailsClientProps {
  program: any;
}

function ProgramHistoryModal({ open, onOpenChange, programId }: { open: boolean; onOpenChange: (open: boolean) => void; programId: string }) {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const accessToken = useAuthStore(state => state.accessToken);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError(null);
    fetch(`https://auth-mfby.onrender.com/api/audit-programs/${programId}/history`, {
      credentials: 'include',
      headers: {
        'Accept': 'application/json',
        ...(accessToken ? { 'Authorization': `Bearer ${accessToken}` } : {}),
      },
    })
      .then(res => res.json())
      .then(data => {
        setLogs(data.logs || []);
        setLoading(false);
      })
      .catch(err => {
        setError('Failed to load history');
        setLoading(false);
      });
  }, [open, programId, accessToken]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Program & Audit History</DialogTitle>
          <DialogDescription>All significant actions for this program and its audits.</DialogDescription>
        </DialogHeader>
        {loading ? (
          <div className="py-8 text-center text-gray-500">Loading...</div>
        ) : error ? (
          <div className="py-8 text-center text-red-500">{error}</div>
        ) : logs.length === 0 ? (
          <div className="py-8 text-center text-gray-500">No history found.</div>
        ) : (
          <div className="max-h-[60vh] overflow-y-auto px-2">
            <ul className="timeline timeline-vertical space-y-6">
              {logs.map((log, idx) => (
                <li key={log.id || idx} className="relative pl-8">
                  <span className="absolute left-0 top-2 w-3 h-3 rounded-full bg-blue-500"></span>
                  <div className="flex flex-col gap-1">
                    <div className="text-sm text-gray-700 font-medium">
                      {log.action.replace(/_/g, ' ')}
                      {log.entityType === 'AUDIT' && <span className="ml-2 text-xs text-gray-400">(Audit)</span>}
                      {log.entityType === 'AUDIT_PROGRAM' && <span className="ml-2 text-xs text-gray-400">(Program)</span>}
                    </div>
                    <div className="text-xs text-gray-500">
                      By {log.user?.firstName} {log.user?.lastName} ({log.user?.email})
                      <span className="mx-2">•</span>
                      {new Date(log.createdAt).toLocaleString()}
                    </div>
                    {log.details && <div className="text-xs text-gray-600">{log.details}</div>}
                    {log.metadata && typeof log.metadata === 'object' && (
                      <pre className="bg-gray-50 rounded p-2 text-xs mt-1 overflow-x-auto">{JSON.stringify(log.metadata, null, 2)}</pre>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
        <DialogClose asChild>
          <Button variant="outline" className="mt-4 w-full">Close</Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}

export default function AuditProgramDetailsClient({ program }: AuditProgramDetailsClientProps) {
  const router = useRouter();
  const { user } = useAuthStore();
  const { setProgram } = useAuditStore();
  const [isAddAuditModalOpen, setIsAddAuditModalOpen] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [approvalComment, setApprovalComment] = useState("");
  const [isApproving, setIsApproving] = useState(false);
  const [isDeclineModalOpen, setIsDeclineModalOpen] = useState(false);
  const [declineComment, setDeclineComment] = useState("");
  const [isDeclining, setIsDeclining] = useState(false);
  const [notifyAuditId, setNotifyAuditId] = useState<string | null>(null);
  const [isNotifying, setIsNotifying] = useState(false);
  const accessToken = useAuthStore(state => state.accessToken);

  const userRoles = user?.roles?.map((r: any) => r.name) || [];
  const isMR = userRoles.includes('MR');
  const isPrincipal = userRoles.includes('Principal');

  // Refresh program data
  const refreshProgramData = async () => {
    try {
      const response = await auditProgramService.getAuditProgramById(program.id);
      setProgram(response.auditProgram);
    } catch (error) {
      console.error('Error refreshing program data:', error);
    }
  };

  // Handle audit addition
  const handleAddAudit = async (auditData: CreateAuditData) => {
    try {
      await auditProgramService.createAudit(auditData);
      toast.success("Audit added successfully!");
      setIsAddAuditModalOpen(false);
      await refreshProgramData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to add audit");
    }
  };

  // Handle program commit
  const handleCommitProgram = async () => {
    if (!program.audits || program.audits.length === 0) {
      toast.error("Cannot commit program without audits");
      return;
    }
    try {
      setIsCommitting(true);
      await auditProgramService.commitAuditProgram(program.id);
      toast.success("Audit program committed for approval!");
      await refreshProgramData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to commit program");
    } finally {
      setIsCommitting(false);
    }
  };

  // Approve handler
  const handleApprove = async () => {
    setIsApproving(true);
    try {
      await auditProgramService.approveAuditProgram(program.id, approvalComment);
      toast.success("Program approved successfully!");
      setIsApproveModalOpen(false);
      setApprovalComment("");
      await refreshProgramData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to approve program");
    } finally {
      setIsApproving(false);
    }
  };

  // General Audit Notification API call
  const handleGeneralAuditNotification = async (audit: any) => {
    setIsNotifying(true);
    try {
      const res = await fetch(`https://auth-mfby.onrender.com/api/audits/${audit.id}/general-notification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Failed to send notification');
      }
      toast.success('General Audit Notification sent!');
      setNotifyAuditId(null);
    } catch (error: any) {
      toast.error(error.message || 'Failed to send notification');
    } finally {
      setIsNotifying(false);
    }
  };

  // Get status badge variant
  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'secondary';
      case 'UNDER_REVIEW': return 'default';
      case 'APPROVED': return 'default';
      case 'REJECTED': return 'destructive';
      default: return 'secondary';
    }
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'bg-gray-100 text-gray-800';
      case 'UNDER_REVIEW': return 'bg-blue-100 text-blue-800';
      case 'APPROVED': return 'bg-green-100 text-green-800';
      case 'REJECTED': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {program.title}
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant={getStatusBadgeVariant(program.status)}>
                {program.status.replace('_', ' ')}
              </Badge>
              <span className="text-sm text-gray-500">
                Created by {program.createdBy?.firstName} {program.createdBy?.lastName}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {/* MR actions for DRAFT only */}
          {isMR && program.status === 'DRAFT' && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsAddAuditModalOpen(true)}
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Audit
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <Edit className="h-4 w-4" />
                Edit Program
              </Button>
              {program.audits.length > 0 && (
                <Button
                  onClick={handleCommitProgram}
                  disabled={isCommitting}
                  className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
                >
                  <Send className="h-4 w-4" />
                  {isCommitting ? "Committing..." : "Commit for Approval"}
                </Button>
              )}
            </>
          )}
          {/* Principal actions for UNDER_REVIEW */}
          {isPrincipal && program.status === 'UNDER_REVIEW' && (
            <>
              <Button
                variant="default"
                size="sm"
                className="flex items-center gap-2"
                onClick={() => setIsApproveModalOpen(true)}
              >
                <CheckCircle className="h-4 w-4" />
                Approve
              </Button>
              <Button
                variant="destructive"
                size="sm"
                className="flex items-center gap-2"
                onClick={() => setIsDeclineModalOpen(true)}
              >
                <AlertCircle className="h-4 w-4" />
                Decline
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="border-t border-gray-200 my-6"></div>

      {/* Program Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Program Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Objectives Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Program Objectives
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none">
                <div dangerouslySetInnerHTML={{ __html: program.objectives }} />
              </div>
            </CardContent>
          </Card>

          {/* Audits Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Audits ({program.audits.length})
              </CardTitle>
              <CardDescription>
                Manage individual audits within this program
              </CardDescription>
            </CardHeader>
            <CardContent>
              {program.audits.length === 0 ? (
                <div className="text-center py-12">
                  <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Audits Yet</h3>
                  <p className="text-gray-500 mb-4">
                    Start by adding audits to this program. Each audit will have its own schedule and team assignments.
                  </p>
                  <Button
                    onClick={() => setIsAddAuditModalOpen(true)}
                    className="flex items-center gap-2"
                    disabled={!(isMR && (program.status === 'DRAFT' || program.status === 'APPROVED'))}
                  >
                    <Plus className="h-4 w-4" />
                    Add First Audit
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {program.audits.map((audit: any, index: number) => (
                    <div 
                      key={audit.id} 
                      className={`border rounded-lg p-4 ${
                        (isMR && (program.status === 'DRAFT' || program.status === 'APPROVED') || userRoles.includes('AUDITOR'))
                          ? 'cursor-pointer hover:bg-gray-50 transition-colors'
                          : ''
                      }`}
                      onClick={() => {
                        if (
                          (isMR && (program.status === 'DRAFT' || program.status === 'APPROVED')) ||
                          userRoles.includes('AUDITOR')
                        ) {
                          router.push(`/audits/${program.id}/${audit.id}`);
                        }
                      }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <h4 className="font-medium">Audit #{String(audit.auditNo || '')} - {audit.type.replace('_', ' ')}</h4>
                          <Badge variant="outline">{audit.status}</Badge>
                          {/* General Audit Notification Icon for MR, only if APPROVED */}
                          {isMR && program.status === 'APPROVED' && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    type="button"
                                    className="ml-2 text-blue-600 hover:text-blue-800 focus:outline-none"
                                    onClick={e => {
                                      e.stopPropagation();
                                      setNotifyAuditId(audit.id);
                                    }}
                                    aria-label="General Audit Notification"
                                  >
                                    <Bell className="h-5 w-5" />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>General Audit Notification</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{audit.objectives}</p>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span>From: {audit.auditDateFrom ? new Date(audit.auditDateFrom).toLocaleDateString() : 'Not set'}</span>
                        <span>To: {audit.auditDateTo ? new Date(audit.auditDateTo).toLocaleDateString() : 'Not set'}</span>
                      </div>
                      {program.status === 'DRAFT' && (
                        <div className="mt-2 text-xs text-blue-600">
                          Click to manage this audit
                        </div>
                      )}
                    </div>
                  ))}
                  {/* Confirmation Dialog for General Audit Notification */}
                  <Dialog open={!!notifyAuditId} onOpenChange={open => !open && setNotifyAuditId(null)}>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>Send General Audit Notification?</DialogTitle>
                        <DialogDescription>
                          This will notify all stakeholders about the audit. Are you sure you want to proceed?
                        </DialogDescription>
                      </DialogHeader>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setNotifyAuditId(null)} disabled={isNotifying}>
                          Cancel
                        </Button>
                        <Button onClick={() => handleGeneralAuditNotification(program.audits.find((a: any) => a.id === notifyAuditId))} disabled={isNotifying}>
                          {isNotifying ? "Sending..." : "Send Notification"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Program Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Program Statistics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{program.audits.length}</div>
                  <div className="text-sm text-gray-600">Total Audits</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {program.audits.filter((a: any) => a.status === 'COMPLETED').length}
                  </div>
                  <div className="text-sm text-gray-600">Completed</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Program Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Program Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-600">Status</label>
                <div className="mt-1">
                  <Badge className={getStatusColor(program.status)}>
                    {program.status.replace('_', ' ')}
                  </Badge>
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-600">Created</label>
                <p className="text-sm text-gray-900 mt-1">
                  {new Date(program.createdAt).toLocaleDateString()}
                </p>
              </div>

              {program.committedAt && (
                <div>
                  <label className="text-sm font-medium text-gray-600">Committed</label>
                  <p className="text-sm text-gray-900 mt-1">
                    {new Date(program.committedAt).toLocaleDateString()}
                  </p>
                </div>
              )}

              {program.approvedAt && (
                <div>
                  <label className="text-sm font-medium text-gray-600">Approved</label>
                  <p className="text-sm text-gray-900 mt-1">
                    {new Date(program.approvedAt).toLocaleDateString()}
                  </p>
                </div>
              )}

              {program.approvalComment && (
                <div>
                  <label className="text-sm font-medium text-gray-600">Approval Comment</label>
                  <p className="text-sm text-gray-900 mt-1">
                    {program.approvalComment}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                onClick={() => setIsAddAuditModalOpen(true)}
                disabled={!(isMR && program.status === 'DRAFT')}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add New Audit
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                disabled={!(isMR && program.status === 'DRAFT')}
              >
                <Edit className="h-4 w-4 mr-2" />
                Edit Program
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                onClick={() => setIsHistoryOpen(true)}
              >
                <Eye className="h-4 w-4 mr-2" />
                View History
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Audit Modal */}
      <AddAuditModal
        isOpen={isAddAuditModalOpen}
        onClose={() => setIsAddAuditModalOpen(false)}
        onSubmit={handleAddAudit}
        programId={program.id}
        existingAudits={program.audits}
      />
      <ProgramHistoryModal open={isHistoryOpen} onOpenChange={setIsHistoryOpen} programId={program.id} />
      {/* Always mount the Approve Modal */}
      <Dialog open={isApproveModalOpen} onOpenChange={setIsApproveModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Approve Audit Program</DialogTitle>
            <DialogDescription>
              Please provide an approval comment (optional).
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={approvalComment}
            onChange={e => setApprovalComment(e.target.value)}
            placeholder="Enter approval comment (optional)"
            className="min-h-[80px]"
            disabled={isApproving}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsApproveModalOpen(false)} disabled={isApproving}>
              Cancel
            </Button>
            <Button onClick={handleApprove} disabled={isApproving}>
              {isApproving ? (
                <>
                  <CheckCircle className="mr-2 h-4 w-4 animate-spin" />
                  Approving...
                </>
              ) : (
                <>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Approve
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={isDeclineModalOpen} onOpenChange={setIsDeclineModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Decline Audit Program</DialogTitle>
            <DialogDescription>
              Please provide a reason for declining this program.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={declineComment}
            onChange={e => setDeclineComment(e.target.value)}
            placeholder="Enter rejection reason"
            className="min-h-[80px]"
            disabled={isDeclining}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeclineModalOpen(false)} disabled={isDeclining}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={async () => {
                setIsDeclining(true);
                try {
                  await auditProgramService.rejectAuditProgram(program.id, declineComment);
                  toast.success("Program declined successfully!");
                  setIsDeclineModalOpen(false);
                  setDeclineComment("");
                  await refreshProgramData();
                } catch (error) {
                  let message = "Failed to decline program";
                  if (typeof error === 'object' && error !== null && 'response' in error && (error as any).response?.data?.message) {
                    message = (error as any).response.data.message;
                  }
                  toast.error(message);
                } finally {
                  setIsDeclining(false);
                }
              }}
              disabled={isDeclining || !declineComment.trim()}
            >
              {isDeclining ? "Declining..." : "Decline"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
} 