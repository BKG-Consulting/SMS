"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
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
  UserX,
  ArrowLeft
} from "lucide-react";
import { toast } from "sonner";
import { auditProgramService } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import Link from "next/link";

export default function TeamResponsePage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const [audit, setAudit] = useState<any>(null);
  const [program, setProgram] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [declining, setDeclining] = useState(false);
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

  const handleAccept = async () => {
    try {
      setAccepting(true);
      await auditProgramService.respondToTeamAppointment(
        auditId,
        user!.id,
        'ACCEPTED'
      );

      setHasResponded(true);
      setResponseStatus('ACCEPTED');
      toast.success("Appointment accepted successfully");
      
      // Redirect to audit management dashboard
      setTimeout(() => {
        router.push("/audit-management");
      }, 1500);
    } catch (error) {
      console.error('Error accepting appointment:', error);
      toast.error('Failed to accept appointment');
    } finally {
      setAccepting(false);
    }
  };

  const handleDecline = async () => {
    if (!declineReason.trim()) {
      toast.error('Please provide a reason for declining');
      return;
    }

    try {
      setDeclining(true);
      await auditProgramService.respondToTeamAppointment(
        auditId,
        user!.id,
        'DECLINED',
        declineReason
      );

      setHasResponded(true);
      setResponseStatus('DECLINED');
      toast.success("Appointment declined successfully");
      
      // Redirect to audit management dashboard
      setTimeout(() => {
        router.push("/audit-management");
      }, 1500);
    } catch (error) {
      console.error('Error declining appointment:', error);
      toast.error('Failed to decline appointment');
    } finally {
      setDeclining(false);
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
        <div className="mb-6">
          <Link 
            href="/audit-management"
            className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Audit Management
          </Link>
          
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Team Appointment Response</h1>
          <p className="text-gray-600">
            Audit #{audit.auditNo} - {audit.type.replace(/_/g, ' ')} | {program.title}
          </p>
        </div>

        {/* Action Buttons - Prominent Position at Top */}
        {!hasResponded && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Your Response Required</h2>
                <p className="text-sm text-gray-600">
                  You have been appointed as: <Badge variant="outline">{userAppointment.role.replace(/_/g, ' ')}</Badge>
                </p>
              </div>
              <div className="flex items-center gap-3">
                  <Button
                    size="lg"
                  className="bg-green-600 hover:bg-green-700"
                  onClick={handleAccept}
                  disabled={accepting || declining}
                  >
                    <UserCheck className="h-5 w-5 mr-2" />
                  {accepting ? 'Accepting...' : 'Accept'}
                  </Button>
                  
                  <Button
                    size="lg"
                    variant="destructive"
                  onClick={handleDecline}
                  disabled={accepting || declining}
                  >
                    <UserX className="h-5 w-5 mr-2" />
                  {declining ? 'Declining...' : 'Decline'}
                  </Button>
              </div>
                </div>

            {/* Decline Reason Input */}
            <div className="border-t pt-4">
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
          </div>
        )}

        {/* Response Status - If already responded */}
        {hasResponded && (
          <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6">
            <div className="text-center">
              <div className={`inline-flex items-center justify-center w-12 h-12 rounded-full mb-3 ${
                responseStatus === 'ACCEPTED' ? 'bg-green-100' : 'bg-red-100'
              }`}>
                {responseStatus === 'ACCEPTED' ? (
                  <UserCheck className="h-6 w-6 text-green-600" />
                ) : (
                  <UserX className="h-6 w-6 text-red-600" />
                )}
              </div>
              <h3 className={`text-lg font-semibold mb-1 ${
                responseStatus === 'ACCEPTED' ? 'text-green-800' : 'text-red-800'
              }`}>
                Appointment {responseStatus === 'ACCEPTED' ? 'Accepted' : 'Declined'}
              </h3>
              <p className="text-sm text-gray-600">
                {responseStatus === 'ACCEPTED' 
                  ? 'You have successfully accepted this team appointment.'
                  : 'You have declined this team appointment.'
                }
              </p>
            </div>
          </div>
        )}

        {/* Audit Information Table */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Audit Information</h2>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <tbody className="divide-y divide-gray-200">
                <tr>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900 w-1/3">Audit Program</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{program.title}</td>
                </tr>
                <tr>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">Audit Number</td>
                  <td className="px-6 py-4 text-sm text-gray-600">#{audit.auditNo}</td>
                </tr>
                <tr>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">Audit Type</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{audit.type.replace(/_/g, ' ')}</td>
                </tr>
                <tr>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">Your Role</td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    <Badge variant="outline">{userAppointment.role.replace(/_/g, ' ')}</Badge>
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">Audit Dates</td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {formatDate(audit.auditDateFrom)} - {formatDate(audit.auditDateTo)}
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">Scope</td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {audit.scope.map((dept: string, index: number) => (
                      <Badge key={index} variant="secondary" className="mr-1 mb-1">
                        {dept}
                      </Badge>
                    ))}
                  </td>
                </tr>
                <tr>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">Status</td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    <Badge variant={program.status === 'APPROVED' ? 'default' : 'secondary'}>
                      {program.status}
                    </Badge>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Objectives */}
        {audit.objectives && audit.objectives.length > 0 && (
          <div className="bg-white border border-gray-200 rounded-lg mt-6">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Audit Objectives</h2>
            </div>
            <div className="p-6">
              <div className="space-y-3">
                {audit.objectives.map((objective: string, index: number) => (
                  <div key={index} className="text-sm text-gray-700">
                    <div dangerouslySetInnerHTML={{ __html: objective }} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Important Information */}
        {!hasResponded && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-6">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                    <div className="text-sm text-blue-800">
                <p className="font-medium mb-2">Important Information:</p>
                      <ul className="space-y-1">
                        <li>• Your response will be immediately sent to the Management Representative</li>
                        <li>• If you accept, you'll be notified about the next steps</li>
                        <li>• If you decline, please provide a clear reason</li>
                        <li>• You can only respond once to this appointment</li>
                      </ul>
                    </div>
                  </div>
              </div>
            )}
      </div>
    </div>
  );
} 