"use client";

import { useState, useEffect } from "react";
import { useAuthStore } from "@/store/authStore";

export interface Meeting {
  id: string;
  type: "PLANNING" | "OPENING" | "CLOSING" | "MANAGEMENT_REVIEW";
  status: "UPCOMING" | "ACTIVE" | "COMPLETED";
  scheduledAt: string;
  notes?: string;
  venue?: string;
  audit: {
    id: string;
    auditNo: number;
    type: string;
    auditProgram: {
      id: string;
      title: string;
    };
  };
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
  };
  attendances: Array<{
    id: string;
    userId: string;
    present: boolean;
    user: {
      firstName: string;
      lastName: string;
    };
  }>;
  userRole: string;
  isTeamLeader: boolean;
  isTeamMember: boolean;
}

export interface MeetingStats {
  total: number;
  byType: {
    PLANNING: number;
    OPENING: number;
    CLOSING: number;
    MANAGEMENT_REVIEW: number;
  };
  byStatus: {
    UPCOMING: number;
    ACTIVE: number;
    COMPLETED: number;
  };
  upcoming: number;
  today: number;
  thisWeek: number;
}

export const useMeetings = () => {
  const { accessToken } = useAuthStore();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [stats, setStats] = useState<MeetingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [existingMeetings, setExistingMeetings] = useState<Record<string, string[]>>({});

  const fetchMeetings = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/meetings", {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch meetings");
      }

      const data = await response.json();
      setMeetings(data.data?.meetings || []);
      setTimeout(() => buildExistingMeetingsMap(data.data?.meetings || []), 100);
    } catch (error) {
      console.error("Error fetching meetings:", error);
      setMeetings([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch("/api/meetings/stats", {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to fetch meeting stats");
      }

      const data = await response.json();
      setStats(data.data);
    } catch (error) {
      console.error("Error fetching meeting stats:", error);
      setStats({
        total: 0,
        byType: { PLANNING: 0, OPENING: 0, CLOSING: 0, MANAGEMENT_REVIEW: 0 },
        byStatus: { UPCOMING: 0, ACTIVE: 0, COMPLETED: 0 },
        upcoming: 0,
        today: 0,
        thisWeek: 0,
      });
    }
  };

  const buildExistingMeetingsMap = (meetingsList: Meeting[]) => {
    const existingMap: Record<string, string[]> = {};
    meetingsList.forEach((meeting) => {
      if (!existingMap[meeting.audit.id]) {
        existingMap[meeting.audit.id] = [];
      }
      existingMap[meeting.audit.id].push(meeting.type);
    });
    setExistingMeetings(existingMap);
  };

  useEffect(() => {
    if (accessToken) {
      fetchMeetings();
      fetchStats();
    } else {
      setLoading(false);
    }
  }, [accessToken]);

  return {
    meetings,
    stats,
    loading,
    existingMeetings,
    fetchMeetings,
    fetchStats,
  };
}; 