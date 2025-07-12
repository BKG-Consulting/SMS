import React, { useEffect, useState } from 'react';
import { userService, User as ApiUser } from '@/api/userService';
import { Loader2 } from 'lucide-react';
import RichTextEditor from './RichTextEditor';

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

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="bg-white shadow-sm px-8 py-6 flex flex-col md:flex-row md:items-center md:justify-between border-b">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Management Review Meeting</h1>
          <p className="text-gray-600 mt-1">Meeting Date: <span className="font-medium">2025-08-01</span></p>
          <p className="text-gray-500 text-sm">Status: <span className="font-semibold text-blue-600">Active</span></p>
        </div>
        <div className="mt-4 md:mt-0">
          {/* Placeholder for meeting actions */}
        </div>
      </div>

      <div className="flex-1 flex flex-col md:flex-row gap-8 px-8 py-6">
        {/* Attendees Section */}
        <div className="w-full md:w-1/3 bg-white rounded-xl shadow p-6 mb-8 md:mb-0">
          <h2 className="text-lg font-semibold mb-4">Attendees</h2>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-blue-500 mr-2" />
              <span className="text-gray-500">Loading attendees...</span>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {attendees.map(att => (
                <li key={att.id} className="flex items-center justify-between py-3">
                  <div>
                    <span className="font-medium text-gray-800">{att.firstName} {att.lastName}</span>
                    {att.roles && att.roles.length > 0 && (
                      <span className="ml-2 text-xs text-gray-500 bg-gray-100 rounded px-2 py-0.5">
                        {att.roles.map(r => r.name).join(', ')}
                      </span>
                    )}
                  </div>
                  <button
                    className={`px-3 py-1 rounded text-xs font-semibold transition ${attendance[att.id] ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}
                    onClick={() => toggleAttendance(att.id)}
                  >
                    {attendance[att.id] ? 'Present' : 'Absent'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Agenda Section */}
        <div className="flex-1 flex flex-col gap-6">
          <h2 className="text-lg font-semibold mb-2">Agenda & Minutes</h2>
          {MRM_AGENDAS.map((agenda, idx) => (
            <div key={agenda.key} className="bg-white rounded-xl shadow p-6 mb-2">
              <div className="font-semibold text-gray-800 mb-2">{agenda.label}</div>
              {/* Rich text editor for agenda notes */}
              <RichTextEditor
                value={agendaNotes[agenda.key]}
                onChange={val => handleAgendaNoteChange(agenda.key, val)}
                placeholder={`Enter notes for ${agenda.label.toLowerCase()}...`}
                className="mt-2"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Sticky Save Button */}
      <div className="sticky bottom-0 left-0 w-full bg-white border-t shadow-sm flex justify-end px-8 py-4 z-20">
        <button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2 rounded-lg shadow transition">Save Meeting</button>
      </div>
    </div>
  );
} 