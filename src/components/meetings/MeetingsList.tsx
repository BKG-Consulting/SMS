"use client";

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, MapPin, User, Eye, Edit } from "lucide-react";

interface Meeting {
  id: string;
  type: 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW';
  status: 'UPCOMING' | 'ACTIVE' | 'COMPLETED';
  scheduledAt: string;
  notes?: string;
  venue?: string;
  audit?: {
    id: string;
    auditNo: number;
    type: string;
    auditProgram?: {
      id: string;
      title: string;
    };
  };
  createdBy?: {
    id: string;
    firstName: string;
    lastName: string;
  };
  attendances?: Array<{
    id: string;
    meetingId: string;
    userId: string;
    present: boolean;
    remarks?: string;
    createdAt: string;
    updatedAt: string;
    user?: {
      id: string;
      firstName: string;
      lastName: string;
    };
  }>;
  userRole?: string;
  isTeamLeader?: boolean;
  isTeamMember?: boolean;
}

interface MeetingsListProps {
  meetings: Meeting[];
  loading: boolean;
  canUpdateMeetings: boolean;
  onViewMeeting: (meeting: Meeting) => void;
}

export default function MeetingsList({ 
  meetings, 
  loading, 
  canUpdateMeetings, 
  onViewMeeting 
}: MeetingsListProps) {
  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'UPCOMING': return 'secondary';
      case 'ACTIVE': return 'default';
      case 'COMPLETED': return 'secondary';
      default: return 'secondary';
    }
  };

  const getTypeBadgeVariant = (type: string) => {
    switch (type) {
      case 'PLANNING': return 'outline';
      case 'OPENING': return 'default';
      case 'CLOSING': return 'secondary';
      case 'MANAGEMENT_REVIEW': return 'destructive';
      default: return 'outline';
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Meetings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <Clock className="h-6 w-6 animate-spin text-gray-400" />
            <span className="ml-2 text-gray-600">Loading meetings...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (meetings.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Meetings</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8">
            <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No meetings found</h3>
            <p className="text-gray-600">Try adjusting your filters or create a new meeting.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Meetings</CardTitle>
        <CardDescription>
          {meetings.length} meeting{meetings.length !== 1 ? 's' : ''} found
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {meetings.map((meeting) => (
            <div key={meeting.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="font-medium">
                    {meeting.type.replace('_', ' ')} Meeting
                    {meeting.audit && ` - Audit #${meeting.audit.auditNo}`}
                  </h3>
                  <Badge variant={getTypeBadgeVariant(meeting.type)}>
                    {meeting.type.replace('_', ' ')}
                  </Badge>
                  <Badge variant={getStatusBadgeVariant(meeting.status)}>
                    {meeting.status}
                  </Badge>
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    {new Date(meeting.scheduledAt).toLocaleDateString()}
                  </div>
                  {meeting.venue && (
                    <div className="flex items-center gap-1">
                      <MapPin className="h-4 w-4" />
                      {meeting.venue}
                    </div>
                  )}
                  <div className="flex items-center gap-1">
                    <User className="h-4 w-4" />
                    {meeting.createdBy?.firstName} {meeting.createdBy?.lastName}
                  </div>
                  {meeting.audit && (
                    <div className="text-blue-600">
                      Audit #{meeting.audit.auditNo}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onViewMeeting(meeting)}
                >
                  <Eye className="h-4 w-4 mr-1" />
                  View
                </Button>
                {canUpdateMeetings && meeting.status !== 'COMPLETED' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onViewMeeting(meeting)}
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
} 