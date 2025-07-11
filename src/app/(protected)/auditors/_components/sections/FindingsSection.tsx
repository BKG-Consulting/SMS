import React, { useEffect, useState, useMemo, useCallback } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { toast } from 'sonner';
import { useAuthStore } from "@/store/authStore";
import AddFindingModal from "../../findings/AddFindingModal";
import { getFindingsByAudit, updateFinding, deleteFinding, commitFindings, finishCategorization } from "@/api/findingService";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useRouter } from "next/navigation";

// Rename to avoid type conflict
interface FindingsAssignedAudit {
  auditId: string;
  title: string;
  scope: string[];
}

interface FindingsSectionProps {
  assignedAudits?: FindingsAssignedAudit[];
}

// Helper function to compute analysis
function computeAuditAnalysis(findings: any[], department?: string) {
  // Filter findings by department if provided
  const filtered = department ? findings.filter(f => f.department === department) : findings;
  const total = filtered.length;
  // Group by category
  const categories = [
    { key: 'COMPLIANCE', label: 'POSITIVES' },
    { key: 'IMPROVEMENT', label: 'OBSERVATIONS' },
    { key: 'NON_CONFORMITY', label: 'NON CONFORMITIES' },
  ];
  return categories.map(cat => {
    const catFindings = filtered.filter(f => f.category === cat.key);
    const count = catFindings.length;
    const percent = total > 0 ? (count / total * 100) : 0;
    // Closed and pending logic
    let closed = null, pending = null;
    if (cat.key === 'IMPROVEMENT' || cat.key === 'NON_CONFORMITY') {
      closed = catFindings.filter(f => f.status === 'ACCEPTED' || f.status === 'CLOSED').length;
      pending = catFindings.filter(f => f.status !== 'ACCEPTED' && f.status !== 'CLOSED').length;
    }
    return {
      type: cat.label,
      category: cat.key,
      count,
      percent: Number(percent.toFixed(2)),
      closed,
      pending,
    };
  });
}

export default function FindingsSection({ assignedAudits = [] }: FindingsSectionProps) {
  const { accessToken } = useAuthStore();
  const router = useRouter();
  // Log assignedAudits for debugging
  useEffect(() => {
    console.log('assignedAudits:', assignedAudits);
  }, [assignedAudits]);
  // Use auditId as the selected value
  const [selectedAuditId, setSelectedAuditId] = useState<string | null>(null);
  const [findings, setFindings] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addDept, setAddDept] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Modal state for viewing/editing findings
  const [viewDept, setViewDept] = useState<string | null>(null);
  const [editFinding, setEditFinding] = useState<any | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [deletingFindingId, setDeletingFindingId] = useState<string | null>(null);

  // Add a state for readOnly for the modal
  const [modalReadOnly, setModalReadOnly] = useState(false);

  // State for categorization modal
  const [categorizeOpen, setCategorizeOpen] = useState(false);
  const [categoryState, setCategoryState] = useState<Record<string, string>>({});
  const [savingCategories, setSavingCategories] = useState(false);
  const [finishingCategorization, setFinishingCategorization] = useState(false);
  const [categorizationFinished, setCategorizationFinished] = useState(false);
  const [categorizeDept, setCategorizeDept] = useState<string | null>(null);

  // Find the selected audit object by auditId
  const selectedAudit = useMemo(() => assignedAudits?.find((a: FindingsAssignedAudit) => a.auditId === selectedAuditId) || null, [assignedAudits, selectedAuditId]);

  // Fetch findings for selected audit
  useEffect(() => {
    if (!selectedAudit || !selectedAudit.auditId || !accessToken) return;
    setLoading(true);
    setError(null);
    getFindingsByAudit(selectedAudit.auditId, accessToken)
      .then((data) => setFindings(data.findings || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [selectedAudit, accessToken]);

  // Map: department -> finding (if exists)
  const deptFindingMap = useMemo(() => {
    const map: Record<string, any> = {};
    findings.forEach(f => {
      if (f.department) map[f.department] = f;
    });
    return map;
  }, [findings]);

  // Handler for Add Finding
  const handleAddFinding = (dept: string) => {
    setAddDept(dept);
    setShowAddModal(true);
  };

  // After adding a finding, refetch
  const handleFindingAdded = () => {
    setShowAddModal(false);
    setAddDept(null);
    if (selectedAudit && selectedAudit.auditId && accessToken) {
      setLoading(true);
      getFindingsByAudit(selectedAudit.auditId, accessToken)
        .then((data) => setFindings(data.findings || []))
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    }
  };

  // Handler: open findings modal for department
  const openFindingsModal = (dept: string, readOnly: boolean = false) => {
    setViewDept(dept);
    setEditFinding(null);
    setEditForm({});
    setDeletingFindingId(null);
    setModalReadOnly(readOnly);
  };
  const closeFindingsModal = () => {
    setViewDept(null);
    setEditFinding(null);
    setEditForm({});
    setDeletingFindingId(null);
  };

  // Handler: start editing a finding
  const handleEditFinding = (finding: any) => {
    setEditFinding(finding);
    setEditForm({
      title: finding.title,
      description: finding.description,
      criteria: finding.criteria,
    });
  };
  // Handler: save edited finding
  const handleSaveEditFinding = async () => {
    if (!editFinding || !selectedAudit || !accessToken) return;
    setLoading(true);
    try {
      await updateFinding(editFinding.id, editForm, accessToken);
      toast.success("Finding updated");
      // Refresh findings
      const data = await getFindingsByAudit(selectedAudit.auditId, accessToken);
      setFindings(data.findings || []);
      setEditFinding(null);
      setEditForm({});
    } catch (err: any) {
      toast.error(err.message || "Failed to update finding");
    } finally {
      setLoading(false);
    }
  };
  // Handler: delete finding
  const handleDeleteFinding = async (findingId: string) => {
    if (!selectedAudit || !accessToken) return;
    setLoading(true);
    try {
      await deleteFinding(findingId, accessToken);
      toast.success("Finding deleted");
      // Refresh findings
      const data = await getFindingsByAudit(selectedAudit.auditId, accessToken);
      setFindings(data.findings || []);
      setDeletingFindingId(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete finding");
    } finally {
      setLoading(false);
    }
  };
  // Handler: commit findings for department
  const handleCommitFindings = async (dept: string) => {
    if (!selectedAudit || !selectedAudit.auditId || !accessToken) return;
    setLoading(true);
    setError(null);
    try {
      await commitFindings(selectedAudit.auditId, accessToken, dept);
      toast.success(`Findings for ${dept} committed successfully!`);
      // Refresh findings
      const data = await getFindingsByAudit(selectedAudit.auditId, accessToken);
      setFindings(data.findings || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to commit findings');
    } finally {
      setLoading(false);
    }
  };

  // Handler: open categorize modal for department
  const handleOpenCategorize = useCallback((dept: string) => {
    setCategorizeDept(dept);
    // Initialize category state for all reviewed findings in this dept
    const reviewedFindings = findings.filter(f => f.department === dept && f.reviewed);
    const initial: Record<string, string> = {};
    reviewedFindings.forEach(f => {
      initial[f.id] = f.category || '';
    });
    setCategoryState(initial);
    setCategorizeOpen(true);
  }, [findings]);

  // Handler: change category for a finding
  const handleCategoryChange = (findingId: string, value: string) => {
    setCategoryState(prev => ({ ...prev, [findingId]: value }));
  };

  // Handler: save categories
  const handleSaveCategories = async () => {
    if (!categorizeDept || !accessToken) return;
    setSavingCategories(true);
    try {
      const reviewedFindings = findings.filter(f => f.department === categorizeDept && f.reviewed);
      await Promise.all(
        reviewedFindings.map(f => {
          const cat = categoryState[f.id];
          if (!cat || cat === f.category) return Promise.resolve();
          return updateFinding(f.id, { category: cat }, accessToken);
        })
      );
      toast.success('Categories saved!');
      // Do NOT close the modal here; allow user to finish categorization
      // Optionally refetch findings
      if (selectedAudit && selectedAudit.auditId && accessToken) {
        setLoading(true);
        getFindingsByAudit(selectedAudit.auditId, accessToken)
          .then((data) => setFindings(data.findings || []))
          .catch((err) => setError(err.message))
          .finally(() => setLoading(false));
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to save categories');
    } finally {
      setSavingCategories(false);
    }
  };

  // Handler: finish categorization
  const handleFinishCategorization = async () => {
    if (!selectedAudit || !categorizeDept || !accessToken) return;
    setFinishingCategorization(true);
    try {
      await finishCategorization(selectedAudit.auditId, categorizeDept, accessToken);
      setCategorizationFinished(true);
      toast.success('Categorization finished and MR notified.');
      setCategorizeOpen(false); // Only close modal here
      // Optionally refetch findings
      setLoading(true);
      getFindingsByAudit(selectedAudit.auditId, accessToken)
        .then((data) => setFindings(data.findings || []))
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    } catch (err: any) {
      toast.error(err.message || 'Failed to finish categorization');
    } finally {
      setFinishingCategorization(false);
    }
  };

  // Handler for Analyze (department or all)
  const handleAnalyze = (dept?: string) => {
    if (!selectedAudit) return;
    // Pass auditId and department as query params
    const params = new URLSearchParams();
    params.set('auditId', selectedAudit.auditId);
    if (dept) params.set('department', dept);
    router.push(`/auditors/audit-analysis?${params.toString()}`);
  };

  if (!assignedAudits || assignedAudits.length === 0) {
    return <div className="p-4 text-gray-500">No assigned audits found.</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Findings
        </CardTitle>
        <CardDescription>
          Record and track findings for your assigned audits. Select an audit to view department progress and add findings.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Audit Selector */}
        <div className="mb-4">
          <Select value={selectedAuditId ?? undefined} onValueChange={setSelectedAuditId}>
            <SelectTrigger>
              <SelectValue placeholder="Select Audit" />
            </SelectTrigger>
            <SelectContent>
              {assignedAudits.map((a: FindingsAssignedAudit) => (
                <SelectItem key={a.auditId} value={a.auditId}>{a.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {/* Department Findings Workflow Table */}
        {selectedAudit && (
          <div className="overflow-x-auto bg-slate-50 dark:bg-slate-900 rounded-lg shadow-sm border border-slate-200 mb-6">
            {/* Analyze All Button */}
            {findings.length > 0 && (
              <div className="flex justify-end mb-2">
                <Button variant="outline" onClick={() => handleAnalyze(undefined)}>
                  Analyze All Findings
                </Button>
              </div>
            )}
            <table className="min-w-full text-sm">
              <thead className="bg-slate-100 dark:bg-slate-800">
                <tr>
                  <th className="px-3 py-2 text-left">Department</th>
                  <th className="px-3 py-2 text-left"># Findings</th>
                  <th className="px-3 py-2 text-left">Status</th>
                  <th className="px-3 py-2 text-left">Last Updated</th>
                  <th className="px-3 py-2 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {selectedAudit.scope.map((dept: string) => {
                  // All findings for this department
                  const findingsForDept = findings.filter(f => f.department === dept);
                  const count = findingsForDept.length;
                  // Find the latest updatedAt or createdAt
                  const lastUpdated = findingsForDept.length
                    ? new Date(Math.max(...findingsForDept.map(f => new Date(f.updatedAt || f.createdAt).getTime())))
                    : null;
                  // Determine status
                  let status: string = 'Draft';
                  let canAdd = false, canCommit = false, canCategorize = false, readOnly = false;
                  if (count === 0) {
                    status = 'Draft';
                    canAdd = true;
                  } else {
                    // Use the first finding as representative
                    const f = findingsForDept[0];
                    const allReviewed = findingsForDept.length > 0 && findingsForDept.every(ff => ff.reviewed);
                    if (f.categorizationFinished) {
                      status = 'Categorized';
                      readOnly = true;
                    } else if (allReviewed) {
                      status = 'Reviewed';
                      canCategorize = true;
                      readOnly = true;
                    } else if (f.status === 'UNDER_REVIEW' || f.status === 'ACCEPTED' || f.status === 'REFUSED') {
                      status = f.status === 'UNDER_REVIEW' ? 'Under Review' : (f.status === 'ACCEPTED' ? 'Accepted' : 'Refused');
                      readOnly = true;
                    } else if (f.status === 'PENDING' || f.status === 'DRAFT') {
                      status = 'Pending';
                      canAdd = true;    // Allow adding more findings
                      canCommit = true; // Allow committing
                    } else {
                      status = 'Draft';
                      canAdd = true;
                    }
                  }
                  // Badge color
                  const statusColor =
                    status === 'Draft' ? 'bg-gray-100 text-gray-700' :
                    status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                    status === 'Under Review' ? 'bg-blue-100 text-blue-800' :
                    status === 'Reviewed' ? 'bg-green-100 text-green-800' :
                    status === 'Categorized' ? 'bg-purple-100 text-purple-800' :
                    status === 'Accepted' ? 'bg-green-100 text-green-800' :
                    status === 'Refused' ? 'bg-red-100 text-red-800' :
                    'bg-gray-100 text-gray-700';
                  return (
                    <tr key={dept} className="border-b last:border-0">
                      <td className="px-3 py-2 font-medium">{dept}</td>
                      <td className="px-3 py-2">{count}</td>
                      <td className="px-3 py-2">
                        <span className={`inline-block rounded px-2 py-1 text-xs font-semibold ${statusColor}`}>{status}</span>
                      </td>
                      <td className="px-3 py-2">{lastUpdated ? lastUpdated.toLocaleDateString() : '-'}</td>
                      <td className="px-3 py-2 flex gap-2">
                        {/* Only show Add/Commit if not readOnly */}
                        {!readOnly && canAdd && (
                          <Button size="sm" onClick={() => handleAddFinding(dept)}>
                            Add Finding
                          </Button>
                        )}
                        {!readOnly && canCommit && (
                          <Button size="sm" variant="secondary" onClick={() => handleCommitFindings(dept)} disabled={loading}>
                            Commit
                          </Button>
                        )}
                        {/* Always show View Findings if there are findings */}
                        {count > 0 && (
                          <Button size="sm" variant="outline" onClick={() => openFindingsModal(dept, readOnly)}>
                            View Findings
                          </Button>
                        )}
                        {canCategorize && (
                          <Button size="sm" variant="outline" onClick={() => handleOpenCategorize(dept)}>
                            Categorize
                          </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => handleAnalyze(dept)}>
                          Analyze
                        </Button>
                        {!canAdd && !canCommit && !canCategorize && <span className="text-green-600">✔</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {error && <div className="text-red-500 mt-2">{error}</div>}
        {loading && <div>Loading findings...</div>}
        {/* Add Finding Modal */}
        {showAddModal && addDept && selectedAudit && (
          <AddFindingModal
            open={showAddModal}
            auditId={selectedAudit.auditId}
            department={addDept}
            onClose={() => {
              handleFindingAdded();
            }}
          />
        )}
        {/* Modal for viewing/editing findings for a department */}
        <Dialog open={!!viewDept} onOpenChange={closeFindingsModal}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Findings for {viewDept}</DialogTitle>
            </DialogHeader>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr>
                    <th className="px-2 py-1 text-left">Title</th>
                    <th className="px-2 py-1 text-left">Description</th>
                    <th className="px-2 py-1 text-left">Criteria</th>
                    <th className="px-2 py-1 text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {findings.filter(f => f.department === viewDept).map(finding => (
                    <tr key={finding.id}>
                      <td className="px-2 py-1">
                        {editFinding && editFinding.id === finding.id && !modalReadOnly ? (
                          <Input
                            value={editForm.title}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEditForm({ ...editForm, title: e.target.value })}
                          />
                        ) : (
                          finding.title
                        )}
                      </td>
                      <td className="px-2 py-1">
                        {editFinding && editFinding.id === finding.id && !modalReadOnly ? (
                          <Textarea
                            value={editForm.description}
                            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setEditForm({ ...editForm, description: e.target.value })}
                          />
                        ) : (
                          finding.description
                        )}
                      </td>
                      <td className="px-2 py-1">
                        {editFinding && editFinding.id === finding.id && !modalReadOnly ? (
                          <Input
                            value={editForm.criteria}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEditForm({ ...editForm, criteria: e.target.value })}
                          />
                        ) : (
                          finding.criteria
                        )}
                      </td>
                      <td className="px-2 py-1 flex gap-2">
                        {/* Only allow edit/delete if not readOnly */}
                        {!modalReadOnly && editFinding && editFinding.id === finding.id ? (
                          <>
                            <Button size="sm" onClick={handleSaveEditFinding} disabled={loading}>
                              Save
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => setEditFinding(null)}>
                              Cancel
                            </Button>
                          </>
                        ) : !modalReadOnly ? (
                          <>
                            <Button size="sm" variant="outline" onClick={() => handleEditFinding(finding)}>
                              Edit
                            </Button>
                            <Button size="sm" variant="destructive" onClick={() => setDeletingFindingId(finding.id)}>
                              Delete
                            </Button>
                          </>
                        ) : null}
                        {/* Delete confirmation */}
                        {!modalReadOnly && deletingFindingId === finding.id && (
                          <Dialog open={true} onOpenChange={() => setDeletingFindingId(null)}>
                            <DialogContent>
                              <DialogHeader>
                                <DialogTitle>Delete Finding</DialogTitle>
                              </DialogHeader>
                              <div>Are you sure you want to delete this finding?</div>
                              <DialogFooter>
                                <Button variant="outline" onClick={() => setDeletingFindingId(null)}>
                                  Cancel
                                </Button>
                                <Button variant="destructive" onClick={() => handleDeleteFinding(finding.id)} disabled={loading}>
                                  Delete
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={closeFindingsModal}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        {/* Categorization Modal */}
        {categorizeOpen && categorizeDept && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
            <div className="bg-white rounded shadow-lg p-6 w-full max-w-2xl">
              <h3 className="text-xl font-bold mb-4">Categorize Findings for {categorizeDept}</h3>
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
                  {findings.filter(f => f.department === categorizeDept && f.reviewed).map(f => (
                    <tr key={f.id} className="border-b last:border-0">
                      <td className="px-3 py-2">{f.title || f.description || '-'}</td>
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
                          onChange={e => handleCategoryChange(f.id, e.target.value)}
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
                  disabled={savingCategories || finishingCategorization}
                >
                  Cancel
                </button>
                <button
                  className="px-4 py-2 rounded bg-indigo-700 text-white hover:bg-indigo-800 disabled:opacity-50"
                  onClick={handleSaveCategories}
                  disabled={savingCategories || findings.filter(f => f.department === categorizeDept && f.reviewed).some(f => !categoryState[f.id])}
                >
                  {savingCategories ? 'Saving...' : 'Save Categories'}
                </button>
                <button
                  className="px-4 py-2 rounded bg-green-700 text-white hover:bg-green-800 disabled:opacity-60"
                  onClick={handleFinishCategorization}
                  disabled={finishingCategorization || findings.filter(f => f.department === categorizeDept && f.reviewed).some(f => !categoryState[f.id])}
                >
                  {finishingCategorization ? 'Finishing...' : 'Finish Categorization'}
                </button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
} 