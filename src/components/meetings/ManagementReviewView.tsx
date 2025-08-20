"use client";
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, User, FileText, CheckCircle, XCircle } from "lucide-react";

interface ManagementReviewMinute {
  id: string;
  title: string;
  order: number;
  notes: string;
}

interface ManagementReviewViewProps {
  meeting: {
    id: string;
    auditId: string;
    scheduledAt: string;
    createdById: string;
    notes?: string;
    status: string;
    createdAt: string;
    audit: {
      id: string;
      auditNo: number;
      type: string;
      auditProgram: {
        id: string;
        title: string;
        status: string;
      };
    };
    createdBy: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
    attendances: Array<{
      id: string;
      userId: string;
      present: boolean;
      remarks?: string;
      user: {
        id: string;
        firstName: string;
        lastName: string;
        email: string;
      };
    }>;
    minutes?: ManagementReviewMinute[];
  };
  tenantName: string;
}

export default function ManagementReviewView({ meeting, tenantName }: ManagementReviewViewProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'UPCOMING':
        return 'bg-blue-100 text-blue-800';
      case 'ACTIVE':
        return 'bg-green-100 text-green-800';
      case 'COMPLETED':
        return 'bg-gray-100 text-gray-800';
      case 'CANCELLED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const presentAttendees = meeting.attendances.filter(a => a.present);
  const absentAttendees = meeting.attendances.filter(a => !a.present);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Management Review Meeting</h1>
          <p className="text-gray-600 mt-2">
            {meeting.audit.auditProgram.title} - Audit #{meeting.audit.auditNo}
          </p>
        </div>
        <Badge className={getStatusColor(meeting.status)}>
          {meeting.status}
        </Badge>
      </div>

      {/* Meeting Details */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Meeting Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-600">Date:</span>
              <span className="font-medium">{formatDate(meeting.scheduledAt)}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-600">Time:</span>
              <span className="font-medium">{formatTime(meeting.scheduledAt)}</span>
            </div>
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-600">Created by:</span>
              <span className="font-medium">
                {meeting.createdBy.firstName} {meeting.createdBy.lastName}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-gray-500" />
              <span className="text-sm text-gray-600">Created on:</span>
              <span className="font-medium">{formatDate(meeting.createdAt)}</span>
            </div>
          </div>
          
          {meeting.notes && (
            <div className="mt-4">
              <h4 className="font-medium text-gray-900 mb-2">Notes:</h4>
              <p className="text-gray-700 bg-gray-50 p-3 rounded-md">{meeting.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Attendance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Attendance ({meeting.attendances.length} participants)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Present */}
            <div>
              <h4 className="font-medium text-green-700 mb-3 flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                Present ({presentAttendees.length})
              </h4>
              <div className="space-y-2">
                {presentAttendees.map((attendance) => (
                  <div key={attendance.id} className="flex items-center justify-between p-2 bg-green-50 rounded-md">
                    <div>
                      <p className="font-medium">
                        {attendance.user.firstName} {attendance.user.lastName}
                      </p>
                      <p className="text-sm text-gray-600">{attendance.user.email}</p>
                    </div>
                    {attendance.remarks && (
                      <span className="text-xs text-gray-500">{attendance.remarks}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Absent */}
            <div>
              <h4 className="font-medium text-red-700 mb-3 flex items-center gap-2">
                <XCircle className="h-4 w-4" />
                Absent ({absentAttendees.length})
              </h4>
              <div className="space-y-2">
                {absentAttendees.map((attendance) => (
                  <div key={attendance.id} className="flex items-center justify-between p-2 bg-red-50 rounded-md">
                    <div>
                      <p className="font-medium">
                        {attendance.user.firstName} {attendance.user.lastName}
                      </p>
                      <p className="text-sm text-gray-600">{attendance.user.email}</p>
                    </div>
                    {attendance.remarks && (
                      <span className="text-xs text-gray-500">{attendance.remarks}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Minutes */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Meeting Minutes ({meeting.minutes?.length || 0} items)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {meeting.minutes?.map((minute) => (
              <div key={minute.id} className="border rounded-lg p-4">
                <div className="flex items-start gap-3 mb-3">
                  <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                    {minute.order}
                  </div>
                  <h4 className="font-semibold text-gray-900">{minute.title}</h4>
                </div>
                {minute.notes && (
                  <div className="ml-9">
                    <div 
                      className="text-gray-700 prose prose-sm max-w-none"
                      dangerouslySetInnerHTML={{ __html: minute.notes }}
                    />
                  </div>
                )}
              </div>
            ))}
            {(!meeting.minutes || meeting.minutes.length === 0) && (
              <div className="text-center py-8 text-gray-500">
                <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No minutes recorded yet</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex justify-end gap-3">
        <Button variant="outline" onClick={() => window.history.back()}>
          Go Back
        </Button>
        <Button onClick={() => window.open(`/meetings/${meeting.id}`, '_blank')}>
          View Full Details
        </Button>
      </div>
    </div>
  );
} 