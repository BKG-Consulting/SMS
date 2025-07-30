import { Badge } from "@/components/ui/badge";
import { MeetingType, MeetingCompletionStatus } from "./types";

interface MeetingTypeSelectorProps {
  meetingType: MeetingType;
  setMeetingType: (type: MeetingType) => void;
  meetingCompletionStatus: MeetingCompletionStatus;
  existingMeeting: any;
  canManageMeeting: boolean;
}

export const MeetingTypeSelector = ({
  meetingType,
  setMeetingType,
  meetingCompletionStatus,
  existingMeeting,
  canManageMeeting
}: MeetingTypeSelectorProps) => {
  const getButtonClassName = (type: MeetingType) => {
    const isActive = meetingType === type;
    const isDisabled = type === 'closing' ? !meetingCompletionStatus.opening :
                      type === 'management-review' ? (!meetingCompletionStatus.opening || !meetingCompletionStatus.closing) :
                      false;
    
    return `px-4 py-2 rounded-lg text-sm font-medium transition-all ${
      isActive
        ? type === 'management-review' 
          ? 'bg-[#6C63FF] text-white shadow-sm'
          : 'bg-[#00A79D] text-white shadow-sm'
        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
    } ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`;
  };

  const getStatusBadge = (type: MeetingType) => {
    console.log(`getStatusBadge for ${type}:`, {
      meetingType,
      existingMeeting: existingMeeting?.status,
      completionStatus: meetingCompletionStatus[type],
      isCurrentTab: meetingType === type
    });
    
    if (meetingType === type && existingMeeting) {
      const badge = (
        <Badge className="ml-2 text-xs bg-blue-100 text-blue-800 border-blue-200">
          {existingMeeting.status === 'COMPLETED' ? 'Completed' : 
           existingMeeting.status === 'ACTIVE' ? 'Active' : 'Scheduled'}
        </Badge>
      );
      console.log(`getStatusBadge for ${type} returning current tab badge:`, existingMeeting.status);
      return badge;
    }
    
    if (meetingCompletionStatus[type] === true && meetingType !== type) {
      const badge = (
        <Badge className="ml-2 text-xs bg-green-100 text-green-800 border-green-200">
          Completed
        </Badge>
      );
      console.log(`getStatusBadge for ${type} returning completed badge for other tab`);
      return badge;
    }
    
    console.log(`getStatusBadge for ${type} returning null`);
    return null;
  };

  return (
    <div className="flex items-center gap-4">
      <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
        Meeting Type:
      </label>
      <div className="flex items-center gap-4">
        <button
          onClick={() => setMeetingType('opening')}
          className={getButtonClassName('opening')}
        >
          Opening Meeting
          {getStatusBadge('opening')}
        </button>
        
        <button
          onClick={() => setMeetingType('closing')}
          disabled={!meetingCompletionStatus.opening}
          className={getButtonClassName('closing')}
          key={`closing-${meetingCompletionStatus.closing}`}
        >
          Closing Meeting
          {getStatusBadge('closing')}
        </button>
        
        <button
          onClick={() => setMeetingType('management-review')}
          disabled={!meetingCompletionStatus.opening || !meetingCompletionStatus.closing}
          className={getButtonClassName('management-review')}
        >
          Management Review
          {getStatusBadge('management-review')}
        </button>
      </div>
    </div>
  );
}; 