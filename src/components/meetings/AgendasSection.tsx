"use client";

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FileText, Plus, Trash2, Check, X } from "lucide-react";

interface AgendaItem {
  agendaText: string;
  order: number;
  discussed: boolean;
  notes?: string;
}

interface AgendasSectionProps {
  agendas: AgendaItem[];
  newAgendaText: string;
  loadingAgendas: boolean;
  onNewAgendaTextChange: (text: string) => void;
  onAddAgenda: () => void;
  onToggleAgendaDiscussed: (index: number) => void;
  onRemoveAgenda: (index: number) => void;
}

export default function AgendasSection({
  agendas,
  newAgendaText,
  loadingAgendas,
  onNewAgendaTextChange,
  onAddAgenda,
  onToggleAgendaDiscussed,
  onRemoveAgenda
}: AgendasSectionProps) {
  const discussedCount = agendas.filter(a => a.discussed).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Agendas ({discussedCount} discussed)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Add new agenda */}
          <div className="flex gap-2">
            <Input
              value={newAgendaText}
              onChange={(e) => onNewAgendaTextChange(e.target.value)}
              placeholder="Add new agenda item..."
              onKeyPress={(e) => e.key === 'Enter' && onAddAgenda()}
              disabled={loadingAgendas}
            />
            <Button onClick={onAddAgenda} size="sm" disabled={!newAgendaText.trim() || loadingAgendas}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {/* Agenda list */}
          <div className="space-y-2">
            {loadingAgendas ? (
              // Skeleton loading state
              <>
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-center justify-between p-3 border rounded-lg animate-pulse">
                    <div className="flex items-center gap-3 flex-1">
                      <div className="w-4 h-4 bg-gray-200 rounded"></div>
                      <div className="h-4 bg-gray-200 rounded flex-1"></div>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-24 h-8 bg-gray-200 rounded"></div>
                      <div className="w-8 h-8 bg-gray-200 rounded"></div>
                    </div>
                  </div>
                ))}
                <div className="text-center py-4 text-gray-500">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent mx-auto mb-2"></div>
                  <p>Loading agendas...</p>
                </div>
              </>
            ) : agendas.length > 0 ? (
              agendas.map((agenda, index) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3 flex-1">
                    <span className={`flex-1 ${agenda.discussed ? "line-through text-gray-500" : ""}`}>
                      {agenda.agendaText}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant={agenda.discussed ? "default" : "outline"}
                      size="sm"
                      onClick={() => onToggleAgendaDiscussed(index)}
                      className={`flex items-center gap-2 ${agenda.discussed ? 'bg-green-600 hover:bg-green-700' : 'hover:bg-gray-100'}`}
                    >
                      {agenda.discussed ? (
                        <>
                          <Check className="h-4 w-4" />
                          Discussed
                        </>
                      ) : (
                        <>
                          <X className="h-4 w-4" />
                          Not Discussed
                        </>
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onRemoveAgenda(index)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <FileText className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                <p>No agenda items yet.</p>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
} 