"use client";

import React from 'react';
import { Loader2, Users, Check, X } from 'lucide-react';
import { User } from '@/api/userService';
import { Switch } from '@/components/ui/switch';


interface AttendanceSectionProps {
  attendees: User[];
  attendances: Record<string, boolean>;
  loading: boolean;
  onToggleAttendance: (userId: string) => void;
  canManage?: boolean;
}

export function AttendanceSection({
  attendees,
  attendances,
  loading,
  onToggleAttendance,
  canManage = false
}: AttendanceSectionProps) {
  const presentCount = Object.values(attendances).filter(Boolean).length;
  const totalCount = attendees.length;

  return (
    <div className="w-full md:w-1/3 bg-white rounded-xl shadow p-6 mb-8 md:mb-0">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <Users className="h-5 w-5" />
          Attendees
        </h2>
        <div className="text-sm text-gray-500">
          {presentCount}/{totalCount} present
        </div>
      </div>
      
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-blue-500 mr-2" />
          <span className="text-gray-500">Loading attendees...</span>
        </div>
      ) : (
        <ul className="divide-y divide-gray-100">
          {attendees.map(attendee => (
            <li key={attendee.id} className="flex items-center justify-between py-3">
              <div className="flex-1">
                <span className="font-medium text-gray-800">
                  {attendee.firstName} {attendee.lastName}
                </span>
                {attendee.roles && attendee.roles.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1">
                    {attendee.roles.map(role => (
                      <span 
                        key={role.id ? `${role.id}-${role.name}` : role.name} 
                        className="text-xs text-gray-500 bg-gray-100 rounded px-2 py-0.5"
                      >
                        {role.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              
              {canManage ? (
                <div className="flex items-center gap-3 min-w-[120px]">
                  <Switch
                    checked={!!attendances[attendee.id]}
                    onCheckedChange={() => onToggleAttendance(attendee.id)}
                    aria-label={attendances[attendee.id] ? 'Mark as absent' : 'Mark as present'}
                  />
                  <span className={`text-xs font-semibold transition-colors ${attendances[attendee.id] ? 'text-green-700' : 'text-gray-500'}`}>
                    {attendances[attendee.id] ? 'Present' : 'Absent'}
                  </span>
                </div>
              ) : (
                <span 
                  className={`px-3 py-1 rounded text-xs font-semibold ${
                    attendances[attendee.id] 
                      ? 'bg-green-100 text-green-700' 
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {attendances[attendee.id] ? 'Present' : 'Absent'}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      
      {attendees.length === 0 && !loading && (
        <div className="text-center py-8 text-gray-500">
          <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>No attendees found</p>
        </div>
      )}
    </div>
  );
} 