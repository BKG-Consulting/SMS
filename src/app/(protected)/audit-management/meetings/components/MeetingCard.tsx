"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Eye, Play, CheckCircle, AlertCircle, FileText, Mail } from "lucide-react";
import Link from "next/link";
import { Meeting } from "../hooks/useMeetings";
import { getMeetingRoute } from "@/utils/meetingRouting";
import { toast } from "sonner";

interface MeetingCardProps {
  meeting: Meeting;
  existingMeetings: Record<string, string[]>;
  onSendInvitations?: (meetingId: string) => Promise<void>;
  accessToken?: string;
}

export function MeetingCard({ 
  meeting, 
  existingMeetings, 
  onSendInvitations,
  accessToken 
}: MeetingCardProps) {
  const getMeetingTypeIcon = (type: string) => {
    switch (type) {
      case 'PLANNING':
        return <Calendar className="h-5 w-5 text-blue-600" />;
      case 'OPENING':
        return <Play className="h-5 w-5 text-green-600" />;
      case 'CLOSING':
        return <CheckCircle className="h-5 w-5 text-purple-600" />;
      case 'MANAGEMENT_REVIEW':
        return <AlertCircle className="h-5 w-5 text-orange-600" />;
      default:
        return <Calendar className="h-5 w-5 text-gray-600" />;
    }
  };

  const getMeetingTypeBadge = (type: string) => {
    const colors = {
      PLANNING: 'bg-blue-100 text-blue-800 border-blue-200',
      OPENING: 'bg-green-100 text-green-800 border-green-200',
      CLOSING: 'bg-purple-100 text-purple-800 border-purple-200',
      MANAGEMENT_REVIEW: 'bg-orange-100 text-orange-800 border-orange-200'
    };

    return (
      <Badge className={colors[type as keyof typeof colors] || 'bg-gray-100 text-gray-800 border-gray-200'}>
        {type.replace('_', ' ')}
      </Badge>
    );
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      UPCOMING: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      ACTIVE: 'bg-blue-100 text-blue-800 border-blue-200',
      COMPLETED: 'bg-green-100 text-green-800 border-green-200'
    };

    return (
      <Badge className={colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800 border-gray-200'}>
        {status}
      </Badge>
    );
  };

  const formatMeetingDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleSendInvitations = async () => {
    if (!onSendInvitations) return;
    
    try {
      await onSendInvitations(meeting.id);
    } catch (error: any) {
      console.error('Error sending invitations:', error);
      toast.error(error.message || 'Failed to send invitations');
    }
  };

  return (
    <Card className="hover:shadow-lg transition-shadow flex flex-col h-full">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              {getMeetingTypeIcon(meeting.type)}
              <CardTitle className="text-lg">
                {meeting.type.replace('_', ' ')} Meeting
              </CardTitle>
            </div>
            <div className="flex items-center gap-2">
              {getMeetingTypeBadge(meeting.type)}
              {getStatusBadge(meeting.status)}
              {meeting.isTeamLeader && (
                <Badge variant="outline" className="text-blue-600 border-blue-200">
                  Team Leader
                </Badge>
              )}
              {meeting.isTeamLeader && meeting.status === 'UPCOMING' && meeting.attendances.length === 0 && (
                <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50">
                  Needs Setup
                </Badge>
              )}
            </div>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="flex-1 flex flex-col">
        <CardDescription className="mb-4">
          <div className="font-medium text-gray-900">
            {meeting.audit.auditProgram.title}
          </div>
          <div className="text-sm text-gray-600 mt-1">
            Audit #{meeting.audit.auditNo} • {meeting.audit.type.replace('_', ' ')}
          </div>
          
          {/* Enhanced audit context */}
          <div className="mt-3 p-3 bg-gray-50 rounded-lg">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-gray-500">Program:</span>
                <div className="font-medium text-gray-900 truncate">
                  {meeting.audit.auditProgram.title}
                </div>
              </div>
              <div>
                <span className="text-gray-500">Audit Type:</span>
                <div className="font-medium text-gray-900">
                  {meeting.audit.type.replace('_', ' ')}
                </div>
              </div>
            </div>
            
            {/* Show existing meetings for this audit */}
            {existingMeetings[meeting.audit.id] && existingMeetings[meeting.audit.id].length > 1 && (
              <div className="mt-2 pt-2 border-t border-gray-200">
                <div className="text-xs text-gray-500 mb-1">Other meetings for this audit:</div>
                <div className="flex flex-wrap gap-1">
                  {existingMeetings[meeting.audit.id]
                    .filter(type => type !== meeting.type)
                    .map((type) => (
                      <Badge 
                        key={type} 
                        variant="outline" 
                        className="text-xs bg-gray-100 text-gray-600 border-gray-200"
                      >
                        {type.replace('_', ' ')}
                      </Badge>
                    ))}
                </div>
              </div>
            )}
          </div>
        </CardDescription>
        
        <div className="space-y-3 flex-1">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Scheduled:</span>
            <span className="font-medium">{formatMeetingDate(meeting.scheduledAt)}</span>
          </div>
          
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Created by:</span>
            <span className="font-medium">
              {meeting.createdBy.firstName} {meeting.createdBy.lastName}
            </span>
          </div>
          
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Attendees:</span>
            <span className="font-medium">{meeting.attendances.length}</span>
          </div>
          
          {meeting.isTeamLeader && meeting.status === 'UPCOMING' && meeting.attendances.length === 0 && (
            <div className="mt-3 p-2 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-xs text-blue-700">
                📝 Click "Manage" to record attendance and add agenda items
              </p>
            </div>
          )}
          
          {/* Quick action to view audit details */}
          <div className="mt-3 pt-3 border-t border-gray-200">
            <Link href={`/audit-management/audits/${meeting.audit.id}`}>
              <Button 
                variant="ghost" 
                size="sm" 
                className="w-full text-xs text-gray-600 hover:text-gray-900"
              >
                <FileText className="h-3 w-3 mr-1" />
                View Audit Details
              </Button>
            </Link>
          </div>
        </div>
        
        {/* Action Buttons - Fixed at bottom */}
        <div className="mt-3 pt-3 border-t border-gray-200">
          <div className="flex items-center gap-2">
            {/* Send Invitations Button - Only for Management Review */}
            {meeting.isTeamLeader && meeting.type === 'MANAGEMENT_REVIEW' && (
              <Button
                onClick={handleSendInvitations}
                variant="outline"
                size="sm"
                className="flex-1 bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
              >
                <Mail className="h-4 w-4 mr-1" />
                Send Invites
              </Button>
            )}
            
            {/* Manage/View Button */}
            <Link href={getMeetingRoute(meeting)} className="flex-1">
              <Button 
                variant={meeting.isTeamLeader ? "default" : "outline"} 
                size="sm"
                className={`w-full ${meeting.isTeamLeader ? "bg-blue-600 hover:bg-blue-700 text-white" : "hover:bg-gray-50"}`}
              >
                <Eye className="h-4 w-4 mr-1" />
                {meeting.isTeamLeader ? "Manage" : "View"}
              </Button>
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
} 