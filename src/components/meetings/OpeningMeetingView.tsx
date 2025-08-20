"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, X, Users, FileText, Calendar, User } from "lucide-react";

interface OpeningMeetingViewProps {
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
    agendas: Array<{
      id: string;
      agendaText: string;
      order: number;
      discussed: boolean;
      notes?: string;
    }>;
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
  };
  tenantName: string;
}

export default function OpeningMeetingView({ meeting, tenantName }: OpeningMeetingViewProps) {
  const presentAttendees = meeting.attendances.filter(a => a.present);
  const absentAttendees = meeting.attendances.filter(a => !a.present);
  const discussedAgendas = meeting.agendas.filter(a => a.discussed);
  const notDiscussedAgendas = meeting.agendas.filter(a => !a.discussed);
  const meetingDate = new Date(meeting.scheduledAt).toLocaleDateString();
  const createdDate = new Date(meeting.createdAt).toLocaleDateString();

  return (
    <div className="max-w-4xl mx-auto space-y-6 p-6">
      {/* Header Section */}
      <div className="text-center border-b pb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">{tenantName}</h1>
        <h2 className="text-xl font-semibold text-gray-700 mb-1">
          {meeting.audit.auditProgram.title}
        </h2>
        <p className="text-lg text-gray-600">
          Audit #{meeting.audit.auditNo} - {meeting.audit.type}
        </p>
        <div className="flex justify-center gap-4 mt-4 text-sm text-gray-500">
          <div className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            <span>Meeting Date: {meetingDate}</span>
          </div>
          <div className="flex items-center gap-1">
            <User className="h-4 w-4" />
            <span>Created by: {meeting.createdBy.firstName} {meeting.createdBy.lastName}</span>
          </div>
        </div>
      </div>

      {/* Meeting Status */}
      <div className="flex justify-center">
        <Badge className={`text-sm px-4 py-2 ${
          meeting.status === 'COMPLETED' 
            ? 'bg-green-100 text-green-800' 
            : meeting.status === 'ACTIVE'
            ? 'bg-blue-100 text-blue-800'
            : 'bg-yellow-100 text-yellow-800'
        }`}>
          Status: {meeting.status}
        </Badge>
      </div>

      {/* Notes Section */}
      {meeting.notes && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Meeting Notes</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700 whitespace-pre-wrap">{meeting.notes}</p>
          </CardContent>
        </Card>
      )}

      {/* Attendance Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Attendance Record
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Present Attendees */}
          <div>
            <h3 className="font-semibold text-green-700 mb-2 flex items-center gap-2">
              <Check className="h-4 w-4" />
              Present ({presentAttendees.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {presentAttendees.map((attendance) => (
                <div key={attendance.id} className="flex items-center justify-between p-2 bg-green-50 rounded border">
                  <div>
                    <p className="font-medium">{attendance.user.firstName} {attendance.user.lastName}</p>
                    <p className="text-sm text-gray-600">{attendance.user.email}</p>
                  </div>
                  <Badge className="bg-green-600 text-white">Present</Badge>
                </div>
              ))}
            </div>
          </div>

          {/* Absent Attendees */}
          <div>
            <h3 className="font-semibold text-red-700 mb-2 flex items-center gap-2">
              <X className="h-4 w-4" />
              Absent ({absentAttendees.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {absentAttendees.map((attendance) => (
                <div key={attendance.id} className="flex items-center justify-between p-2 bg-red-50 rounded border">
                  <div>
                    <p className="font-medium">{attendance.user.firstName} {attendance.user.lastName}</p>
                    <p className="text-sm text-gray-600">{attendance.user.email}</p>
                  </div>
                  <Badge className="bg-red-600 text-white">Absent</Badge>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Agendas Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Meeting Agendas
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Discussed Agendas */}
          <div>
            <h3 className="font-semibold text-green-700 mb-2 flex items-center gap-2">
              <Check className="h-4 w-4" />
              Discussed ({discussedAgendas.length})
            </h3>
            <div className="space-y-2">
              {discussedAgendas.map((agenda) => (
                <div key={agenda.id} className="flex items-start gap-3 p-3 bg-green-50 rounded border">
                  <div className="flex-shrink-0 w-6 h-6 bg-green-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                    {agenda.order}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium line-through text-gray-600">{agenda.agendaText}</p>
                    {agenda.notes && (
                      <p className="text-sm text-gray-500 mt-1">Notes: {agenda.notes}</p>
                    )}
                  </div>
                  <Badge className="bg-green-600 text-white">Discussed</Badge>
                </div>
              ))}
            </div>
          </div>

          {/* Not Discussed Agendas */}
          <div>
            <h3 className="font-semibold text-red-700 mb-2 flex items-center gap-2">
              <X className="h-4 w-4" />
              Not Discussed ({notDiscussedAgendas.length})
            </h3>
            <div className="space-y-2">
              {notDiscussedAgendas.map((agenda) => (
                <div key={agenda.id} className="flex items-start gap-3 p-3 bg-red-50 rounded border">
                  <div className="flex-shrink-0 w-6 h-6 bg-red-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                    {agenda.order}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{agenda.agendaText}</p>
                    {agenda.notes && (
                      <p className="text-sm text-gray-500 mt-1">Notes: {agenda.notes}</p>
                    )}
                  </div>
                  <Badge className="bg-red-600 text-white">Not Discussed</Badge>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Footer */}
      <div className="text-center text-sm text-gray-500 border-t pt-4">
        <p>Meeting created on {createdDate}</p>
        <p>Meeting ID: {meeting.id}</p>
      </div>
    </div>
  );
} 