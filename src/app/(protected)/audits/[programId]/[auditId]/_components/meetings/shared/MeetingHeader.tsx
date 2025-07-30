import { Building, FileText, Target, CalendarDays } from "lucide-react";
import { format } from "date-fns";

interface MeetingHeaderProps {
  audit: any;
  program: any;
  user: any;
  meetingType: 'opening' | 'closing' | 'management-review';
  hasManagementReviewDates?: boolean;
  managementReviewDateFrom?: string;
  managementReviewDateTo?: string;
}

export const MeetingHeader = ({
  audit,
  program,
  user,
  meetingType,
  hasManagementReviewDates,
  managementReviewDateFrom,
  managementReviewDateTo
}: MeetingHeaderProps) => {
  const formatAuditType = (type: string) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
  };

  const getGradientClass = () => {
    switch (meetingType) {
      case 'management-review':
        return 'bg-gradient-to-r from-[#6C63FF] to-[#8B7FFF]';
      default:
        return 'bg-gradient-to-r from-[#00A79D] to-[#00B5A3]';
    }
  };

  const getTitle = () => {
    switch (meetingType) {
      case 'opening':
        return 'Opening Meeting';
      case 'closing':
        return 'Closing Meeting';
      case 'management-review':
        return 'Management Review Meeting';
      default:
        return 'Meeting Management';
    }
  };

  const getSubtitle = () => {
    switch (meetingType) {
      case 'management-review':
        return 'Manage management review meeting with rich text notes';
      default:
        return 'Manage opening, closing, and management review meetings';
    }
  };

  return (
    <div className={`${getGradientClass()} p-6 text-white`}>
      <div className="flex items-center gap-3 mb-4">
        <div className="bg-white/20 p-2 rounded-lg">
          <CalendarDays className="h-6 w-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold">{getTitle()}</h2>
          <p className="text-white/80">{getSubtitle()}</p>
        </div>
      </div>
      
      {/* Context Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
        <div className="flex items-center gap-2">
          <Building className="h-4 w-4 text-white/70" />
          <span className="text-white/90">Tenant:</span>
          <span className="font-medium">{user?.tenantName || 'N/A'}</span>
        </div>
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-white/70" />
          <span className="text-white/90">Program:</span>
          <span className="font-medium">{program?.title}</span>
        </div>
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-white/70" />
          <span className="text-white/90">Type:</span>
          <span className="font-medium">{formatAuditType(audit?.type || '')}</span>
        </div>
        {hasManagementReviewDates && (
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-white/70" />
            <span className="text-white/90">
              {meetingType === 'management-review' ? 'Management Review:' : 'Dates:'}
            </span>
            <span className="font-medium">
              {format(new Date(managementReviewDateFrom!), 'MMM dd')} - {format(new Date(managementReviewDateTo!), 'MMM dd')}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}; 