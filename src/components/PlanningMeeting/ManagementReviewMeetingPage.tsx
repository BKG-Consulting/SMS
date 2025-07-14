"use client";

import React, { useEffect, useState } from 'react';
import { userService, User as ApiUser } from '@/api/userService';
import { Loader2, Users, FileText, Calendar, Clock, Save } from 'lucide-react';
import RichTextEditor from './RichTextEditor';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const MRM_AGENDAS = [
  { key: 'min1', label: 'MIN 1: PRELIMINARIES' },
  { key: 'min2', label: 'MIN 2: READING AND CONFIRMATION OF PREVIOUS MINUTES' },
  { key: 'min3', label: 'MIN 3: MATTERS ARISING - FOLLOWUP ACTIONS FROM PREVIOUS MANAGEMENT REVIEW MEETING' },
  { key: 'min6', label: 'MIN 6: CUSTOMER FEEDBACK' },
  { key: 'min7', label: 'MIN 7: STATUS OF RISK AND CORRECTIVE ACTION' },
  { key: 'min8', label: 'MIN 8: CHANGES THAT COULD AFFECT THE MANAGEMENT SYSTEM' },
  { key: 'min9', label: 'MIN 9: RECOMMENDATIONS FOR IMPROVEMENT' },
  { key: 'min10', label: 'MIN 10: AOB' },
];

export default function ManagementReviewMeetingPage() {
  const [attendees, setAttendees] = useState<ApiUser[]>([]);
  const [attendance, setAttendance] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // Store agenda notes as a map: { [agendaKey]: htmlString }
  const [agendaNotes, setAgendaNotes] = useState<Record<string, string>>(() =>
    Object.fromEntries(MRM_AGENDAS.map(a => [a.key, '']))
  );

  useEffect(() => {
    setLoading(true);
    userService.getUsers()
      .then((resp) => {
        // Filter: user must have at least one role that is not 'USER'
        const eligible = resp.data.users.filter(
          (user) =>
            user.roles &&
            user.roles.some((role) => role.name && role.name.toUpperCase() !== 'USER')
        );
        setAttendees(eligible);
        // Default all to absent
        setAttendance(Object.fromEntries(eligible.map(u => [u.id, false])));
      })
      .finally(() => setLoading(false));
  }, []);

  const toggleAttendance = (userId: string) => {
    setAttendance((prev) => ({ ...prev, [userId]: !prev[userId] }));
  };

  // Handler for agenda notes change
  const handleAgendaNoteChange = (agendaKey: string, value: string) => {
    setAgendaNotes(prev => ({ ...prev, [agendaKey]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    // Simulate save operation
    await new Promise(resolve => setTimeout(resolve, 1000));
    setSaving(false);
    // TODO: Implement actual save logic
  };

  const presentCount = Object.values(attendance).filter(Boolean).length;
  const totalCount = attendees.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex flex-col">
      {/* Header */}
      <div className="bg-white shadow-sm px-8 py-6 border-b border-gray-200">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
        <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <FileText className="h-6 w-6 text-[#00A79D]" />
              Management Review Meeting
            </h1>
            <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4 text-[#EF8201]" />
                <span>Meeting Date: <span className="font-medium">2025-08-01</span></span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4 text-[#EF8201]" />
                <span>Time: <span className="font-medium">10:00 AM</span></span>
              </div>
            </div>
            <div className="mt-2">
              <Badge className="bg-[#00A79D]/10 text-[#00A79D] border-[#00A79D]/20">
                Active
              </Badge>
            </div>
        </div>
        <div className="mt-4 md:mt-0">
            <Button 
              onClick={handleSave}
              disabled={saving}
              className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white border-0 shadow-sm"
            >
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Save Meeting
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row gap-8 px-8 py-6">
        {/* Attendees Section */}
        <div className="w-full lg:w-1/3">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 sticky top-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Users className="h-5 w-5 text-[#00A79D]" />
                Attendees
              </h2>
              <Badge variant="secondary" className="bg-[#EF8201]/10 text-[#EF8201] border-[#EF8201]/20">
                {presentCount}/{totalCount} Present
              </Badge>
            </div>
            
          {loading ? (
            <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-[#00A79D] mr-2" />
              <span className="text-gray-500">Loading attendees...</span>
            </div>
          ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
              {attendees.map(att => (
                  <div key={att.id} className="flex items-center justify-between p-3 rounded-lg border border-gray-100 hover:border-[#00A79D]/20 transition-colors">
                    <div className="flex-1">
                    <span className="font-medium text-gray-800">{att.firstName} {att.lastName}</span>
                    {att.roles && att.roles.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {att.roles.map((role, idx) => (
                            <span 
                              key={idx} 
                              className="text-xs px-2 py-0.5 rounded-full bg-[#EF8201]/10 text-[#EF8201]"
                            >
                              {role.name}
                      </span>
                          ))}
                        </div>
                    )}
                  </div>
                    <Button
                      variant="ghost"
                      size="sm"
                    onClick={() => toggleAttendance(att.id)}
                      className={cn(
                        "ml-2 transition-all duration-200",
                        attendance[att.id] 
                          ? "bg-[#00A79D]/10 text-[#00A79D] hover:bg-[#00A79D]/15 border-[#00A79D]/20" 
                          : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                      )}
                  >
                    {attendance[att.id] ? 'Present' : 'Absent'}
                    </Button>
                  </div>
              ))}
              </div>
          )}
          </div>
        </div>

        {/* Agenda Section */}
        <div className="flex-1">
          <div className="mb-6">
            <h2 className="text-lg font-semibold flex items-center gap-2 mb-4">
              <FileText className="h-5 w-5 text-[#00A79D]" />
              Agenda & Minutes
            </h2>
          </div>
          
          <div className="space-y-6">
          {MRM_AGENDAS.map((agenda, idx) => (
              <div key={agenda.key} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="bg-gradient-to-r from-[#00A79D]/5 to-[#00A79D]/10 px-6 py-4 border-b border-[#00A79D]/10">
                  <div className="font-semibold text-gray-800 flex items-center gap-2">
                    <span className="text-[#00A79D] font-bold">#{idx + 1}</span>
                    {agenda.label}
                  </div>
                </div>
                <div className="p-6">
              <RichTextEditor
                value={agendaNotes[agenda.key]}
                onChange={val => handleAgendaNoteChange(agenda.key, val)}
                    placeholder={`Enter detailed notes for ${agenda.label.toLowerCase()}...`}
                    variant="full"
                    minHeight="200px"
                    showToolbar={true}
                  />
                </div>
            </div>
          ))}
          </div>
        </div>
      </div>

      {/* Sticky Save Button */}
      <div className="sticky bottom-0 left-0 w-full bg-white border-t border-gray-200 shadow-lg flex justify-end px-8 py-4 z-20">
        <Button 
          onClick={handleSave}
          disabled={saving}
          size="lg"
          className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white border-0 shadow-md"
        >
          {saving ? (
            <>
              <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              Saving Meeting...
            </>
          ) : (
            <>
              <Save className="mr-2 h-5 w-5" />
              Save Meeting
            </>
          )}
        </Button>
      </div>
    </div>
  );
} 