'use client';
import React, { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useAuditStore } from "@/store/auditStore";
import { useAuthStore } from "@/store/authStore";
import AddFindingModal from "./AddFindingModal";
import { getFindingsByAudit, deleteFinding, commitFindings, hodReviewFinding, finishFindingsReview, updateFindingCategory, finishCategorization } from "@/api/findingService";
import { Button } from "@/components/ui/button";
import type { Finding, FindingCategory } from '@/types/audit';
import { getAuditById } from '@/api/auditService';
import { useSocket } from '@/context/SocketContext';
import { toast } from 'sonner';
// import { PencilIcon } from "@heroicons/react/24/outline"; // Uncomment if you use skeleton loaders

// Real-time findings update hook (can be extracted to a shared hook file)
function useFindingsRealtime(auditId: string) {
  const socket = useSocket();
  const addFinding = useAuditStore(s => s.addFinding);
  const updateFinding = useAuditStore(s => s.updateFinding);
  const removeFinding = useAuditStore(s => s.removeFinding);

  React.useEffect(() => {
    if (!socket || !auditId) return;
    const onCreated = (finding: any) => {
      if (finding.auditId === auditId) addFinding(finding);
    };
    const onUpdated = (finding: any) => {
      if (finding.auditId === auditId) updateFinding(finding);
    };
    const onDeleted = (id: string, auditIdEvent: string) => {
      if (auditIdEvent === auditId) removeFinding(id);
    };
    socket.on('findingCreated', onCreated);
    socket.on('findingUpdated', onUpdated);
    socket.on('findingDeleted', onDeleted);
    return () => {
      socket.off('findingCreated', onCreated);
      socket.off('findingUpdated', onUpdated);
      socket.off('findingDeleted', onDeleted);
    };
  }, [socket, auditId, addFinding, updateFinding, removeFinding]);
}

const FindingsPage = () => {
  const searchParams = useSearchParams();
  const auditId = searchParams.get("auditId") || "";
  const audit = useAuditStore((s) => s.currentAudit);
  const setCurrentAudit = useAuditStore((s) => s.setCurrentAudit);
  const accessToken = useAuthStore(s => s.accessToken);
  const user = useAuthStore(s => s.user);

  // Department/Scope selection state
  const [selectedDept, setSelectedDept] = useState(audit?.scope?.[0] || "");
  const [modalOpen, setModalOpen] = useState(false);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [findingToEdit, setFindingToEdit] = useState<Finding | null>(null);
  const [committing, setCommitting] = useState(false);
  const [committed, setCommitted] = useState(false);
  const [deptLocked, setDeptLocked] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [rejectModal, setRejectModal] = useState<{ open: boolean, findingId: string | null }>({ open: false, findingId: null });
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewFinished, setReviewFinished] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [categorizeOpen, setCategorizeOpen] = useState(false);
  const [categoryState, setCategoryState] = useState<Record<string, FindingCategory | ''>>({});
  const [savingCategories, setSavingCategories] = useState(false);
  const [categorizationFinished, setCategorizationFinished] = useState(false);
  const [finishingCategorization, setFinishingCategorization] = useState(false);

  // Restore audit context on reload
  useEffect(() => {
    if (!audit && auditId && accessToken) {
      getAuditById(auditId, accessToken)
        .then(res => {
          setCurrentAudit(res.audit);
        })
        .catch(err => setError(err.message || 'Failed to fetch audit context'));
    }
  }, [audit, auditId, accessToken, setCurrentAudit]);

  // Set selectedDept after audit is loaded
  useEffect(() => {
    if (audit && audit.scope && audit.scope.length > 0 && !selectedDept) {
      setSelectedDept(audit.scope[0]);
    }
  }, [audit, selectedDept]);

  // Fetch findings from backend when auditId or selectedDept changes
  useEffect(() => {
    if (!auditId || !selectedDept || !accessToken) return;
    setLoading(true);
    setError(null);
    getFindingsByAudit(auditId, accessToken)
      .then(res => {
        // Map backend fields to frontend Finding type
        const filtered = (res.findings || [])
          .filter((f: any) => f.department === selectedDept)
          .map((f: any) => ({
            ...f,
            finding: f.title || f.description || '',
            // Ensure status is typed as string (not just 'ACCEPTED' | 'REFUSED')
            status: f.status as 'PENDING' | 'UNDER_REVIEW' | 'ACCEPTED' | 'REFUSED',
          }));
        setFindings(filtered);
      })
      .catch(err => setError(err.message || 'Failed to fetch findings'))
      .finally(() => setLoading(false));
  }, [auditId, selectedDept, accessToken, audit]);

  // Auto-select audit and department from query params on first load
  useEffect(() => {
    const auditIdParam = searchParams.get('auditId');
    const deptParam = searchParams.get('department');
    if (auditIdParam && (!auditId || auditId !== auditIdParam) && accessToken) {
      setCurrentAudit(null); // Clear current audit to force re-fetch
      getAuditById(auditIdParam, accessToken).then(res => setCurrentAudit(res.audit));
    }
    if (deptParam && (!selectedDept || selectedDept !== deptParam)) {
      setSelectedDept(deptParam);
    }
  }, [searchParams, auditId, selectedDept, setCurrentAudit]);

  // Auto-open categorization modal if all findings reviewed and not finished, and user is creator of any finding in dept
  useEffect(() => {
    if (!selectedDept || !auditId || !user) return;
    const findingsForDept = findings.filter(f => f.department === selectedDept);
    const allReviewed = findingsForDept.length > 0 && findingsForDept.every(f => f.reviewed);
    const categorizationFinished = findingsForDept[0]?.categorizationFinished;
    const isCreator = findingsForDept.some(f => f.createdById === user.id);
    if (allReviewed && !categorizationFinished && !categorizeOpen && isCreator) {
      setCategorizeOpen(true);
    }
    // Debug logs
    if (typeof window !== 'undefined') {
      // eslint-disable-next-line no-console
      console.log('[FindingsPage] selectedAuditId:', auditId, 'selectedDept:', selectedDept, {
        findingsForDept,
        allReviewed,
        categorizationFinished,
        categorizeOpen,
        isCreator
      });
    }
  }, [selectedDept, auditId, findings, categorizeOpen, user]);

  // Robust HOD detection: case-insensitive, trimmed comparison
  const isHOD = useMemo(() => {
    const userDeptName = user?.department?.name?.trim().toLowerCase();
    const selectedDeptName = selectedDept?.trim().toLowerCase();
    const isHodRole = user?.roles?.some((r: any) => r.name === 'HOD');
    const isHodId = user?.department?.hodId === user?.id;
    const match = userDeptName && selectedDeptName && userDeptName === selectedDeptName;
    return isHodRole && isHodId && match;
  }, [user, selectedDept]);

  // Debug logs for diagnosis
  useEffect(() => {
    // Only log in browser
    if (typeof window !== 'undefined') {
      console.log('user', user);
      console.log('selectedDept', selectedDept);
      console.log('isHOD', isHOD);
      console.log('findings', findings);
    }
  }, [user, selectedDept, isHOD, findings]);

  // Lock department selector for HOD
  useEffect(() => {
    if (isHOD && user?.department?.name) {
      setSelectedDept(user.department.name);
      setDeptLocked(true);
    } else {
      setDeptLocked(false);
    }
  }, [isHOD, user]);

  // Check if all findings are reviewed (no PENDING)
  const allReviewed = useMemo(() => findings.length > 0 && findings.every(f => f.status !== 'PENDING'), [findings]);

  // Check if all reviewed findings have a category
  const allCategorized = useMemo(() =>
    findings.length > 0 && findings.filter(f => f.reviewed).every(f => f.category),
    [findings]
  );

  // Check if categorization is finished (any finding has categorizationFinished true)
  useEffect(() => {
    setCategorizationFinished(findings.some(f => f.categorizationFinished));
  }, [findings]);

  // Detect if user is team leader for this audit
  const isTeamLeader = useMemo(() => {
    if (!audit || !user) return false;
    return audit.teamMembers?.some(
      (tm) => tm.role === 'TEAM_LEADER' && tm.userId === user.id
    );
  }, [audit, user]);

  const handleDelete = async () => {
    if (!deleteId || !accessToken) return;
    setDeleting(true);
    try {
      await deleteFinding(deleteId, accessToken);
      setFindings(prev => prev.filter(f => f.id !== deleteId));
      setDeleteId(null);
      toast.success('Finding deleted');
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete finding');
    } finally {
      setDeleting(false);
    }
  };

  const handleEdit = (finding: Finding) => {
    setFindingToEdit(finding);
    setAddModalOpen(true);
  };

  const handleModalClose = () => {
    setAddModalOpen(false);
    setFindingToEdit(null);
  };

  const handleCommit = async () => {
    if (!auditId || !accessToken) return;
    setCommitting(true);
    try {
      await commitFindings(auditId, accessToken, selectedDept);
      setCommitted(true);
      toast.success(`Findings for ${selectedDept} committed and HOD notified.`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to commit findings');
    } finally {
      setCommitting(false);
    }
  };

  const handleAccept = async (findingId: string) => {
    if (!accessToken) return;
    setReviewingId(findingId);
    setReviewLoading(true);
    try {
      await hodReviewFinding(findingId, 'ACCEPTED', undefined, accessToken);
      setFindings(prev => prev.map(f => f.id === findingId ? { ...f, status: 'ACCEPTED' } : f));
      toast.success('Finding accepted');
    } catch (err: any) {
      toast.error(err.message || 'Failed to accept finding');
    } finally {
      setReviewingId(null);
      setReviewLoading(false);
    }
  };

  const handleReject = async () => {
    if (!accessToken || !rejectModal.findingId) return;
    setReviewingId(rejectModal.findingId);
    setReviewLoading(true);
    try {
      await hodReviewFinding(rejectModal.findingId, 'REFUSED', rejectReasonInput, accessToken);
      setFindings(prev => prev.map(f => f.id === rejectModal.findingId ? { ...f, status: 'REFUSED', hodFeedback: rejectReasonInput } : f));
      setRejectModal({ open: false, findingId: null });
      setRejectReasonInput('');
      toast.success('Finding rejected');
    } catch (err: any) {
      toast.error(err.message || 'Failed to reject finding');
    } finally {
      setReviewingId(null);
      setReviewLoading(false);
    }
  };

  const handleFinishReview = async () => {
    if (!auditId || !accessToken) return;
    setFinishing(true);
    try {
      await finishFindingsReview(auditId, selectedDept, accessToken);
      setReviewFinished(true);
      toast.success('Findings review finished and team notified.');
    } catch (err: any) {
      toast.error(err.message || 'Failed to finish findings review');
    } finally {
      setFinishing(false);
    }
  };

  // Open categorize modal and initialize state
  const handleOpenCategorize = () => {
    const initial: Record<string, FindingCategory | ''> = {};
    findings.filter(f => f.reviewed).forEach(f => {
      initial[f.id] = f.category || '';
    });
    setCategoryState(initial);
    setCategorizeOpen(true);
  };

  const handleCategoryChange = (findingId: string, value: FindingCategory | '') => {
    setCategoryState(prev => ({ ...prev, [findingId]: value }));
  };

  const handleSaveCategories = async () => {
    setSavingCategories(true);
    try {
      await Promise.all(
        findings.filter(f => f.reviewed).map(f => {
          const cat = categoryState[f.id];
          if (!cat || cat === f.category) return Promise.resolve();
          return updateFindingCategory(f.id, cat, accessToken!);
        })
      );
      toast.success('Categories saved!');
      setCategorizeOpen(false);
      // Optionally refetch findings here
    } catch (err: any) {
      toast.error(err.message || 'Failed to save categories');
    } finally {
      setSavingCategories(false);
    }
  };

  const handleFinishCategorization = async () => {
    if (!auditId || !accessToken) return;
    setFinishingCategorization(true);
    try {
      await finishCategorization(auditId, selectedDept, accessToken);
      setCategorizationFinished(true);
      toast.success('Categorization finished and MR notified.');
    } catch (err: any) {
      toast.error(err.message || 'Failed to finish categorization');
    } finally {
      setFinishingCategorization(false);
    }
  };

  useFindingsRealtime(auditId);

  const isCreator = findings.some(f => f.department === selectedDept && f.createdById === user?.id);

  // Add debug logs before return
  if (typeof window !== 'undefined') {
    // eslint-disable-next-line no-console
    console.log('[FindingsPage Debug]', {
      isCreator,
      allReviewed,
      allCategorized,
      categorizeOpen,
      isHOD,
      selectedDept,
      user,
      findings: findings.map(f => ({
        id: f.id,
        department: f.department,
        createdById: f.createdById,
        status: f.status,
        category: f.category
      }))
    });
  }

  return (
    <div className="max-w-5xl mx-auto py-8 px-4">
      {/* Header: Audit context */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-1">Audit Findings - HOD Review</h1>
        <div className="text-gray-600 text-sm">
          <span className="font-medium">Program:</span> {audit?.auditProgram?.title || "-"} <span className="mx-2">|</span>
          <span className="font-medium">Type:</span> {audit?.type || "-"} <span className="mx-2">|</span>
          <span className="font-medium">Audit #:</span> {audit?.auditNo || "-"} <span className="mx-2">|</span>
          <span className="font-medium">Department:</span> {selectedDept}
        </div>
      </div>

      {/* Scope/Department selection (mirrors checklist) */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-1">Select Department/Scope</label>
        {isHOD ? (
          <div className="w-full px-3 py-2 border rounded bg-gray-100 text-gray-700 cursor-not-allowed">
            {user?.department?.name}
          </div>
        ) : (
          <select
            className="w-full border rounded px-3 py-2"
            value={selectedDept}
            onChange={e => setSelectedDept(e.target.value)}
            disabled={deptLocked}
          >
            {audit?.scope?.map((dept, i) => (
              <option key={i} value={dept}>{dept}</option>
            ))}
          </select>
        )}
      </div>

      {/* Findings Table (mirrors checklist items) */}
      <div className="bg-white rounded shadow p-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold">Findings for: <span className="text-blue-700">{selectedDept}</span></h2>
          {!allReviewed && !categorizeOpen && !isHOD && (
            <button
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition"
              onClick={() => setAddModalOpen(true)}
              disabled={committed}
            >
              Add Finding
            </button>
          )}
        </div>
        {loading ? (
          <div className="text-center text-gray-500 py-8">Loading findings...</div>
        ) : error ? (
          <div className="text-center text-red-500 py-8">{error}</div>
        ) : (
          <table className="min-w-full text-sm">
            <thead>
              <tr className="bg-gray-100">
                <th className="px-3 py-2 text-left">SN</th>
                <th className="px-3 py-2 text-left">Finding</th>
                <th className="px-3 py-2 text-left">Criteria Document Citation</th>
                <th className="px-3 py-2 text-left">Status</th>
                <th className="px-3 py-2 text-left">HOD Feedback</th>
                <th className="px-3 py-2 text-left">Category</th>
                <th className="px-3 py-2 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {findings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center text-gray-400 py-8">No findings yet for this department.</td>
                </tr>
              ) : (
                findings.map((f, idx) => (
                  <tr key={f.id} className="border-b last:border-0">
                    <td className="px-3 py-2">{idx + 1}</td>
                    <td className="px-3 py-2">{f.finding}</td>
                    <td className="px-3 py-2">{f.criteria}</td>
                    <td className="px-3 py-2">
                      <span className={
                        f.status === 'ACCEPTED' ? 'text-teal-600 font-semibold' :
                        f.status === 'REFUSED' ? 'text-red-700 font-semibold' :
                        'text-yellow-700 font-semibold'
                      }>
                        {f.status}
                      </span>
                    </td>
                    <td className="px-3 py-2">{f.hodFeedback || '-'}</td>
                    <td className="px-3 py-2">{f.category || '-'}</td>
                    <td className="px-3 py-2 flex gap-2">
                      {/* HOD Review Actions */}
                      {isHOD && (f.status === 'PENDING' || f.status === 'UNDER_REVIEW') && (
                        <>
                          <button
                            className="px-2 py-1 rounded bg-green-600 text-white hover:bg-green-700 disabled:opacity-60"
                            onClick={() => handleAccept(f.id)}
                            disabled={reviewingId === f.id || reviewLoading}
                          >
                            {reviewingId === f.id && reviewLoading ? 'Accepting...' : 'Accept'}
                          </button>
                          <button
                            className="px-2 py-1 rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-60"
                            onClick={() => setRejectModal({ open: true, findingId: f.id })}
                            disabled={reviewingId === f.id || reviewLoading}
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {isHOD && (f.status === 'ACCEPTED' || f.status === 'REFUSED') && (
                        <span role="img" aria-label="Reviewed">✔️</span>
                      )}
                      {/* Non-HOD edit/delete actions */}
                      {!isHOD && !committed && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Edit finding"
                            onClick={() => handleEdit(f)}
                            disabled={committed}
                          >
                            <span role="img" aria-label="Edit" className="text-blue-500 text-lg">✏️</span>
                          </Button>
                          <button
                            className="text-red-600 hover:underline"
                            onClick={() => setDeleteId(f.id)}
                            aria-label="Delete finding"
                            disabled={committed}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
        {/* Commit/Finish Button and Info Box BELOW the table */}
        {!allReviewed && !categorizeOpen && !isHOD && (
          <div className="flex flex-col items-end mt-6">
            {reviewFinished && (
              <div className="mb-4 text-blue-700 bg-blue-100 border border-blue-300 rounded px-4 py-2 w-full">
                Findings review for <span className="font-semibold">{selectedDept}</span> is finished. Team has been notified.
              </div>
            )}
            <button
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition disabled:opacity-60"
              onClick={handleCommit}
              disabled={committing || committed || findings.length === 0}
            >
              {committing
                ? `Committing...`
                : committed
                  ? `Findings for ${selectedDept} Committed`
                  : `Commit Findings for ${selectedDept}`}
            </button>
          </div>
        )}
        {/* HOD Finish Review Action: always show when allReviewed and not finished */}
        {isHOD && findings.length > 0 && findings.every(f => f.status === 'ACCEPTED' || f.status === 'REFUSED') && !reviewFinished && !categorizeOpen && (
          <div className="flex flex-col items-end mt-6">
            <button
              className="bg-purple-700 text-white px-4 py-2 rounded hover:bg-purple-800 transition disabled:opacity-60"
              onClick={handleFinishReview}
              disabled={finishing}
            >
              {finishing ? 'Finishing...' : 'Finish Review'}
            </button>
          </div>
        )}
        {/* HOD Review Finished Banner */}
        {isHOD && reviewFinished && (
          <div className="mb-4 text-blue-700 bg-blue-100 border border-blue-300 rounded px-4 py-2 w-full mt-6">
            Findings review for <span className="font-semibold">{selectedDept}</span> is finished. Team has been notified.
          </div>
        )}
      </div>
      <AddFindingModal
        open={addModalOpen}
        onClose={handleModalClose}
        department={selectedDept}
        auditId={auditId}
        findingToEdit={findingToEdit}
      />
      {/* Delete Confirmation Dialog */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
          <div className="bg-white rounded shadow-lg p-6 w-full max-w-sm">
            <h3 className="text-lg font-semibold mb-2">Delete Finding?</h3>
            <p className="mb-4 text-gray-700">Are you sure you want to delete this finding? This action cannot be undone.</p>
            <div className="flex justify-end gap-2">
              <button
                className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300"
                onClick={() => setDeleteId(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                onClick={handleDelete}
                disabled={deleting}
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Reject Reason Modal */}
      {rejectModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
          <div className="bg-white rounded shadow-lg p-6 w-full max-w-sm">
            <h3 className="text-lg font-semibold mb-2">Reject Finding</h3>
            <p className="mb-4 text-gray-700">Please provide a reason for rejection:</p>
            <textarea
              className="w-full border rounded px-3 py-2 mb-4"
              value={rejectReasonInput}
              onChange={e => setRejectReasonInput(e.target.value)}
              rows={3}
              placeholder="Reason for rejection..."
              disabled={reviewLoading}
            />
            <div className="flex justify-end gap-2">
              <button
                className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300"
                onClick={() => setRejectModal({ open: false, findingId: null })}
                disabled={reviewLoading}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 rounded bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
                onClick={handleReject}
                disabled={reviewLoading || !rejectReasonInput.trim()}
              >
                {reviewLoading ? 'Rejecting...' : 'Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Categorize Findings Button */}
      {allReviewed && !allCategorized && !categorizeOpen && isCreator && !isHOD && (
        <div className="flex flex-col items-end mt-6">
          <button
            className="bg-indigo-700 text-white px-4 py-2 rounded hover:bg-indigo-800 transition disabled:opacity-60"
            onClick={handleOpenCategorize}
          >
            Categorize Findings
          </button>
        </div>
      )}
      {/* Categorization Modal */}
      {categorizeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
          <div className="bg-white rounded shadow-lg p-6 w-full max-w-2xl">
            <h3 className="text-xl font-bold mb-4">Categorize Findings</h3>
            <table className="min-w-full text-sm mb-4">
              <thead>
                <tr className="bg-gray-100">
                  <th className="px-3 py-2 text-left">Finding</th>
                  <th className="px-3 py-2 text-left">Status</th>
                  <th className="px-3 py-2 text-left">Current Category</th>
                  <th className="px-3 py-2 text-left">Set Category</th>
                </tr>
              </thead>
              <tbody>
                {findings.filter(f => f.reviewed).map(f => (
                  <tr key={f.id} className="border-b last:border-0">
                    <td className="px-3 py-2">{f.finding}</td>
                    <td className="px-3 py-2">
                      <span className={
                        f.status === 'ACCEPTED' ? 'text-green-700 font-semibold' :
                        f.status === 'REFUSED' ? 'text-red-700 font-semibold' :
                        'text-yellow-700 font-semibold'
                      }>
                        {f.status}
                      </span>
                    </td>
                    <td className="px-3 py-2">{f.category || '-'}</td>
                    <td className="px-3 py-2">
                      <select
                        className="border rounded px-2 py-1"
                        value={categoryState[f.id] || ''}
                        onChange={e => handleCategoryChange(f.id, e.target.value as FindingCategory)}
                      >
                        <option value="">Select...</option>
                        <option value="COMPLIANCE">Compliance</option>
                        <option value="IMPROVEMENT">Improvement</option>
                        <option value="NON_CONFORMITY">Non-Conformity</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex justify-end gap-2">
              <button
                className="px-4 py-2 rounded bg-gray-200 hover:bg-gray-300"
                onClick={() => setCategorizeOpen(false)}
                disabled={savingCategories}
              >
                Cancel
              </button>
              <button
                className="px-4 py-2 rounded bg-indigo-700 text-white hover:bg-indigo-800 disabled:opacity-50"
                onClick={handleSaveCategories}
                disabled={savingCategories || findings.filter(f => f.reviewed).some(f => !categoryState[f.id])}
              >
                {savingCategories ? 'Saving...' : 'Save Categories'}
              </button>
            </div>
          </div>
        </div>
      )}
      {allReviewed && allCategorized && !categorizationFinished && !categorizeOpen && isTeamLeader && !isHOD && (
        <div className="flex flex-col items-end mt-6">
          <button
            className="bg-green-700 text-white px-4 py-2 rounded hover:bg-green-800 transition disabled:opacity-60"
            onClick={handleFinishCategorization}
            disabled={finishingCategorization}
          >
            {finishingCategorization ? 'Finishing...' : 'Finish Categorization'}
          </button>
        </div>
      )}
      {categorizationFinished && (
        <div className="mt-6 text-green-800 bg-green-100 border border-green-300 rounded px-4 py-2">
          Categorization for <span className="font-semibold">{selectedDept}</span> is finished. MR has been notified.
        </div>
      )}
    </div>
  );
};

export default FindingsPage; 