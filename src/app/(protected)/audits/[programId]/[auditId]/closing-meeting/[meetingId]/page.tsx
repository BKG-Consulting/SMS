"use client";

import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';

// Use default export for dynamic import and type assertion for props
const InviteeMeetingContainer = dynamic(() => import('@/components/PlanningMeeting/ManagementReview/ManagementReviewMeetingContainer').then(mod => mod.ManagementReviewMeetingContainer), { ssr: false });

export default function ClosingMeetingRoutePage() {
  const params = useParams();
  const programId = params?.programId as string;
  const auditId = params?.auditId as string;
  const meetingId = params?.meetingId as string;

  return (
    <InviteeMeetingContainer meetingId={meetingId} programId={programId} auditId={auditId} />
  );
} 