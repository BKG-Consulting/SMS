"use client";
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { FileText } from "lucide-react";

interface ManagementReviewMinute {
  id: string;
  title: string;
  order: number;
  notes: string;
}

interface ManagementReviewMinutesSectionProps {
  minutes: ManagementReviewMinute[];
  onMinuteChange: (minuteId: string, notes: string) => void;
  disabled?: boolean;
}

export default function ManagementReviewMinutesSection({ 
  minutes, 
  onMinuteChange, 
  disabled = false 
}: ManagementReviewMinutesSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Meeting Minutes
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {minutes.map((minute, index) => (
          <div key={minute.id} className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">
                {minute.order}
              </div>
              <h3 className="font-semibold text-gray-900">{minute.title}</h3>
            </div>
            <RichTextEditor
              value={minute.notes}
              onChange={(value) => onMinuteChange(minute.id, value)}
              placeholder={`Enter notes for ${minute.title.toLowerCase()}...`}
              disabled={disabled}
            />
            {index < minutes.length - 1 && <Separator />}
          </div>
        ))}
      </CardContent>
    </Card>
  );
} 