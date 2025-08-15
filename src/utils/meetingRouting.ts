/**
 * Meeting Routing Utility
 * Handles routing for different meeting types to ensure proper integration
 */

export interface MeetingData {
  id: string;
  type: 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW';
  audit: {
    id: string;
    auditProgram: {
      id: string;
    };
  };
}

/**
 * Get the appropriate route for a meeting based on its type
 * For existing opening meetings, we'll use the old system until they're migrated
 */
export function getMeetingRoute(meeting: MeetingData): string {
  const { id, type, audit } = meeting;
  const programId = audit.auditProgram.id;
  const auditId = audit.id;

  switch (type) {
    case 'OPENING':
      // Route to new opening meeting system
      return `/audits/${programId}/${auditId}/opening-meeting?meetingId=${id}`;
    
    case 'CLOSING':
      // Route to new closing meeting system
      return `/audits/${programId}/${auditId}/closing-meeting?meetingId=${id}`;
    
    case 'PLANNING':
    case 'MANAGEMENT_REVIEW':
    default:
      // Use existing system for other meeting types
      return `/audit-management/meetings/${id}`;
  }
}

/**
 * Get the appropriate route for creating a new meeting
 */
export function getCreateMeetingRoute(
  type: 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW',
  programId: string,
  auditId: string
): string {
  switch (type) {
    case 'OPENING':
      // Route to new opening meeting creation
      return `/audits/${programId}/${auditId}/opening-meeting`;
    
    case 'CLOSING':
      // Route to new closing meeting creation
      return `/audits/${programId}/${auditId}/closing-meeting`;
    
    case 'PLANNING':
    case 'MANAGEMENT_REVIEW':
    default:
      // Use existing system for other meeting types
      return `/audit-management/meetings/create?type=${type}&programId=${programId}&auditId=${auditId}`;
  }
}

/**
 * Check if a meeting type should use the new system
 */
export function shouldUseNewSystem(type: 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW'): boolean {
  // Opening and closing meetings use the new system
  return type === 'OPENING' || type === 'CLOSING';
}

/**
 * Get the appropriate API endpoint for a meeting type
 */
export function getMeetingApiEndpoint(type: 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW'): string {
  switch (type) {
    case 'OPENING':
      return '/opening-meetings';
    
    case 'CLOSING':
      return '/closing-meetings';
    
    case 'PLANNING':
    case 'MANAGEMENT_REVIEW':
    default:
      return '/meetings';
  }
} 