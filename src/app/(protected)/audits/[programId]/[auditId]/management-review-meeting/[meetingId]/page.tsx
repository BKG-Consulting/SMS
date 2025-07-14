"use client";

"use client";

import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';

// Dynamically import the container component to avoid SSR issues with tiptap
const ManagementReviewMeetingContainer = dynamic(
  () => import('@/components/PlanningMeeting/ManagementReview/ManagementReviewMeetingContainer').then(mod => ({ default: mod.ManagementReviewMeetingContainer })),
  { ssr: false }
);

export default function ManagementReviewMeetingRoutePage() {
  const params = useParams();
  const programId = params?.programId as string;
  const auditId = params?.auditId as string;
  const meetingId = params?.meetingId as string;

  return (
    <ManagementReviewMeetingContainer
      meetingId={meetingId}
      programId={programId}
      auditId={auditId}
    />
  );
} 