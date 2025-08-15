"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";
import { useAuditProgramWithAudits } from "@/hooks/useAuditProgramWithAudits";
import { meetingService, MeetingAttendee } from "@/api/meetingService";
import { getMeetingRoute } from "@/utils/meetingRouting";

export type MeetingType = "PLANNING" | "OPENING" | "CLOSING" | "MANAGEMENT_REVIEW";

export const useMeetingCreation = () => {
  const router = useRouter();
  const { accessToken } = useAuthStore();

  const {
    programs,
    selectedProgram,
    selectedAudit,
    loading: programsLoading,
    error: programsError,
    setSelectedProgramId,
    setSelectedAuditId,
    refreshData,
    isTeamLeaderForSelectedAudit,
  } = useAuditProgramWithAudits();

  const [open, setOpen] = useState(false);
  const [selectedMeetingType, setSelectedMeetingType] = useState<MeetingType>("PLANNING");
  const [creatingMeeting, setCreatingMeeting] = useState(false);
  const [loadingAttendees, setLoadingAttendees] = useState(false);
  const [meetingAttendees, setMeetingAttendees] = useState<MeetingAttendee[]>([]);
  const [selectedAttendees, setSelectedAttendees] = useState<string[]>([]);
  const [eligibilityCheck, setEligibilityCheck] = useState<any>(null);
  const [loadingAvailableAudits, setLoadingAvailableAudits] = useState(false);

  // Management Review fields
  const [meetingStartTime, setMeetingStartTime] = useState("");
  const [meetingEndTime, setMeetingEndTime] = useState("");
  const [meetingVenue, setMeetingVenue] = useState("");

  const canCreateManagementReview = false; // Page can decide; keep simple here

  const openCreateModal = async () => {
    await refreshData();
    setOpen(true);
    setSelectedProgramId(null);
    setSelectedAuditId(null);
    setSelectedMeetingType("PLANNING");
    setEligibilityCheck(null);
    setMeetingAttendees([]);
    setSelectedAttendees([]);
  };

  const closeCreateModal = () => setOpen(false);

  const onProgramChange = async (programId: string) => {
    setSelectedProgramId(programId);
    setEligibilityCheck(null);
    setLoadingAvailableAudits(true);
    try {
      await refreshData();
    } catch (error) {
      console.error("Error refreshing program data:", error);
      toast.error("Failed to load program data. Please try again.");
    } finally {
      setLoadingAvailableAudits(false);
    }
  };

  const onMeetingTypeChange = (meetingType: MeetingType) => {
    setSelectedMeetingType(meetingType);
    setSelectedAuditId(null);
    setEligibilityCheck(null);
    setMeetingAttendees([]);
    setSelectedAttendees([]);
  };

  const fetchMeetingAttendees = async (auditId: string, meetingType: MeetingType) => {
    if (!accessToken) return;
    setLoadingAttendees(true);
    try {
      if (meetingType !== "OPENING" && meetingType !== "CLOSING") {
        const attendees = await meetingService.getMeetingAttendees(meetingType, auditId, accessToken);
        setMeetingAttendees(attendees);
        if (meetingType === "PLANNING") {
          setSelectedAttendees(attendees.map((a: any) => a.userId));
        } else {
          setSelectedAttendees([]);
        }
      } else {
        setMeetingAttendees([]);
        setSelectedAttendees([]);
      }
    } catch (error) {
      console.error("Error fetching meeting attendees:", error);
      toast.error("Failed to fetch meeting attendees");
      setMeetingAttendees([]);
      setSelectedAttendees([]);
    } finally {
      setLoadingAttendees(false);
    }
  };

  const onAuditChange = (auditId: string) => {
    setSelectedAuditId(auditId);
    if (auditId) {
      if (isTeamLeaderForSelectedAudit) {
        setEligibilityCheck({ canCreate: true, reason: "User is team leader for this audit", code: "ELIGIBLE" });
        if (selectedMeetingType !== "OPENING" && selectedMeetingType !== "CLOSING") {
          fetchMeetingAttendees(auditId, selectedMeetingType);
        }
      } else {
        setEligibilityCheck({ canCreate: false, reason: "Only team leaders can create meetings for this audit", code: "NOT_TEAM_LEADER" });
      }
    } else {
      setEligibilityCheck(null);
    }
  };

  const createMeeting = async () => {
    if (!selectedAudit || !eligibilityCheck?.canCreate) return;

    if (programsLoading) {
      toast.error("Please wait for audit data to load");
      return;
    }

    if (!selectedAudit.auditProgram) {
      toast.error("Audit program data not found. Please try selecting the program again.");
      return;
    }

    // Redirect path for opening/closing
    if (selectedMeetingType === "OPENING" || selectedMeetingType === "CLOSING") {
      const programId = selectedAudit.auditProgram.id;
      const auditId = selectedAudit.id;
      const route = selectedMeetingType === "OPENING"
        ? `/audits/${programId}/${auditId}/opening-meeting`
        : `/audits/${programId}/${auditId}/closing-meeting`;
      router.push(route);
      setOpen(false);
      return;
    }

    // Validate MR details
    if (selectedMeetingType === "MANAGEMENT_REVIEW") {
      if (!meetingStartTime || !meetingEndTime || !meetingVenue) {
        toast.error("Please fill in all Management Review meeting details (start time, end time, venue)");
        return;
      }
    }

    setCreatingMeeting(true);
    try {
      const scheduledAt = selectedMeetingType === "MANAGEMENT_REVIEW"
        ? new Date(`${selectedAudit?.managementReviewDate || new Date().toISOString().split("T")[0]}T${meetingStartTime}`).toISOString()
        : new Date().toISOString();

      const meetingData: any = {
        venue: selectedMeetingType === "MANAGEMENT_REVIEW" ? meetingVenue : "",
        notes: "",
        scheduledAt,
        attendance: !["OPENING", "CLOSING"].includes(selectedMeetingType)
          ? selectedAttendees.map((userId) => ({ userId, present: false, remarks: "" }))
          : [],
        customAgendas: [],
      };

      if (selectedMeetingType === "MANAGEMENT_REVIEW") {
        meetingData.meetingDate = selectedAudit?.managementReviewDate || new Date().toISOString().split("T")[0];
        meetingData.startTime = meetingStartTime;
        meetingData.endTime = meetingEndTime;
        meetingData.venue = meetingVenue;
      }

      const response = await fetch(`/api/meetings/create/${selectedMeetingType}/${selectedAudit.id}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(meetingData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to create meeting");
      }

      const data = await response.json();
      toast.success(`${selectedMeetingType} meeting created successfully!`);
      const meetingRoute = getMeetingRoute(data.data);
      router.push(meetingRoute);
      setOpen(false);
    } catch (error: any) {
      console.error("Error creating meeting:", error);
      toast.error(error.message || "Failed to create meeting");
    } finally {
      setCreatingMeeting(false);
    }
  };

  return {
    // modal
    open,
    openCreateModal,
    closeCreateModal,

    // program/audit
    programs,
    programsLoading,
    programsError,
    selectedProgram,
    selectedAudit,
    onProgramChange,
    onAuditChange,

    // meeting type
    selectedMeetingType,
    onMeetingTypeChange,

    // eligibility
    eligibilityCheck,
    isTeamLeaderForSelectedAudit,
    loadingAvailableAudits,

    // attendees
    loadingAttendees,
    meetingAttendees,
    selectedAttendees,
    setSelectedAttendees,

    // management review fields
    meetingStartTime,
    setMeetingStartTime,
    meetingEndTime,
    setMeetingEndTime,
    meetingVenue,
    setMeetingVenue,

    // action
    creatingMeeting,
    createMeeting,
  };
};

