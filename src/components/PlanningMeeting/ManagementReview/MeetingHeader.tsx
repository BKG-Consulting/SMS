"use client";

import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, User, Play, CheckCircle } from 'lucide-react';
import { ManagementReviewMeeting } from '@/types/managementReviewMeeting';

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

  return (
    <div className="bg-white shadow-sm px-8 py-6 flex flex-col md:flex-row md:items-center md:justify-between border-b">
      <div className="flex-1">
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-2xl font-bold text-gray-900">Management Review Meeting</h1>
          {getStatusBadge(meeting.status)}
        </div>
        
        <div className="flex flex-wrap gap-4 text-sm text-gray-600">
          <div className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            <span>{formatDate(meeting.scheduledAt)}</span>
          </div>
          
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            <span>{formatTime(meeting.scheduledAt)}</span>
          </div>
          
          {meeting.audit && (
            <div className="flex items-center gap-1">
              <User className="h-4 w-4" />
              <span>Audit #{meeting.audit.auditNo}</span>
            </div>
          )}
        </div>
        
        {meeting.audit?.auditProgram && (
          <p className="text-gray-500 mt-1">
            Program: {meeting.audit.auditProgram.title}
          </p>
        )}
      </div>
      
      {canManage && (
        <div className="mt-4 md:mt-0 flex gap-2">
          {meeting.status === 'UPCOMING' && (
            <Button onClick={onStartMeeting} className="flex items-center gap-2">
              <Play className="h-4 w-4" />
              Start Meeting
            </Button>
          )}
          
          {meeting.status === 'ACTIVE' && (
            <Button onClick={onCompleteMeeting} variant="outline" className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4" />
              Complete Meeting
            </Button>
          )}
        </div>
      )}
    </div>
  );
} 