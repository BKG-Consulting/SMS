"use client";

import React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import CreateMeetingForm from "@/components/meetings/CreateMeetingForm";

export default function CreateMeetingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const meetingType = searchParams.get('type') || '';

  const handleSuccess = () => {
    router.push('/meetings');
  };

  const handleCancel = () => {
    router.back();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={handleCancel}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Create New Meeting
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Set up a new meeting with attendees and agendas
          </p>
        </div>
      </div>

      {/* Meeting Form */}
      <CreateMeetingForm
        onSuccess={handleSuccess}
        onCancel={handleCancel}
        initialMeetingType={meetingType}
      />
    </div>
  );
} 