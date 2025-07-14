"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, User, Play, CheckCircle, Users, FileText, Award, DoorOpen, DoorClosed, CheckCircle2 } from 'lucide-react';
import { ManagementReviewMeeting } from '@/types/managementReviewMeeting';
import { useState } from 'react';

interface MeetingHeaderProps {
  meeting: ManagementReviewMeeting;
  onStartMeeting?: () => void;
  onCompleteMeeting?: () => void;
  canManage?: boolean;
}

export function MeetingHeader({ 
  meeting, 
  onStartMeeting, 
  onCompleteMeeting, 
  canManage = false 
}: MeetingHeaderProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const getStatusBadge = (status: string) => {
    const statusConfig = {
      UPCOMING: { variant: 'secondary' as const, label: 'Upcoming' },
      ACTIVE: { variant: 'default' as const, label: 'Active' },
      COMPLETED: { variant: 'outline' as const, label: 'Completed' },
      CANCELLED: { variant: 'destructive' as const, label: 'Cancelled' }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.UPCOMING;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    }).format(new Date(date));
  };

  const formatTime = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(date));
  };

  // Modern, branded meeting type label and icon
  const getMeetingTypeLabel = (type: string) => {
    switch (type) {
      case 'OPENING':
        return { label: 'Opening Meeting', icon: <DoorOpen className="h-6 w-6 text-[#00A79D]" />, accent: 'bg-[#00A79D]/10 text-[#00A79D]' };
      case 'CLOSING':
        return { label: 'Closing Meeting', icon: <DoorClosed className="h-6 w-6 text-[#EF8201]" />, accent: 'bg-[#EF8201]/10 text-[#EF8201]' };
      case 'MANAGEMENT_REVIEW':
        return { label: 'Management Review Meeting', icon: <Award className="h-6 w-6 text-[#6C63FF]" />, accent: 'bg-[#6C63FF]/10 text-[#6C63FF]' };
      default:
        return { label: 'Planning Meeting', icon: <FileText className="h-6 w-6 text-gray-500" />, accent: 'bg-gray-100 text-gray-700' };
    }
  };
  const { label, icon, accent } = getMeetingTypeLabel((meeting as any).type);
  const isCompleted = meeting.status === 'COMPLETED';

  return (
    <div className="bg-white shadow-sm px-8 py-6 border-b border-gray-200 flex flex-col md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-4 mb-2">
        <span className={`rounded-full p-2 ${accent}`}>{icon}</span>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          {label}
        </h1>
        {isCompleted && (
          <Badge className="ml-2 bg-green-100 text-green-700 border-green-200 flex items-center gap-1">
            <CheckCircle2 className="h-4 w-4" /> Completed
          </Badge>
        )}
      </div>
      <div className="flex items-center gap-4 mt-2 md:mt-0">
        {/* Save and Complete Buttons */}
        {canManage && !isCompleted && (
          <>
            <Button
              variant="outline"
              className="border-[#00A79D] text-[#00A79D] hover:bg-[#00A79D]/10"
              onClick={onStartMeeting}
            >
              Start Meeting
            </Button>
            <Button
              className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white border-0 shadow-sm"
              onClick={onCompleteMeeting ? () => setShowConfirm(true) : undefined}
            >
              Complete Meeting
            </Button>
            {showConfirm && (
              <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/30">
                <div className="bg-white rounded-lg shadow-lg p-8 max-w-sm w-full flex flex-col items-center">
                  <CheckCircle2 className="h-10 w-10 text-[#00A79D] mb-2" />
                  <h2 className="text-lg font-semibold mb-2">Complete Meeting?</h2>
                  <p className="text-gray-600 mb-4 text-center">Are you sure you want to mark this meeting as completed? This will save all changes and lock further editing.</p>
                  <div className="flex gap-4">
                    <Button
                      className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
                      onClick={() => { setShowConfirm(false); onCompleteMeeting && onCompleteMeeting(); }}
                    >
                      Yes, Complete
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setShowConfirm(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
} 