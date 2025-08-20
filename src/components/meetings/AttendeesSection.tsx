"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Users, Check, X } from "lucide-react";

interface Attendee {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  present: boolean;
}

interface AttendeesSectionProps {
  attendees: Attendee[];
  loadingAttendees: boolean;
  onToggleAttendance: (attendeeId: string) => void;
}

export default function AttendeesSection({ attendees, loadingAttendees, onToggleAttendance }: AttendeesSectionProps) {
  const presentCount = attendees.filter(a => a.present).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Attendees ({presentCount} present)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {loadingAttendees ? (
            // Skeleton loading state
            <>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center justify-between p-3 border rounded-lg animate-pulse">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 bg-gray-200 rounded"></div>
                    <div>
                      <div className="h-4 bg-gray-200 rounded w-32 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-48"></div>
                    </div>
                  </div>
                  <div className="w-20 h-8 bg-gray-200 rounded"></div>
                </div>
              ))}
              <div className="text-center py-4 text-gray-500">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent mx-auto mb-2"></div>
                <p>Loading attendees...</p>
              </div>
            </>
          ) : attendees.length > 0 ? (
            attendees.map((attendee) => (
              <div key={attendee.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div>
                    <p className="font-medium">{attendee.firstName} {attendee.lastName}</p>
                    <p className="text-sm text-gray-500">{attendee.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant={attendee.present ? "default" : "outline"}
                    size="sm"
                    onClick={() => onToggleAttendance(attendee.id)}
                    className={`flex items-center gap-2 ${attendee.present ? 'bg-green-600 hover:bg-green-700' : 'hover:bg-gray-100'}`}
                  >
                    {attendee.present ? (
                      <>
                        <Check className="h-4 w-4" />
                        Present
                      </>
                    ) : (
                      <>
                        <X className="h-4 w-4" />
                        Absent
                      </>
                    )}
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-gray-500">
              <Users className="h-12 w-12 mx-auto mb-2 text-gray-300" />
              <p>No attendees available for this meeting type.</p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
} 