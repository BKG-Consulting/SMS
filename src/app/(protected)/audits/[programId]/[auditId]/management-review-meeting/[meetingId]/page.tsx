"use client";

import { useParams } from 'next/navigation';
import dynamic from 'next/dynamic';

const ManagementReviewMeetingPage = dynamic(
  () => import('@/components/PlanningMeeting/ManagementReviewMeetingPage'),
  { ssr: false }
);

export default function ManagementReviewMeetingRoutePage() {
  const params = useParams();
  const programId = params?.programId as string;
  const auditId = params?.auditId as string;
  const meetingId = params?.meetingId as string;

  return (
    <ManagementReviewMeetingPage meetingId={meetingId} />
  );
} 