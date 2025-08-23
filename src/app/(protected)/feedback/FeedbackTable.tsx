import React, { useState } from "react";
import { Feedback } from "./page";
import { Loader2, Star } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

interface FeedbackTableProps {
  feedbacks: Feedback[];
  loading: boolean;
  error: string | null;
}

export const FeedbackTable: React.FC<FeedbackTableProps> = ({ feedbacks, loading, error }) => {
  const [selected, setSelected] = useState<Feedback | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const openModal = (fb: Feedback) => {
    setSelected(fb);
    setModalOpen(true);
  };
  const closeModal = () => {
    setModalOpen(false);
    setSelected(null);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-40">
        <Loader2 className="animate-spin h-6 w-6 text-cyan-600" />
        <span className="ml-2 text-cyan-700 font-medium">Loading feedback...</span>
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex items-center justify-center h-40">
        <span className="text-red-600 font-medium">{error}</span>
      </div>
    );
  }
  if (!feedbacks.length) {
    return (
      <div className="flex flex-col items-center justify-center h-40 text-gray-500">
        <span className="text-2xl mb-2">📝</span>
        <span>No feedback submitted yet.</span>
      </div>
    );
  }
  return (
    <>
      <div className="overflow-x-auto rounded-lg shadow border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">Origin</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">Category</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">Subject</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">Source</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">Department</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase">Date</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {feedbacks.map((fb) => (
              <tr key={fb.id} className="hover:bg-gray-50 dark:hover:bg-gray-800 transition">
                <td className="px-4 py-2 text-sm text-gray-900 dark:text-gray-100">{fb.origin}</td>
                <td className="px-4 py-2 text-sm text-cyan-700 dark:text-cyan-400 font-medium">{fb.category}</td>
                <td className="px-4 py-2 text-sm text-gray-900 dark:text-gray-100">{fb.subject}</td>
                <td className="px-4 py-2 text-sm text-gray-900 dark:text-gray-100">{fb.source === "OTHER" ? fb.sourceDetail || "Other" : fb.source}</td>
                <td className="px-4 py-2 text-sm text-gray-900 dark:text-gray-100">{fb.department?.name || "-"}</td>
                <td className="px-4 py-2 text-sm text-gray-500">{new Date(fb.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-2 text-right">
                  <div className="flex items-center space-x-2">
                    <button
                      className="text-cyan-600 hover:underline text-sm font-medium"
                      onClick={() => openModal(fb)}
                      aria-label="View feedback details"
                    >
                      View
                    </button>
                    <a
                      href={`/feedback/${fb.id}`}
                      className="text-blue-600 hover:underline text-sm font-medium"
                      aria-label="Open feedback detail page"
                    >
                      Details
                    </a>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Dialog open={modalOpen} onOpenChange={open => { if (!open) closeModal(); }}>
        <DialogContent className="max-w-lg w-full p-0 bg-white dark:bg-gray-900">
          {selected && (
            <div className="p-6">
              <DialogHeader>
                <DialogTitle className="text-2xl font-bold mb-2">Feedback Details</DialogTitle>
                <DialogDescription className="mb-4 text-gray-500 dark:text-gray-400">
                  Submitted on {new Date(selected.createdAt).toLocaleString()}
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <span className="block text-xs text-gray-500">Origin</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">{selected.origin}</span>
                </div>
                <div>
                  <span className="block text-xs text-gray-500">Category</span>
                  <span className="font-medium text-cyan-700 dark:text-cyan-400">{selected.category}</span>
                </div>
                <div>
                  <span className="block text-xs text-gray-500">Subject</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">{selected.subject}</span>
                </div>
                <div>
                  <span className="block text-xs text-gray-500">Source</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">
                    {selected.source === "OTHER" ? (selected.sourceDetail || "Other") : selected.source}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-gray-500">Department</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">{selected.department?.name || "-"}</span>
                </div>
                <div>
                  <span className="block text-xs text-gray-500">Rating</span>
                  <span className="flex items-center gap-1">
                    {[1,2,3,4,5].map(star => (
                      <Star key={star} className="h-4 w-4" fill={star <= (selected.rating || 0) ? "#facc15" : "none"} stroke={star <= (selected.rating || 0) ? "#facc15" : "#d1d5db"} />
                    ))}
                  </span>
                </div>
                <div className="md:col-span-2">
                  <span className="block text-xs text-gray-500">Created By</span>
                  <span className="font-medium text-gray-900 dark:text-gray-100">
                    {selected.createdBy ? `${selected.createdBy.firstName} ${selected.createdBy.lastName} (${selected.createdBy.email})` : "Anonymous"}
                  </span>
                </div>
              </div>
              <div className="mb-2">
                <span className="block text-xs text-gray-500 mb-1">Message</span>
                <div className="whitespace-pre-line rounded bg-gray-50 dark:bg-gray-800 p-3 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-700">
                  {selected.message}
                </div>
              </div>
              <div className="flex justify-end pt-2">
                <button
                  className="px-4 py-2 rounded bg-cyan-600 hover:bg-cyan-700 text-white font-semibold shadow"
                  onClick={closeModal}
                  autoFocus
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}; 