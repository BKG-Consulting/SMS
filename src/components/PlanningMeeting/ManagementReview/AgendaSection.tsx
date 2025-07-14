"use client";

import React from 'react';
import { FileText } from 'lucide-react';
import RichTextEditor from '../RichTextEditor';
import { MANAGEMENT_REVIEW_AGENDAS } from '@/constants/managementReviewAgendas';

interface AgendaSectionProps {
  agendaNotes: Record<string, string>;
  onAgendaNoteChange: (agendaKey: string, value: string) => void;
  canEdit?: boolean;
  agendas?: Array<{ id?: string; key?: string; label?: string; agendaText?: string; order?: number; isRequired?: boolean; discussed?: boolean }>;
  discussedAgendas?: Record<string, boolean>;
  onDiscussedChange?: (agendaKey: string, discussed: boolean) => void;
}

export function AgendaSection({
  agendaNotes,
  onAgendaNoteChange,
  canEdit = true,
  agendas,
  discussedAgendas = {},
  onDiscussedChange,
}: AgendaSectionProps) {
  // Prefer dynamic agendas if provided, else fallback to static
  const agendaList = Array.isArray(agendas) && agendas.length > 0
    ? agendas
    : MANAGEMENT_REVIEW_AGENDAS;

  return (
    <div className="flex-1 flex flex-col gap-6">
      <div className="flex items-center gap-2 mb-2">
        <FileText className="h-5 w-5" />
        <h2 className="text-lg font-semibold">Agenda & Minutes</h2>
      </div>
      <div className="space-y-4">
        {agendaList.map((agenda, idx) => {
          // Type guards for dynamic/static agenda
          const hasId = typeof (agenda as any).id === 'string';
          const hasAgendaText = typeof (agenda as any).agendaText === 'string';
          const agendaKey = hasId ? (agenda as any).id : (agenda as any).key || String(idx);
          const label = (hasAgendaText ? (agenda as any).agendaText : (agenda as any).label) || `Agenda #${idx + 1}`;
          const discussed = typeof (agenda as any).discussed === 'boolean'
            ? (agenda as any).discussed
            : discussedAgendas[agendaKey] || false;
          return (
            <div key={agendaKey} className="bg-white rounded-xl shadow p-6">
              <div className="flex items-center justify-between mb-3">
                <div className="font-semibold text-gray-800">
                  {label}
                </div>
                <div className="flex items-center gap-3">
                  {agenda.isRequired && (
                    <span className="text-xs text-red-500 bg-red-50 px-2 py-1 rounded">
                      Required
                    </span>
                  )}
                  <label className="flex items-center gap-1 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={discussed}
                      disabled={!canEdit}
                      onChange={e => onDiscussedChange && onDiscussedChange(agendaKey, e.target.checked)}
                      className="accent-[#00A79D]"
                    />
                    Discussed
                  </label>
                </div>
              </div>
              <RichTextEditor
                value={agendaNotes[agendaKey] || ''}
                onChange={(value) => onAgendaNoteChange(agendaKey, value)}
                placeholder={`Enter notes for ${label.toLowerCase()}...`}
                editable={canEdit}
                className="mt-2"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
} 