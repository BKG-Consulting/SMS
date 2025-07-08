import React from "react";

interface MRReviewPanelProps {
  isReview: boolean;
  isMR: boolean;
  auditPlan: any;
  submitting: boolean;
  declineModal: boolean;
  declineReason: string;
  setDeclineModal: (open: boolean) => void;
  setDeclineReason: (reason: string) => void;
  onApprove: () => void;
  onDecline: () => void;
}

const MRReviewPanel: React.FC<MRReviewPanelProps> = ({
  isReview,
  isMR,
  auditPlan,
  submitting,
  declineModal,
  declineReason,
  setDeclineModal,
  setDeclineReason,
  onApprove,
  onDecline,
}) => {
  if (!(isReview && isMR && auditPlan?.status === "SUBMITTED")) return null;

  return (
    <>
      <div className="bg-white border border-blue-200 rounded-lg p-6 mb-8 shadow flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="text-lg font-semibold text-blue-700 mb-1">Audit Plan Review Required</div>
          <div className="text-gray-700 text-sm mb-2">Please review the audit plan and timetable below. Approve if everything is in order, or decline with a reason.</div>
        </div>
        <div className="flex gap-2">
          <button
            className="bg-green-600 hover:bg-green-700 text-white font-semibold px-4 py-2 rounded disabled:opacity-60"
            onClick={onApprove}
            disabled={submitting}
          >
            {submitting ? "Approving..." : "Approve"}
          </button>
          <button
            className="bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2 rounded disabled:opacity-60"
            onClick={() => setDeclineModal(true)}
            disabled={submitting}
          >
            Decline
          </button>
        </div>
      </div>
      {declineModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md">
            <div className="font-semibold text-lg mb-2">Decline Audit Plan</div>
            <div className="mb-2 text-gray-700">Please provide a reason for declining this audit plan:</div>
            <textarea
              className="w-full border rounded p-2 mb-4"
              rows={3}
              value={declineReason}
              onChange={e => setDeclineReason(e.target.value)}
              disabled={submitting}
            />
            <div className="flex gap-2 justify-end">
              <button
                className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300"
                onClick={() => { setDeclineModal(false); setDeclineReason(""); }}
                disabled={submitting}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-60"
                onClick={onDecline}
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Submit"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default MRReviewPanel; 