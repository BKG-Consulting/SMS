import { BrandedButton } from "@/components/ui/branded-button";

interface PlanningMeetingIconProps {
  programId: string;
  auditId: string;
  isTeamLeader: boolean;
  onClick?: () => void;
  disabled?: boolean;
}

export function PlanningMeetingIcon({ 
  programId, 
  auditId, 
  isTeamLeader, 
  onClick,
  disabled = false 
}: PlanningMeetingIconProps) {
  const handleClick = () => {
    if (onClick) {
      onClick();
    } else {
      // Default routing behavior
      window.location.href = `/audits/${programId}/${auditId}/planning-meeting`;
    }
  };

  if (!isTeamLeader) {
    return null; // Only show for team leaders
  }

  return (
    <BrandedButton
      variant="outline"
      size="sm"
      onClick={handleClick}
      disabled={disabled}
      className="flex items-center gap-2"
      title="Planning Meeting - Create and manage audit planning meetings"
    >
      <svg 
        className="h-4 w-4" 
        fill="none" 
        stroke="currentColor" 
        viewBox="0 0 24 24"
      >
        <path 
          strokeLinecap="round" 
          strokeLinejoin="round" 
          strokeWidth={2} 
          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" 
        />
      </svg>
      Meeting
    </BrandedButton>
  );
}
