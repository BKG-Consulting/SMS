"use client";

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Eye, Calendar, User, FileText } from "lucide-react";
import OpeningMeetingView from "./OpeningMeetingView";

interface ExistingMeeting {
  id: string;
  status: string;
  createdAt: string;
  createdBy: {
    firstName: string;
    lastName: string;
  };
}

interface ExistingMeetingAlertProps {
  existingMeeting: ExistingMeeting;
  meetingType: string;
  auditId: string;
  onViewMeeting: (meetingId: string) => void;
  fullMeetingData?: any; // Full meeting data for the organized view
  tenantName?: string;
}

export default function ExistingMeetingAlert({ 
  existingMeeting, 
  meetingType, 
  auditId, 
  onViewMeeting,
  fullMeetingData,
  tenantName
}: ExistingMeetingAlertProps) {
  const [showOrganizedView, setShowOrganizedView] = useState(false);
  
  const statusColor = existingMeeting.status === 'COMPLETED' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800';
  const statusText = existingMeeting.status === 'COMPLETED' ? 'Completed' : 'Active';
  const createdDate = new Date(existingMeeting.createdAt).toLocaleDateString();
  const creatorName = `${existingMeeting.createdBy.firstName} ${existingMeeting.createdBy.lastName}`;

  if (showOrganizedView && fullMeetingData && tenantName) {
    return (
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <Button 
            variant="outline" 
            onClick={() => setShowOrganizedView(false)}
            className="flex items-center gap-2"
          >
            ← Back to Alert
          </Button>
          <Button 
            onClick={() => onViewMeeting(existingMeeting.id)}
            className="flex items-center gap-2"
          >
            <Eye className="h-4 w-4" />
            View in Full Page
          </Button>
        </div>
        <OpeningMeetingView meeting={fullMeetingData} tenantName={tenantName} />
      </div>
    );
  }

  return (
    <Card className="border-orange-200 bg-orange-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-orange-800">
          <AlertTriangle className="h-5 w-5" />
          {meetingType} Meeting Already Exists
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center gap-2">
            <Badge className={statusColor}>
              {statusText}
            </Badge>
          </div>
          
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Calendar className="h-4 w-4" />
            <span>Created on {createdDate}</span>
          </div>
          
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <User className="h-4 w-4" />
            <span>Created by {creatorName}</span>
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          {fullMeetingData && tenantName && (
            <Button 
              onClick={() => setShowOrganizedView(true)}
              className="flex items-center gap-2"
            >
              <FileText className="h-4 w-4" />
              View Organized Layout
            </Button>
          )}
          
          <Button 
            onClick={() => onViewMeeting(existingMeeting.id)}
            className="flex items-center gap-2"
          >
            <Eye className="h-4 w-4" />
            View Meeting
          </Button>
          
          <Button 
            variant="outline" 
            onClick={() => window.history.back()}
          >
            Go Back
          </Button>
        </div>

        <div className="text-sm text-orange-700 bg-orange-100 p-3 rounded-md">
          <p className="font-medium mb-1">Note:</p>
          <p>
            You cannot create a new {meetingType.toLowerCase()} meeting for this audit because one already exists. 
            You can view the existing meeting in organized layout or navigate to the full meeting page.
          </p>
        </div>
      </CardContent>
    </Card>
  );
} 