"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  ArrowLeft, 
  Edit, 
  Trash2, 
  Users, 
  Calendar, 
  Target, 
  AlertTriangle,
  Loader2,
  CheckCircle,
  Play
} from "lucide-react";
import { toast } from "sonner";
import { auditProgramService } from "@/api/auditProgramService";
import AuditDetailsForm from "./_components/AuditDetailsForm";
import TeamManagement from "./_components/TeamManagement";
import DateScheduling from "./_components/DateScheduling";
import { useAuditStore } from "@/store/auditStore";
import { useAuthStore } from "@/store/authStore";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogClose } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { io, Socket } from "socket.io-client";
import { Input } from "@/components/ui/input";


interface AuditManagementClientProps {
  params: {
    programId: string;
    auditId: string;
  };
  initialAudit: any;
  initialProgram: any;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://auth-mfby.onrender.com";

export default function AuditManagementClient({ params, initialAudit, initialProgram }: AuditManagementClientProps) {
  const router = useRouter();
  const {
    audit,
    program,
    isLoading,
    error,
    setAudit,
    setProgram,
    setIsLoading,
    setError,
    clearAuditState
  } = useAuditStore();
  const { user: currentUser, accessToken, isAuthenticated, hydrated } = useAuthStore();
  const [isDeleting, setIsDeleting] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);
  const [isApproveModalOpen, setIsApproveModalOpen] = useState(false);
  const [approvalComment, setApprovalComment] = useState("");
  const [isApproving, setIsApproving] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [responding, setResponding] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  const userRoles = currentUser?.roles?.map((r: any) => r.name) || [];
  const isMR = userRoles.includes('MR');
  const isPrincipal = userRoles.includes('Principal');
  const isTeamLeader = audit?.teamMembers?.find((m: any) => 
    m.role === "TEAM_LEADER" && m.user.id === currentUser?.id
  );
  const canEdit = isMR && (program?.status === 'DRAFT' || program?.status === 'APPROVED');
  const isUnderReview = program?.status === 'UNDER_REVIEW';

  // Find current user's team membership
  const myTeamMembership = audit?.teamMembers?.find((m: any) => m.user.id === currentUser?.id);
  const hasPendingAppointment = myTeamMembership && myTeamMembership.status === "PENDING";

  // Hydrate zustand store on mount
  useEffect(() => {
    setAudit(initialAudit);
    setProgram(initialProgram);
    setIsLoading(false);
    setError(null);
    setHasFetched(true);
    return () => clearAuditState();
  }, [initialAudit, initialProgram, setAudit, setProgram, setIsLoading, setError, clearAuditState]);

  // Only used for refresh, not initial load
  const fetchData = useCallback(async () => {
    // Fallback to audit state if params are missing
    const auditId = params?.auditId || audit?.id;
    const programId = params?.programId || audit?.auditProgramId;

    if (!auditId || !programId) {
      setIsLoading(false);
      setError('Missing audit or program ID.');
      setHasFetched(true);
      return;
    }
    setIsLoading(true);
    try {
      // Use API client methods to ensure token is sent
      const auditResponse = await auditProgramService.getAuditById(auditId);
      const programResponse = await auditProgramService.getAuditProgramById(programId);

      if (!auditResponse.audit || !programResponse.auditProgram) {
        setError('Failed to load audit or program data after update.');
        setAudit(null);
        setProgram(null);
        setIsLoading(false);
        setHasFetched(true);
        return;
      }

      setAudit(auditResponse.audit);
      setProgram(programResponse.auditProgram);
      setError(null);
    } catch (err) {
      setError('Failed to load audit data.');
      toast.error('Failed to load audit data.');
    } finally {
      setIsLoading(false);
      setHasFetched(true);
    }
  }, [params, audit, setAudit, setProgram, setIsLoading, setError, setHasFetched, toast]);

  const refreshData = async () => {
    toast.info("Refreshing data...");
    await fetchData();
  };

  const handleDeleteAudit = async () => {
    if (!audit || !confirm('Are you sure you want to delete this audit? This action cannot be undone.')) {
      return;
    }
    try {
      setIsDeleting(true);
      await auditProgramService.deleteAudit(audit.id);
      toast.success('Audit deleted successfully');
      router.push(`/audits/${program.id}`);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete audit');
    } finally {
      setIsDeleting(false);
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
      await refreshData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to approve program");
    } finally {
      setIsApproving(false);
    }
  };

  // Respond to appointment
  const handleRespond = async (status: "ACCEPTED" | "DECLINED") => {
    try {
      setResponding(true);
      await auditProgramService.respondToTeamAppointment(audit.id, currentUser.id, status, status === "DECLINED" ? declineReason : undefined);
      toast.success(`You have ${status === "ACCEPTED" ? "accepted" : "declined"} the appointment.`);
      setDeclineReason("");
      await refreshData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to respond to appointment.");
    } finally {
      setResponding(false);
    }
  };

  useEffect(() => {
    if (!audit?.id || !currentUser?.id || !accessToken) return;

    // Clean up previous socket
    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    // Connect to socket
    const socket = io(API_URL, {
      query: {
        tenantId: currentUser.tenantId,
        userId: currentUser.id,
      },
      auth: { token: accessToken },
      transports: ["websocket"],
      reconnection: true,
    });

    socketRef.current = socket;

    // Join the audit room
    socket.emit("join", { room: `audit:${audit.id}` });

    // Listen for team appointment responses
    socket.on("teamAppointmentResponded", (data) => {
      if (data.auditId === audit.id) {
        fetchData();
        toast.info(
          `Team member ${data.teamMember.user.firstName} ${data.teamMember.user.lastName} has ${data.status === "ACCEPTED" ? "accepted" : "declined"} their appointment.`
        );
      }
    });

    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [audit?.id, currentUser?.id, accessToken, fetchData]);

  // Wait for hydration before rendering or making API calls
  if (!hydrated) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
        <span className="ml-4 text-lg text-gray-600">Loading authentication...</span>
      </div>
    );
  }

  if (isLoading || !hasFetched) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
        <span className="ml-4 text-lg text-gray-600">Loading Audit Details...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-6">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center text-red-800 text-center">
              <AlertTriangle className="h-10 w-10 mb-2" />
              <h2 className="text-xl font-bold mb-1">Error Loading Audit</h2>
              <p className="mb-4">{error}</p>
              <Button
                variant="destructive"
                onClick={() => router.push(`/audits`)}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Audits List
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }
  
  if (!audit || !program) {
    // Debug: log missing data
    console.log('Audit or Program missing:', { audit, program });
    return (
      <div className="container mx-auto py-6">
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center text-yellow-800 text-center">
              <AlertTriangle className="h-10 w-10 mb-2" />
              <h2 className="text-xl font-bold mb-1">Audit Data Not Found</h2>
              <p className="mb-4">Could not load the necessary audit or program information.</p>
              <Button
                onClick={() => router.push(`/audits`)}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Audits List
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Debug: log appointment dates
  console.log('teamMemberAppointmentDate:', audit.teamMemberAppointmentDate);
  console.log('teamLeaderAppointmentDate:', audit.teamLeaderAppointmentDate);

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push(`/audits/${program.id}`)}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Program
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Audit #{String(audit.auditNo || '')} - {audit.type.replace(/_/g, ' ')}
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge>{audit.status}</Badge>
              <span className="text-sm text-gray-500">
                Program: {program.title} ({program.status})
              </span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Execution Button for Team Leaders */}
          {isTeamLeader && audit.status === 'APPROVED' && (
            <Button
              onClick={() => router.push(`/audits/${params.programId}/${params.auditId}/execution`)}
              className="flex items-center gap-2"
            >
              <Play className="h-4 w-4" />
              Start Execution
            </Button>
          )}
          
          {/* Existing buttons */}
          {canEdit && (
            <Button
              onClick={() => router.push(`/audits/${params.programId}/${params.auditId}/edit`)}
              className="flex items-center gap-2"
            >
              <Edit className="h-4 w-4" />
              Edit Audit
            </Button>
          )}
          
          {canEdit && (
            <Button
              variant="destructive"
              onClick={handleDeleteAudit}
              disabled={isDeleting}
              className="flex items-center gap-2"
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              {isDeleting ? "Deleting..." : "Delete Audit"}
            </Button>
          )}
        </div>
      </div>

      {!canEdit && !isPrincipal && (
        <Card className="border-orange-200 bg-orange-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-orange-800">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-sm font-medium">
                This audit can no longer be edited because the program has been committed or is not in a state that allows for team appointments.
              </span>
            </div>
          </CardContent>
        </Card>
      )}
      {isPrincipal && isUnderReview && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="pt-6 flex gap-4 items-center">
            <Button variant="default" className="flex items-center gap-2" onClick={() => setIsApproveModalOpen(true)}>
              <CheckCircle className="h-4 w-4" />
              Approve Program
            </Button>
            <Button variant="destructive" className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Decline Program
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Pending Appointment Response */}
      {hasPendingAppointment && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="pt-6">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-blue-600" />
                <h3 className="text-lg font-semibold text-blue-900">
                  Team Appointment Pending Response
                </h3>
              </div>
              <p className="text-blue-800">
                You have been appointed as a {myTeamMembership?.role === "TEAM_LEADER" ? "Team Leader" : "Team Member"} for this audit. 
                Please accept or decline this appointment.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 items-start">
                <Button
                  onClick={() => handleRespond("ACCEPTED")}
                  disabled={responding}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {responding ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Accepting...
                    </>
                  ) : (
                    "Accept Appointment"
                  )}
                </Button>
                <div className="flex flex-col sm:flex-row gap-2 flex-1">
                  <Input
                    type="text"
                    placeholder="Reason (required if declining)"
                    value={declineReason}
                    onChange={e => setDeclineReason(e.target.value)}
                    disabled={responding}
                    className="flex-1"
                  />
                  <Button
                    variant="destructive"
                    onClick={() => handleRespond("DECLINED")}
                    disabled={responding || !declineReason.trim()}
                  >
                    {responding ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Declining...
                      </>
                    ) : (
                      "Decline Appointment"
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="details" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="details"><Target className="mr-2 h-4 w-4"/>Details</TabsTrigger>
          <TabsTrigger value="team"><Users className="mr-2 h-4 w-4"/>Team</TabsTrigger>
          <TabsTrigger value="schedule"><Calendar className="mr-2 h-4 w-4"/>Schedule</TabsTrigger>
        </TabsList>
        <TabsContent value="details" className="mt-6">
          <AuditDetailsForm 
            audit={audit}
            onSave={refreshData}
            canEdit={canEdit}
          />
        </TabsContent>
        <TabsContent value="team" className="mt-6">
          <TeamManagement 
            audit={audit}
            program={program}
            currentUser={currentUser}
            onUpdate={refreshData}
            canEdit={canEdit}
          />
        </TabsContent>
        <TabsContent value="schedule" className="mt-6">
          <DateScheduling 
            audit={audit}
            onUpdate={refreshData}
            canEdit={canEdit}
          />
        </TabsContent>
      </Tabs>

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
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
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
    </div>
  );
}
