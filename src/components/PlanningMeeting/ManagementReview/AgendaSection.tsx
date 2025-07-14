"use client";

import React from 'react';
import { FileText } from 'lucide-react';
import RichTextEditor from '../RichTextEditor';
import { MANAGEMENT_REVIEW_AGENDAS } from '@/constants/managementReviewAgendas';

interface AgendaSectionProps {
  agendaNotes: Record<string, string>;
  onAgendaNoteChange: (agendaKey: string, value: string) => void;
  canEdit?: boolean;
}

export function AgendaSection({
  agendaNotes,
  onAgendaNoteChange,
  canEdit = true
}: AgendaSectionProps) {
  return (
    <div className="flex-1 flex flex-col gap-6">
      <div className="flex items-center gap-2 mb-2">
        <FileText className="h-5 w-5" />
        <h2 className="text-lg font-semibold">Agenda & Minutes</h2>
      </div>
      
      <div className="space-y-4">
        {MANAGEMENT_REVIEW_AGENDAS.map((agenda) => (
          <div key={agenda.key} className="bg-white rounded-xl shadow p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="font-semibold text-gray-800">
                {agenda.label}
              </div>
              {agenda.isRequired && (
                <span className="text-xs text-red-500 bg-red-50 px-2 py-1 rounded">
                  Required
                </span>
              )}
            </div>
            
            <RichTextEditor
              value={agendaNotes[agenda.key] || ''}
              onChange={(value) => onAgendaNoteChange(agenda.key, value)}
              placeholder={`Enter notes for ${agenda.label.toLowerCase()}...`}
              editable={canEdit}
              className="mt-2"
            />
          </div>
        ))}
      </div>
    </div>
  );
} 