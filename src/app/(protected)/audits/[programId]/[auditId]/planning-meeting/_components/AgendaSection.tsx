import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, GripVertical, Edit2, Check, X } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import React, { useState } from "react";
import { toast } from "sonner";

interface AgendaItem {
  id: string;
  agendaText: string;
  order: number;
  isLocal?: boolean;
}

interface AgendaSectionProps {
  localAgendas: AgendaItem[];
  canEdit: boolean;
  loading?: boolean;
  agendaInput: string;
  setAgendaInput: (v: string) => void;
  onAddAgenda: () => void;
  onEditAgenda: (id: string, newText: string) => void;
  onDeleteAgenda: (id: string) => void;
}

const AgendaSection: React.FC<AgendaSectionProps> = ({
  localAgendas,
  canEdit,
  loading = false,
  agendaInput,
  setAgendaInput,
  onAddAgenda,
  onEditAgenda,
  onDeleteAgenda,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="space-y-2">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-8 w-full rounded" />
        ))}
      </div>
    );
  }

  return (
    <div>
      {canEdit && (
        <form
          className="flex gap-2 mb-4"
          onSubmit={e => {
            e.preventDefault();
            onAddAgenda();
          }}
        >
          <Input
            value={agendaInput}
            onChange={(e) => setAgendaInput(e.target.value)}
            placeholder="Add agenda item"
            className="flex-1"
          />
          <Button type="submit" disabled={!agendaInput.trim()} variant="secondary">
            <Plus className="w-4 h-4 mr-1" />Add
          </Button>
        </form>
      )}
      {localAgendas.length === 0 ? (
        <div className="text-gray-400 italic">No agenda items yet.</div>
      ) : (
        <ul className="space-y-2">
          {localAgendas.map((agenda) => (
            <li
              key={agenda.id}
              className="border rounded px-3 py-2 flex items-center justify-between group bg-white shadow-sm"
            >
              <div className="flex items-center gap-2 flex-1">
                <span className="font-medium text-gray-500">{agenda.order}.</span>
                {editingId === agenda.id ? (
                  <>
                    <Input
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      className="w-64"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          onEditAgenda(agenda.id, editValue);
                          setEditingId(null);
                          setEditValue("");
                        }
                        if (e.key === "Escape") setEditingId(null);
                      }}
                    />
                    <Button size="icon" variant="ghost" onClick={() => { onEditAgenda(agenda.id, editValue); setEditingId(null); setEditValue(""); }}>
                      <Check className="w-4 h-4 text-green-500" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => setEditingId(null)}>
                      <X className="w-4 h-4 text-red-500" />
                    </Button>
                  </>
                ) : (
                  <span className="ml-2">
                    {agenda.agendaText}
                    {canEdit && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="ml-2 opacity-0 group-hover:opacity-100 transition"
                        onClick={() => { setEditingId(agenda.id); setEditValue(agenda.agendaText); }}
                        tabIndex={-1}
                      >
                        <Edit2 className="w-4 h-4 text-blue-500" />
                      </Button>
                    )}
                  </span>
                )}
              </div>
              {canEdit && (
                <>
                  {deleteConfirmId === agenda.id ? (
                    <div className="flex gap-2">
                      <Button size="sm" variant="destructive" onClick={() => { onDeleteAgenda(agenda.id); setDeleteConfirmId(null); }}>
                        Confirm
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setDeleteConfirmId(null)}>
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setDeleteConfirmId(agenda.id)}
                      tabIndex={-1}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AgendaSection; 