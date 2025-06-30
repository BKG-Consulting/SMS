import React from 'react';
import { Calendar, Clock, User, FileText } from 'lucide-react';

interface PlanningMeetingNotificationViewProps {
  metadata: {
    auditId: string;
    meetingId: string;
    auditNo: string;
    programTitle: string;
    scheduledAt: string;
    teamLeader: {
      id: string;
      name: string;
      email: string;
    };
    notes?: string;
    type: string;
  };
}

const PlanningMeetingNotificationView: React.FC<PlanningMeetingNotificationViewProps> = ({ metadata }) => {
  if (!metadata || metadata.type !== 'PLANNING_MEETING_NOTIFICATION') return null;
  
  const meetingDate = new Date(metadata.scheduledAt);
  const formattedDate = meetingDate.toLocaleDateString();
  const formattedTime = meetingDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="flex flex-col gap-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
      {/* Header */}
      <div className="border-b border-green-200 dark:border-green-700 pb-3 mb-3">
        <div className="flex items-center gap-2 mb-2">
          <Calendar className="h-5 w-5 text-green-600" />
          <div className="text-lg font-bold text-green-900 dark:text-green-100">
            Planning Meeting Notification
          </div>
        </div>
        <div className="text-sm font-semibold text-green-800 dark:text-green-200">
          Audit: <span className="font-normal">{metadata.auditNo}</span>
        </div>
        <div className="text-sm font-semibold text-green-800 dark:text-green-200">
          Program: <span className="font-normal">{metadata.programTitle}</span>
        </div>
      </div>

      {/* Meeting Details */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm">
          <Clock className="h-4 w-4 text-green-600" />
          <span className="font-medium text-green-800 dark:text-green-200">Meeting Date & Time:</span>
          <span className="text-green-700 dark:text-green-300">
            {formattedDate} at {formattedTime}
          </span>
        </div>
        
        <div className="flex items-center gap-2 text-sm">
          <User className="h-4 w-4 text-green-600" />
          <span className="font-medium text-green-800 dark:text-green-200">Organized by:</span>
          <span className="text-green-700 dark:text-green-300">
            {metadata.teamLeader.name}
          </span>
        </div>

        {/* Meeting Notes */}
        {metadata.notes && (
          <div className="mt-4 p-3 bg-white dark:bg-gray-800 rounded border border-green-200 dark:border-green-700">
            <div className="flex items-center gap-2 mb-2">
              <FileText className="h-4 w-4 text-green-600" />
              <span className="font-medium text-green-800 dark:text-green-200">Meeting Notes:</span>
            </div>
            <div className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-line">
              {metadata.notes}
            </div>
          </div>
        )}

        {/* Action Items */}
        <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-700">
          <div className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-2">
            What to expect:
          </div>
          <ul className="text-sm text-blue-700 dark:text-blue-300 space-y-1">
            <li>• Audit scope and objectives discussion</li>
            <li>• Team coordination and responsibilities</li>
            <li>• Audit criteria and methodology review</li>
            <li>• Timeline and resource planning</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default PlanningMeetingNotificationView; 