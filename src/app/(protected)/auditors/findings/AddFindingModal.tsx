import React, { useState, useRef, useEffect } from "react";
import { useAuditStore } from "@/store/auditStore";
import { useAuthStore } from "@/store/authStore";
import { createFinding, updateFinding } from "@/api/findingService";
import type { Finding } from "@/types/audit";
import { toast } from 'sonner';

interface AddFindingModalProps {
  open: boolean;
  onClose: () => void;
  department: string;
  auditId: string;
  findingToEdit?: Finding | null;
}

const AddFindingModal: React.FC<AddFindingModalProps> = ({ open, onClose, department, auditId, findingToEdit }) => {
  const [finding, setFinding] = useState("");
  const [criteria, setCriteria] = useState("");
  const [loading, setLoading] = useState(false);
  const addFinding = useAuditStore((s) => s.addFinding);
  const findingInputRef = useRef<HTMLTextAreaElement>(null);
  const accessToken = useAuthStore(s => s.accessToken);
  const user = useAuthStore(s => s.user);

  // Pre-fill fields if editing
  useEffect(() => {
    if (open && findingToEdit) {
      setFinding(findingToEdit.title || "");
      setCriteria(findingToEdit.criteria || "");
    } else if (open) {
      setFinding("");
      setCriteria("");
    }
  }, [open, findingToEdit]);

  useEffect(() => {
    if (open && findingInputRef.current) {
      findingInputRef.current.focus();
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (findingToEdit) {
        // Edit mode
        await updateFinding(findingToEdit.id, {
          title: finding,
          criteria,
          department,
        }, accessToken!);
        onClose();
      } else {
        // Add mode
        const response = await createFinding(auditId, {
          department,
          title: finding,
          description: finding, // or use a separate description field if needed
          criteria,
          attachments: [],
          createdById: user?.id
        }, accessToken!);
        // Do NOT call addFinding here; rely on real-time socket event
        setFinding("");
        setCriteria("");
        onClose();
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to save finding');
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm transition-all">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-0 animate-fadeIn">
        <form onSubmit={handleSubmit} className="flex flex-col">
          {/* Header */}
          <div className="px-6 pt-6 pb-2 border-b">
            <h2 className="text-xl font-bold text-gray-900">{findingToEdit ? 'Edit Audit Finding' : 'Add Audit Finding'}</h2>
            <p className="text-gray-500 text-sm mt-1">
              {findingToEdit
                ? <>Update the finding for <span className="font-semibold text-blue-700">{department}</span>.</>
                : <>Document a new finding for <span className="font-semibold text-blue-700">{department}</span>.</>}
            </p>
          </div>
          {/* Fields */}
          <div className="px-6 py-4 space-y-4">
            <div>
              <label htmlFor="finding" className="block text-sm font-medium text-gray-700 mb-1">Finding <span className="text-red-500">*</span></label>
              <textarea
                id="finding"
                ref={findingInputRef}
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 transition min-h-[80px] resize-vertical"
                value={finding}
                onChange={e => setFinding(e.target.value)}
                placeholder="Describe the finding..."
                required
                disabled={loading}
              />
            </div>
            <div>
              <label htmlFor="criteria" className="block text-sm font-medium text-gray-700 mb-1">Criteria Document Citation <span className="text-red-500">*</span></label>
              <input
                id="criteria"
                className="w-full border rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                value={criteria}
                onChange={e => setCriteria(e.target.value)}
                placeholder="e.g. ISO 9001:2015, Clause 8.2.3"
                required
                disabled={loading}
              />
            </div>
          </div>
          {/* Actions */}
          <div className="flex justify-end gap-2 px-6 pb-6 pt-2 border-t">
            <button
              type="button"
              className="px-4 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition flex items-center gap-2 disabled:opacity-60"
              disabled={loading || !finding.trim() || !criteria.trim()}
            >
              {loading && <span className="w-4 h-4 border-2 border-white border-t-blue-200 rounded-full animate-spin inline-block" />}
              {findingToEdit ? 'Save Changes' : 'Add Finding'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddFindingModal; 