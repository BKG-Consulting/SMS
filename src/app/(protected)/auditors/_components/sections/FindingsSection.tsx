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
import { 
  AlertTriangle, 
  Plus, 
  Eye, 
  Edit, 
  Trash2, 
  CheckCircle, 
  Clock, 
  Target,
  TrendingUp,
  FileText,
  Users,
  Calendar
} from "lucide-react";
import { useRouter } from "next/navigation";

// Types
interface FindingsAssignedAudit {
  auditId: string;
  title: string;
  scope: string[];
}

interface FindingsSectionProps {
  assignedAudits?: FindingsAssignedAudit[];
  currentUser?: any;
}

interface Finding {
  id: string;
  title: string;
  description: string;
  criteria: string;
  status: string;
  category: string;
  department: string;
  reviewed: boolean;
  categorizationFinished: boolean;
  createdAt: string;
  updatedAt: string;
}

// Helper function to compute analysis with memoization
const computeAuditAnalysis = (findings: Finding[], department?: string) => {
  const filtered = department ? findings.filter(f => f.department === department) : findings;
  const total = filtered.length;
  
  const categories = [
    { key: 'COMPLIANCE', label: 'POSITIVES', color: 'text-green-600', bgColor: 'bg-green-50' },
    { key: 'IMPROVEMENT', label: 'OBSERVATIONS', color: 'text-blue-600', bgColor: 'bg-blue-50' },
    { key: 'NON_CONFORMITY', label: 'NON CONFORMITIES', color: 'text-red-600', bgColor: 'bg-red-50' },
  ];
  
  return categories.map(cat => {
    const catFindings = filtered.filter(f => f.category === cat.key);
    const count = catFindings.length;
    const percent = total > 0 ? (count / total * 100) : 0;
    
    let closed = null, pending = null;
    if (cat.key === 'IMPROVEMENT' || cat.key === 'NON_CONFORMITY') {
      closed = catFindings.filter(f => f.status === 'ACCEPTED' || f.status === 'CLOSED').length;
      pending = catFindings.filter(f => f.status !== 'ACCEPTED' && f.status !== 'CLOSED').length;
    }
    
    return {
      type: cat.label,
      category: cat.key,
      count,
      percent: Number(percent.toFixed(1)),
      closed,
      pending,
      color: cat.color,
      bgColor: cat.bgColor,
    };
  });
};

export default function FindingsSection({ assignedAudits = [], currentUser }: FindingsSectionProps) {
  const { accessToken } = useAuthStore();
  const [selectedAuditId, setSelectedAuditId] = useState<string | null>(null);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addDept, setAddDept] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Modal states
  const [viewDept, setViewDept] = useState<string | null>(null);
  const [editFinding, setEditFinding] = useState<Finding | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [deletingFindingId, setDeletingFindingId] = useState<string | null>(null);
  const [modalReadOnly, setModalReadOnly] = useState(false);

  // Categorization states
  const [categorizeOpen, setCategorizeOpen] = useState(false);
  const [categoryState, setCategoryState] = useState<Record<string, string>>({});
  const [savingCategories, setSavingCategories] = useState(false);
  const [finishingCategorization, setFinishingCategorization] = useState(false);
  const [categorizationFinished, setCategorizationFinished] = useState(false);
  const [categorizeDept, setCategorizeDept] = useState<string | null>(null);

  // Add state for HOD review modal
  const [hodReviewingId, setHodReviewingId] = useState<string | null>(null);
  const [hodRejectModal, setHodRejectModal] = useState<{ open: boolean, findingId: string | null }>({ open: false, findingId: null });
  const [hodRejectReason, setHodRejectReason] = useState("");
  const [hodReviewLoading, setHodReviewLoading] = useState(false);

  const router = useRouter();

  // Auto-select first audit when available
  useEffect(() => {
    if (assignedAudits.length > 0 && !selectedAuditId) {
      setSelectedAuditId(assignedAudits[0].auditId);
    }
  }, [assignedAudits, selectedAuditId]);

  // Memoized computations
  const selectedAudit = useMemo(() => 
    assignedAudits?.find((a: FindingsAssignedAudit) => a.auditId === selectedAuditId) || null, 
    [assignedAudits, selectedAuditId]
  );

  const deptFindingMap = useMemo(() => {
    const map: Record<string, Finding> = {};
    findings.forEach(f => {
      if (f.department) map[f.department] = f;
    });
    return map;
  }, [findings]);

  const analysis = useMemo(() => computeAuditAnalysis(findings), [findings]);

  // Fetch findings with error handling and caching
  useEffect(() => {
    if (!selectedAudit?.auditId || !accessToken) return;
    
    const fetchFindings = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getFindingsByAudit(selectedAudit.auditId, accessToken);
        setFindings(data.findings || []);
      } catch (err: any) {
        setError(err.message || 'Failed to fetch findings');
        toast.error('Failed to load findings');
      } finally {
        setLoading(false);
      }
    };

    fetchFindings();
  }, [selectedAudit, accessToken]);

  // Optimized handlers with useCallback
  const handleAddFinding = useCallback((dept: string) => {
    setAddDept(dept);
    setShowAddModal(true);
  }, []);

  const handleFindingAdded = useCallback(() => {
    setShowAddModal(false);
    setAddDept(null);
    if (selectedAudit?.auditId && accessToken) {
      setLoading(true);
      getFindingsByAudit(selectedAudit.auditId, accessToken)
        .then((data) => setFindings(data.findings || []))
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    }
  }, [selectedAudit, accessToken]);

  const openFindingsModal = useCallback((dept: string, readOnly: boolean = false) => {
    setViewDept(dept);
    setEditFinding(null);
    setEditForm({});
    setDeletingFindingId(null);
    setModalReadOnly(readOnly);
  }, []);

  const closeFindingsModal = useCallback(() => {
    setViewDept(null);
    setEditFinding(null);
    setEditForm({});
    setDeletingFindingId(null);
  }, []);

  const handleEditFinding = useCallback((finding: Finding) => {
    setEditFinding(finding);
    setEditForm({
      title: finding.title,
      description: finding.description,
      criteria: finding.criteria,
    });
  }, []);

  const handleSaveEditFinding = useCallback(async () => {
    if (!editFinding || !selectedAudit || !accessToken) return;
    setLoading(true);
    try {
      await updateFinding(editFinding.id, editForm, accessToken);
      toast.success("Finding updated successfully");
      const data = await getFindingsByAudit(selectedAudit.auditId, accessToken);
      setFindings(data.findings || []);
      setEditFinding(null);
      setEditForm({});
    } catch (err: any) {
      toast.error(err.message || "Failed to update finding");
    } finally {
      setLoading(false);
    }
  }, [editFinding, selectedAudit, accessToken, editForm]);

  const handleDeleteFinding = useCallback(async (findingId: string) => {
    if (!selectedAudit || !accessToken) return;
    setLoading(true);
    try {
      await deleteFinding(findingId, accessToken);
      toast.success("Finding deleted successfully");
      const data = await getFindingsByAudit(selectedAudit.auditId, accessToken);
      setFindings(data.findings || []);
      setDeletingFindingId(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete finding");
    } finally {
      setLoading(false);
    }
  }, [selectedAudit, accessToken]);

  const handleCommitFindings = useCallback(async (dept: string) => {
    if (!selectedAudit?.auditId || !accessToken) return;
    setLoading(true);
    setError(null);
    try {
      await commitFindings(selectedAudit.auditId, accessToken, dept);
      toast.success(`Findings for ${dept} committed successfully!`);
      const data = await getFindingsByAudit(selectedAudit.auditId, accessToken);
      setFindings(data.findings || []);
    } catch (err: any) {
      toast.error(err.message || 'Failed to commit findings');
    } finally {
      setLoading(false);
    }
  }, [selectedAudit, accessToken]);

  const handleOpenCategorize = useCallback((dept: string) => {
    setCategorizeDept(dept);
    const reviewedFindings = findings.filter(f => f.department === dept && f.reviewed);
    const initial: Record<string, string> = {};
    reviewedFindings.forEach(f => {
      initial[f.id] = f.category || '';
    });
    setCategoryState(initial);
    setCategorizeOpen(true);
  }, [findings]);

  const handleCategoryChange = useCallback((findingId: string, value: string) => {
    setCategoryState(prev => ({ ...prev, [findingId]: value }));
  }, []);

  const handleSaveCategories = useCallback(async () => {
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
      toast.success('Categories saved successfully!');
      if (selectedAudit?.auditId && accessToken) {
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
  }, [categorizeDept, accessToken, findings, categoryState, selectedAudit]);

  const handleFinishCategorization = useCallback(async () => {
    if (!selectedAudit || !categorizeDept || !accessToken) return;
    setFinishingCategorization(true);
    try {
      await finishCategorization(selectedAudit.auditId, categorizeDept, accessToken);
      setCategorizationFinished(true);
      toast.success('Categorization finished and MR notified.');
      setCategorizeOpen(false);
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
  }, [selectedAudit, categorizeDept, accessToken]);

  const handleAnalyze = useCallback((dept?: string) => {
    if (!selectedAudit?.auditId) return;
    const url = dept
      ? `/auditors/audit-analysis?auditId=${selectedAudit.auditId}&department=${encodeURIComponent(dept)}`
      : `/auditors/audit-analysis?auditId=${selectedAudit.auditId}`;
    router.push(url);
  }, [selectedAudit, router]);

  // Helper: detect if user is HOD for a department
  const isHODForDept = (dept: string) => {
    if (!currentUser) return false;
    const isHodRole = currentUser.roles?.some((r: any) => r.name === "HOD");
    const userDeptName = currentUser.department?.name?.trim().toLowerCase();
    const deptName = dept?.trim().toLowerCase();
    const isHodId = currentUser.department?.hodId === currentUser.id;
    return isHodRole && userDeptName === deptName && isHodId;
  };

  // Place HOD review handlers before the return statement so they are in scope for the table
  const handleAcceptFinding = async (findingId: string) => {
    if (!accessToken) return;
    setHodReviewingId(findingId);
    setHodReviewLoading(true);
    try {
      await updateFinding(findingId, { status: "ACCEPTED" }, accessToken);
      toast.success("Finding accepted");
      if (selectedAudit?.auditId && accessToken) {
        setLoading(true);
        getFindingsByAudit(selectedAudit.auditId, accessToken)
          .then((data) => setFindings(data.findings || []))
          .catch((err) => setError(err.message))
          .finally(() => setLoading(false));
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to accept finding");
    } finally {
      setHodReviewingId(null);
      setHodReviewLoading(false);
    }
  };

  const handleRejectFinding = async () => {
    if (!accessToken || !hodRejectModal.findingId) return;
    setHodReviewingId(hodRejectModal.findingId);
    setHodReviewLoading(true);
    try {
      await updateFinding(hodRejectModal.findingId, { status: "REFUSED", hodFeedback: hodRejectReason }, accessToken);
      toast.success("Finding rejected");
      setHodRejectModal({ open: false, findingId: null });
      setHodRejectReason("");
      if (selectedAudit?.auditId && accessToken) {
        setLoading(true);
        getFindingsByAudit(selectedAudit.auditId, accessToken)
          .then((data) => setFindings(data.findings || []))
          .catch((err) => setError(err.message))
          .finally(() => setLoading(false));
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to reject finding");
    } finally {
      setHodReviewingId(null);
      setHodReviewLoading(false);
    }
  };

  if (!assignedAudits || assignedAudits.length === 0) {
    return (
      <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
        <CardContent className="p-8 text-center">
          <Target className="h-12 w-12 mx-auto mb-4 text-slate-400" />
          <p className="text-slate-600 dark:text-slate-400">No assigned audits found.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
      <CardHeader className="pb-4 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-700 border-b border-slate-200/60">
        <CardTitle className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <div className="p-2 bg-gradient-to-br from-[#00A79D]/10 to-[#00A79D]/5 dark:from-[#00A79D]/20 dark:to-[#00A79D]/10 rounded-lg border border-[#00A79D]/20">
            <AlertTriangle className="h-5 w-5 text-[#00A79D]" />
          </div>
          Audit Findings
        </CardTitle>
        <CardDescription className="text-slate-600 dark:text-slate-400">
          Record and track findings for your assigned audits with comprehensive analysis
        </CardDescription>
      </CardHeader>
      
      <CardContent className="p-6">
        {/* Audit Selector */}
        <div className="mb-6">
          <Select value={selectedAuditId ?? undefined} onValueChange={setSelectedAuditId}>
            <SelectTrigger className="w-full max-w-md">
              <SelectValue placeholder="Select an audit to view findings" />
            </SelectTrigger>
            <SelectContent>
              {assignedAudits.map((a: FindingsAssignedAudit) => (
                <SelectItem key={a.auditId} value={a.auditId}>{a.title}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Analysis Overview */}
        {selectedAudit && findings.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Findings Analysis
              </h3>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => handleAnalyze(undefined)}
                className="text-xs"
              >
                Analyze All
              </Button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {analysis.map((item) => (
                <div key={item.category} className={`p-4 rounded-lg border ${item.bgColor} dark:bg-slate-700`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-sm font-medium ${item.color} dark:text-white`}>
                      {item.type}
                    </span>
                    <span className="text-lg font-bold text-slate-900 dark:text-white">
                      {item.count}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">
                    {item.percent}% of total findings
                  </div>
                  {(item.closed !== null || item.pending !== null) && (
                    <div className="flex gap-2 mt-2 text-xs">
                      {item.closed !== null && (
                        <span className="text-green-600 dark:text-green-400">
                          {item.closed} closed
                        </span>
                      )}
                      {item.pending !== null && (
                        <span className="text-orange-600 dark:text-orange-400">
                          {item.pending} pending
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Department Findings Workflow */}
        {selectedAudit && (
          <div className="overflow-hidden bg-slate-50 dark:bg-slate-900 rounded-lg border border-slate-200/60">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200/60">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium text-slate-700 dark:text-slate-300">Department</th>
                    <th className="px-4 py-3 text-left font-medium text-slate-700 dark:text-slate-300">Findings</th>
                    <th className="px-4 py-3 text-left font-medium text-slate-700 dark:text-slate-300">Status</th>
                    <th className="px-4 py-3 text-left font-medium text-slate-700 dark:text-slate-300">Last Updated</th>
                    <th className="px-4 py-3 text-left font-medium text-slate-700 dark:text-slate-300">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60">
                  {selectedAudit.scope.map((dept: string) => {
                    const findingsForDept = findings.filter(f => f.department === dept);
                    const count = findingsForDept.length;
                    const lastUpdated = findingsForDept.length
                      ? new Date(Math.max(...findingsForDept.map(f => new Date(f.updatedAt || f.createdAt).getTime())))
                      : null;
                    
                    let status: string = 'Draft';
                    let canAdd = false, canCommit = false, canCategorize = false, readOnly = false;
                    
                    if (count === 0) {
                      status = 'Draft';
                      canAdd = true;
                    } else {
                      const f = findingsForDept[0];
                      const allReviewed = findingsForDept.length > 0 && findingsForDept.every(ff => ff.reviewed);
                      if (f.categorizationFinished) {
                        status = 'Categorized';
                        readOnly = true;
                      } else if (allReviewed) {
                        status = 'Reviewed';
                        canCategorize = true;
                        readOnly = false; // Allow categorization after review
                      } else if (f.status === 'UNDER_REVIEW' || f.status === 'ACCEPTED' || f.status === 'REFUSED') {
                        status = f.status === 'UNDER_REVIEW' ? 'Under Review' : (f.status === 'ACCEPTED' ? 'Accepted' : 'Refused');
                        readOnly = true;
                      } else if (f.status === 'PENDING' || f.status === 'DRAFT') {
                        status = 'Pending';
                        canAdd = true;
                        canCommit = true;
                      } else {
                        status = 'Draft';
                        canAdd = true;
                      }
                    }

                    // Debug log for categorization state
                    if (typeof window !== 'undefined') {
                      // eslint-disable-next-line no-console
                      console.log('[FindingsSection] Dept:', dept, {
                        findingsForDept,
                        allReviewed: findingsForDept.length > 0 && findingsForDept.every(ff => ff.reviewed),
                        categorizationFinished: findingsForDept[0]?.categorizationFinished,
                        canCategorize,
                        readOnly
                      });
                    }
                    
                    const statusColor =
                      status === 'Draft' ? 'bg-slate-100 text-slate-700 border-slate-200' :
                      status === 'Pending' ? 'bg-yellow-100 text-yellow-800 border-yellow-200' :
                      status === 'Under Review' ? 'bg-blue-100 text-blue-800 border-blue-200' :
                      status === 'Reviewed' ? 'bg-green-100 text-green-800 border-green-200' :
                      status === 'Categorized' ? 'bg-purple-100 text-purple-800 border-purple-200' :
                      status === 'Accepted' ? 'bg-green-100 text-green-800 border-green-200' :
                      status === 'Refused' ? 'bg-red-100 text-red-800 border-red-200' :
                      'bg-slate-100 text-slate-700 border-slate-200';
                    
                    return (
                      <tr key={dept} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{dept}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="text-slate-900 dark:text-white">{findingsForDept.length}</span>
                            {findingsForDept.length > 0 && (
                              <Badge variant="outline" className="text-xs">
                                {findingsForDept.filter(f => f.category === 'NON_CONFORMITY').length} NC
                              </Badge>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge className={`text-xs border ${statusColor}`}>{status}</Badge>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                          {lastUpdated ? lastUpdated.toLocaleDateString() : '-'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-2">
                            {findingsForDept.map((finding) => (
                              <div key={finding.id} className="flex items-center gap-2">
                                {/* Add Finding button for new findings */}
                                {!readOnly && canAdd && (
                                  <Button size="sm" onClick={() => handleAddFinding(dept)} className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white">
                                    <Plus className="h-3 w-3 mr-1" /> Add
                                  </Button>
                                )}
                                {/* Commit button for pending findings */}
                                {!readOnly && canCommit && (
                                  <Button size="sm" variant="outline" onClick={() => handleCommitFindings(dept)} disabled={loading} className="border-[#EF8201] text-[#EF8201] hover:bg-[#EF8201] hover:text-white">
                                    Commit
                                  </Button>
                                )}
                                {/* View button to open findings modal */}
                                {findingsForDept.length > 0 && (
                                  <Button size="sm" variant="ghost" onClick={() => openFindingsModal(dept, readOnly)} className="text-slate-600 hover:text-slate-900">
                                    <Eye className="h-3 w-3 mr-1" /> View
                                  </Button>
                                )}
                                {/* Categorize button for reviewed findings */}
                                {canCategorize && (
                                  <Button size="sm" variant="ghost" onClick={() => handleOpenCategorize(dept)} className="text-purple-600 hover:text-purple-700">
                                    Categorize
                                  </Button>
                                )}
                                {/* Analyze button for detailed analysis */}
                                <Button size="sm" variant="ghost" onClick={() => handleAnalyze(dept)} className="text-slate-600 hover:text-slate-900">
                                  Analyze
                                </Button>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}
        
        {loading && (
          <div className="mt-4 flex items-center justify-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#00A79D]"></div>
            <span className="ml-2 text-slate-600">Loading findings...</span>
          </div>
        )}

        {/* Add Finding Modal */}
        {showAddModal && addDept && selectedAudit && (
          <AddFindingModal
            open={showAddModal}
            auditId={selectedAudit.auditId}
            department={addDept}
            onClose={handleFindingAdded}
          />
        )}

        {/* View/Edit Findings Modal */}
        <Dialog open={!!viewDept} onOpenChange={closeFindingsModal}>
          <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-[#00A79D]" />
                Findings for {viewDept}
              </DialogTitle>
            </DialogHeader>
            
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="bg-slate-50 border-b">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium">Title</th>
                    <th className="px-3 py-2 text-left font-medium">Description</th>
                    <th className="px-3 py-2 text-left font-medium">Criteria</th>
                    <th className="px-3 py-2 text-left font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {findings.filter(f => f.department === viewDept).map(finding => (
                    <tr key={finding.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2">
                        {editFinding && editFinding.id === finding.id && !modalReadOnly ? (
                          <Input
                            value={editForm.title}
                            onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                            className="text-sm"
                          />
                        ) : (
                          <span className="font-medium">{finding.title}</span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {editFinding && editFinding.id === finding.id && !modalReadOnly ? (
                          <Textarea
                            value={editForm.description}
                            onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                            className="text-sm min-h-[60px]"
                          />
                        ) : (
                          <span className="text-slate-600">{finding.description}</span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {editFinding && editFinding.id === finding.id && !modalReadOnly ? (
                          <Input
                            value={editForm.criteria}
                            onChange={(e) => setEditForm({ ...editForm, criteria: e.target.value })}
                            className="text-sm"
                          />
                        ) : (
                          <span className="text-slate-600">{finding.criteria}</span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          {!modalReadOnly && editFinding && editFinding.id === finding.id ? (
                            <>
                              <Button size="sm" onClick={handleSaveEditFinding} disabled={loading}>
                                <CheckCircle className="h-3 w-3 mr-1" />
                                Save
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => setEditFinding(null)}>
                                Cancel
                              </Button>
                            </>
                          ) : !modalReadOnly ? (
                            <>
                              <Button 
                                size="sm" 
                                variant="ghost" 
                                onClick={() => handleEditFinding(finding)}
                                className="text-blue-600 hover:text-blue-700"
                              >
                                <Edit className="h-3 w-3 mr-1" />
                                Edit
                              </Button>
                              <Button 
                                size="sm" 
                                variant="ghost" 
                                onClick={() => setDeletingFindingId(finding.id)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <Trash2 className="h-3 w-3 mr-1" />
                                Delete
                              </Button>
                            </>
                          ) : null}
                        </div>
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

        {/* Delete Confirmation */}
        {!modalReadOnly && deletingFindingId && (
          <Dialog open={true} onOpenChange={() => setDeletingFindingId(null)}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete Finding</DialogTitle>
              </DialogHeader>
              <div className="py-4">Are you sure you want to delete this finding?</div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDeletingFindingId(null)}>
                  Cancel
                </Button>
                <Button 
                  variant="destructive" 
                  onClick={() => handleDeleteFinding(deletingFindingId)}
                  disabled={loading}
                >
                  Delete
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}

        {/* Categorization Modal */}
        {categorizeOpen && categorizeDept && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl p-6 w-full max-w-4xl max-h-[80vh] overflow-y-auto">
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Target className="h-5 w-5 text-[#00A79D]" />
                Categorize Findings for {categorizeDept}
              </h3>
              
              <table className="min-w-full text-sm mb-4">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-700 border-b">
                    <th className="px-3 py-2 text-left font-medium">Finding</th>
                    <th className="px-3 py-2 text-left font-medium">Status</th>
                    <th className="px-3 py-2 text-left font-medium">Current Category</th>
                    <th className="px-3 py-2 text-left font-medium">Set Category</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {findings.filter(f => f.department === categorizeDept && f.reviewed).map(f => (
                    <tr key={f.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                      <td className="px-3 py-2">{f.title || f.description || '-'}</td>
                      <td className="px-3 py-2">
                        <Badge className={
                          f.status === 'ACCEPTED' ? 'bg-green-100 text-green-800 border-green-200' :
                          f.status === 'REFUSED' ? 'bg-red-100 text-red-800 border-red-200' :
                          'bg-yellow-100 text-yellow-800 border-yellow-200'
                        }>
                          {f.status}
                        </Badge>
                      </td>
                      <td className="px-3 py-2">{f.category || '-'}</td>
                      <td className="px-3 py-2">
                        <Select
                          value={categoryState[f.id] || ''}
                          onValueChange={(value) => handleCategoryChange(f.id, value)}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select..." />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="COMPLIANCE">Compliance</SelectItem>
                            <SelectItem value="IMPROVEMENT">Improvement</SelectItem>
                            <SelectItem value="NON_CONFORMITY">Non-Conformity</SelectItem>
                          </SelectContent>
                        </Select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setCategorizeOpen(false)}
                  disabled={savingCategories || finishingCategorization}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSaveCategories}
                  disabled={savingCategories || findings.filter(f => f.department === categorizeDept && f.reviewed).some(f => !categoryState[f.id])}
                  className="bg-[#00A79D] hover:bg-[#00A79D]/90"
                >
                  {savingCategories ? 'Saving...' : 'Save Categories'}
                </Button>
                <Button
                  onClick={handleFinishCategorization}
                  disabled={finishingCategorization || findings.filter(f => f.department === categorizeDept && f.reviewed).some(f => !categoryState[f.id])}
                  className="bg-[#EF8201] hover:bg-[#EF8201]/90"
                >
                  {finishingCategorization ? 'Finishing...' : 'Finish Categorization'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Reject Finding Modal for HOD */}
        {hodRejectModal.open && (
          <Dialog open={true} onOpenChange={() => setHodRejectModal({ open: false, findingId: null })}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Reject Finding</DialogTitle>
              </DialogHeader>
              <div className="py-4">Please provide a reason for rejection:</div>
              <Textarea
                value={hodRejectReason}
                onChange={e => setHodRejectReason(e.target.value)}
                className="mb-4"
                rows={3}
                placeholder="Reason for rejection..."
                disabled={hodReviewLoading}
              />
              <DialogFooter>
                <Button variant="outline" onClick={() => setHodRejectModal({ open: false, findingId: null })} disabled={hodReviewLoading}>
                  Cancel
                </Button>
                <Button variant="destructive" onClick={handleRejectFinding} disabled={hodReviewLoading || !hodRejectReason.trim()}>
                  {hodReviewLoading ? "Rejecting..." : "Reject"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </CardContent>
    </Card>
  );
}