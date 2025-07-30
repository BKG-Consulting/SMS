"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useAuditStore } from "@/store/auditStore";
import { useAuthStore } from "@/store/authStore";
import UnifiedMeetingManager from "@/components/meetings/UnifiedMeetingManager";

export default function MeetingPage() {
  const router = useRouter();
  const params = useParams();
  const { currentAudit, currentProgram } = useAuditStore();
  const { user, accessToken } = useAuthStore();
  
  const [meeting, setMeeting] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Extract params
  const auditId = Array.isArray(params.auditId) ? params.auditId[0] : params.auditId;
  const programId = Array.isArray(params.programId) ? params.programId[0] : params.programId;
  const meetingId = Array.isArray(params.meetingId) ? params.meetingId[0] : params.meetingId;

  // Check if current user is team leader
  const isTeamLeader = currentAudit?.teamMembers?.find(
    (tm: any) => tm.userId === user?.id && tm.role === 'TEAM_LEADER'
  ) !== undefined;

  // Load meeting data
  const loadMeeting = async () => {
    if (!meetingId || !accessToken) return;
    
    setLoading(true);
    try {
      const response = await fetch(`/api/audits/${auditId}/meetings/${meetingId}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to load meeting');
      }

      const data = await response.json();
      setMeeting(data.data);
    } catch (error) {
      console.error("Failed to load meeting:", error);
      setError("Failed to load meeting data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (meetingId && accessToken) {
      loadMeeting();
    }
  }, [meetingId, accessToken]);

  // Redirect if no audit context
  useEffect(() => {
    if (!currentAudit || currentAudit.id !== auditId) {
      router.push(`/audits/${programId}`);
    }
  }, [currentAudit, auditId, programId, router]);

  if (!currentAudit || !currentProgram || currentAudit.id !== auditId) {
    return (
      <div className="max-w-xl mx-auto mt-20">
        <Card>
          <CardHeader>
            <CardTitle>Loading Audit Context...</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Retrieving audit details. Please wait or return to the audits list.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
        <span className="ml-2">Loading meeting...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto mt-20">
        <Card>
          <CardHeader>
            <CardTitle>Error Loading Meeting</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-red-600">{error}</p>
            <Button 
              onClick={() => router.back()} 
              className="mt-4"
              variant="outline"
            >
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!meeting) {
    return (
      <div className="max-w-xl mx-auto mt-20">
        <Card>
          <CardHeader>
            <CardTitle>Meeting Not Found</CardTitle>
          </CardHeader>
          <CardContent>
            <p>The requested meeting could not be found.</p>
            <Button 
              onClick={() => router.back()} 
              className="mt-4"
              variant="outline"
            >
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 space-y-6">
      {/* Header with navigation */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.back()}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {meeting.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {currentProgram.title} - Audit #{currentAudit.auditNo}
          </p>
        </div>
      </div>

      {/* Unified Meeting Manager */}
      <UnifiedMeetingManager
        meetingId={meetingId || ''}
        auditId={auditId || ''}
        programId={programId || ''}
        meeting={meeting}
        isTeamLeader={isTeamLeader}
        onMeetingUpdate={setMeeting}
      />
    </div>
  );
} 