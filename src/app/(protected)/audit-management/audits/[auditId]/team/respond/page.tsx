"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  Users, 
  Calendar,
  AlertCircle,
  UserCheck,
  UserX
} from "lucide-react";
import { toast } from "sonner";
import { auditProgramService } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import { roleCheck } from "@/utils/roleUtils";

export default function TeamResponsePage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const [audit, setAudit] = useState<any>(null);
  const [program, setProgram] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [responding, setResponding] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [userAppointment, setUserAppointment] = useState<any>(null);
  const [hasResponded, setHasResponded] = useState(false);
  const [responseStatus, setResponseStatus] = useState<'ACCEPTED' | 'DECLINED' | null>(null);

  const auditId = params.auditId as string;

  useEffect(() => {
    if (auditId) {
      fetchAuditDetails();
    }
  }, [auditId]);

  const fetchAuditDetails = async () => {
    try {
      setLoading(true);
      const response = await auditProgramService.getAuditById(auditId);
      const auditData = response.audit;
      setAudit(auditData);

      // Get program details
      const programResponse = await auditProgramService.getAuditProgramById(auditData.auditProgramId);
      setProgram(programResponse.auditProgram);

      // Find user's appointment
      const userAppt = auditData.teamMembers?.find((tm: any) => tm.user.id === user?.id);
      setUserAppointment(userAppt);

      if (!userAppt) {
        toast.error("You don't have a pending appointment for this audit");
        router.push("/audit-management");
        return;
      }

      if (userAppt.status !== 'PENDING') {
        setHasResponded(true);
        setResponseStatus(userAppt.status as 'ACCEPTED' | 'DECLINED');
        toast.info("You have already responded to this appointment");
      }
    } catch (error) {
      console.error('Error fetching audit details:', error);
      toast.error('Failed to fetch audit details');
      router.push("/audit-management");
    } finally {
      setLoading(false);
    }
  };

  const handleResponse = async (status: 'ACCEPTED' | 'DECLINED') => {
    if (status === 'DECLINED' && !declineReason.trim()) {
      toast.error('Please provide a reason for declining');
      return;
    }

    try {
      setResponding(true);
      await auditProgramService.respondToTeamAppointment(
        auditId,
        user!.id,
        status,
        status === 'DECLINED' ? declineReason : undefined
      );

      setHasResponded(true);
      setResponseStatus(status);
      toast.success(`Appointment ${status.toLowerCase()} successfully`);
      
      // Redirect to audit management dashboard
      setTimeout(() => {
        router.push("/audit-management");
      }, 1500);
    } catch (error) {
      console.error('Error responding to appointment:', error);
      toast.error('Failed to respond to appointment');
    } finally {
      setResponding(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
            <div className="h-96 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!audit || !program || !userAppointment) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto text-center py-12">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Invalid Appointment</h2>
          <p className="text-gray-600 mb-6">You don't have a valid appointment for this audit.</p>
          <Button onClick={() => router.push("/audit-management")}>
            Back to Audit Management
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Team Appointment Response</h1>
          <p className="text-gray-600">
            Respond to your audit team appointment invitation
          </p>
        </div>

        {/* Audit Program Info */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              {program.title}
            </CardTitle>
            <CardDescription>
              Audit Program • {program.status}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="prose max-w-none">
              <div dangerouslySetInnerHTML={{ __html: program.objectives }} />
            </div>
          </CardContent>
        </Card>

        {/* Audit Details */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Audit #{audit.auditNo} - {audit.type.replace(/_/g, ' ')}
            </CardTitle>
            <CardDescription>
              You have been appointed as: <Badge variant="outline">{userAppointment.role.replace(/_/g, ' ')}</Badge>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Audit Dates</h4>
                <div className="space-y-1 text-sm text-gray-600">
                  <div>From: {formatDate(audit.auditDateFrom)}</div>
                  <div>To: {formatDate(audit.auditDateTo)}</div>
                </div>
              </div>
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Scope</h4>
                <div className="space-y-1">
                  {audit.scope.map((dept: string, index: number) => (
                    <Badge key={index} variant="secondary" className="mr-1 mb-1">
                      {dept}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-6">
              <h4 className="font-medium text-gray-900 mb-2">Objectives</h4>
              <div className="prose max-w-none text-sm">
                {audit.objectives.map((objective: string, index: number) => (
                  <div key={index} dangerouslySetInnerHTML={{ __html: objective }} />
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Response Section - Show different content based on response status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {hasResponded ? (
                responseStatus === 'ACCEPTED' ? (
                  <UserCheck className="h-5 w-5 text-green-600" />
                ) : (
                  <UserX className="h-5 w-5 text-red-600" />
                )
              ) : (
                <Clock className="h-5 w-5" />
              )}
              {hasResponded 
                ? `Appointment ${responseStatus === 'ACCEPTED' ? 'Accepted' : 'Declined'}`
                : 'Respond to Appointment'
              }
            </CardTitle>
            <CardDescription>
              {hasResponded 
                ? `You have ${responseStatus === 'ACCEPTED' ? 'accepted' : 'declined'} this team appointment invitation`
                : 'Please accept or decline this team appointment invitation'
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!hasResponded ? (
              <div className="space-y-6">
                {/* Action Buttons - Prominent Position */}
                <div className="flex items-center gap-4 mb-6">
                  <Button
                    size="lg"
                    className="bg-green-600 hover:bg-green-700 flex-1"
                    onClick={() => handleResponse('ACCEPTED')}
                    disabled={responding}
                  >
                    <UserCheck className="h-5 w-5 mr-2" />
                    {responding ? 'Accepting...' : 'Accept Appointment'}
                  </Button>
                  
                  <Button
                    size="lg"
                    variant="destructive"
                    className="flex-1"
                    onClick={() => handleResponse('DECLINED')}
                    disabled={responding}
                  >
                    <UserX className="h-5 w-5 mr-2" />
                    {responding ? 'Declining...' : 'Decline Appointment'}
                  </Button>
                </div>

                {/* Decline Reason Input - Only show when declining */}
                {declineReason || (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Reason for Declining (required if declining)
                    </label>
                    <Textarea
                      placeholder="Please provide a reason for declining the appointment..."
                      value={declineReason}
                      onChange={(e) => setDeclineReason(e.target.value)}
                      rows={3}
                      className="w-full"
                    />
                  </div>
                )}

                {/* Status Info */}
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                    <div className="text-sm text-blue-800">
                      <p className="font-medium mb-1">Important Information:</p>
                      <ul className="space-y-1">
                        <li>• Your response will be immediately sent to the Management Representative</li>
                        <li>• If you accept, you'll be notified about the next steps</li>
                        <li>• If you decline, please provide a clear reason</li>
                        <li>• You can only respond once to this appointment</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className={`inline-flex items-center justify-center w-16 h-16 rounded-full mb-4 ${
                  responseStatus === 'ACCEPTED' ? 'bg-green-100' : 'bg-red-100'
                }`}>
                  {responseStatus === 'ACCEPTED' ? (
                    <UserCheck className="h-8 w-8 text-green-600" />
                  ) : (
                    <UserX className="h-8 w-8 text-red-600" />
                  )}
                </div>
                <h3 className={`text-lg font-semibold mb-2 ${
                  responseStatus === 'ACCEPTED' ? 'text-green-800' : 'text-red-800'
                }`}>
                  Appointment {responseStatus === 'ACCEPTED' ? 'Accepted' : 'Declined'}
                </h3>
                <p className="text-gray-600 mb-4">
                  {responseStatus === 'ACCEPTED' 
                    ? 'You have successfully accepted this team appointment. You will be notified about the next steps.'
                    : 'You have declined this team appointment. The Management Representative has been notified.'
                  }
                </p>
                <Button onClick={() => router.push("/audit-management")}>
                  Back to Audit Management
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 