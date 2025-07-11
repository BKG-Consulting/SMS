"use client";
import { useEffect, useState, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import { getFindingsByAudit } from "@/api/findingService";
import { useAuthStore } from "@/store/authStore";
import { saveAuditAnalysis } from "@/api/auditAnalysisService";
import { toast } from "sonner";

// Define a minimal Finding type for analysis
interface Finding {
  id: string;
  title: string;
  category: string;
  status: string;
  department: string;
  audit?: {
    auditProgram?: { title?: string };
    type?: string;
  };
}

// Helper to compute analysis
function computeAuditAnalysis(findings: Finding[], department?: string) {
  const filtered = department ? findings.filter((f) => f.department === department) : findings;
  const total = filtered.length;
  const categories = [
    { key: 'COMPLIANCE', label: 'POSITIVES' },
    { key: 'IMPROVEMENT', label: 'OBSERVATIONS' },
    { key: 'NON_CONFORMITY', label: 'NON CONFORMITIES' },
  ];
  return categories.map((cat) => {
    const catFindings = filtered.filter((f) => f.category === cat.key);
    const count = catFindings.length;
    const percent = total > 0 ? (count / total) * 100 : 0;
    let closed: number | null = null,
      pending: number | null = null;
    if (cat.key === 'IMPROVEMENT' || cat.key === 'NON_CONFORMITY') {
      closed = catFindings.filter((f) => f.status === 'ACCEPTED' || f.status === 'CLOSED').length;
      pending = catFindings.filter((f) => f.status !== 'ACCEPTED' && f.status !== 'CLOSED').length;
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

export default function AuditAnalysisPage() {
  const searchParams = useSearchParams();
  const auditId = searchParams.get("auditId");
  const department = searchParams.get("department");
  const { accessToken } = useAuthStore();
  const [findings, setFindings] = useState<Finding[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);
  const [finished, setFinished] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Fetch findings
  useEffect(() => {
    if (!auditId || !accessToken) return;
    setLoading(true);
    setError(null);
    getFindingsByAudit(auditId, accessToken)
      .then((data) => setFindings(data.findings || []))
      .catch((err) => setError(err.message || "Failed to fetch findings"))
      .finally(() => setLoading(false));
  }, [auditId, accessToken]);

  // Compute context
  const context = useMemo(() => {
    if (!findings.length) return null;
    const sample = department
      ? findings.find((f) => f.department === department)
      : findings[0];
    return sample
      ? {
          program: sample.audit?.auditProgram?.title || "-",
          auditType: sample.audit?.type || "-",
          department: department || "All Departments",
        }
      : null;
  }, [findings, department]);

  // Compute analysis
  const analysis = useMemo(() => computeAuditAnalysis(findings, department || undefined), [findings, department]);

  // Save handler
  async function handleFinish() {
    if (!auditId || !accessToken) return;
    setSaving(true);
    setSaveError(null);
    try {
      await saveAuditAnalysis(
        auditId,
        department || null,
        analysis,
        remarks,
        true,
        accessToken
      );
      setFinished(true);
      toast.success("Audit analysis saved and MR notified.");
    } catch (err: any) {
      setSaveError(err.message || "Failed to save analysis");
      toast.error(err.message || "Failed to save analysis");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-2 md:px-0">
      <Card className="max-w-3xl mx-auto mt-8 shadow-lg">
        <CardHeader className="bg-gradient-to-r from-indigo-600 to-blue-500 text-white rounded-t-lg p-6">
          <div className="flex flex-col gap-2">
            <div className="text-lg font-bold">Audit Analysis</div>
            {context && (
              <div className="flex flex-wrap gap-4 text-base font-medium">
                <div>
                  <span className="opacity-80">Programme:</span> <span className="font-semibold">{context.program}</span>
                </div>
                <div>
                  <span className="opacity-80">Audit Type:</span> <span className="font-semibold">{context.auditType}</span>
                </div>
                <div>
                  <span className="opacity-80">Department:</span> <span className="font-semibold">{context.department}</span>
                </div>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
              <span className="ml-4 text-gray-500">Loading findings...</span>
            </div>
          ) : error ? (
            <div className="text-red-500 py-8 text-center">{error}</div>
          ) : (
            <>
              {/* Context */}
              {/* Analysis Table */}
              <div className="overflow-x-auto rounded-lg border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 shadow mb-8">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-gray-50 dark:bg-gray-800">
                      <TableHead className="font-bold text-gray-700 dark:text-gray-200">FINDINGS</TableHead>
                      <TableHead className="text-right">NO</TableHead>
                      <TableHead className="text-right">% TOTAL</TableHead>
                      <TableHead className="text-right">CLOSED</TableHead>
                      <TableHead className="text-right">PENDING</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {analysis.map(row => (
                      <TableRow key={row.type}>
                        <TableCell className="font-semibold text-gray-800 dark:text-gray-100">
                          <Badge variant="outline" className={
                            row.type === 'POSITIVES' ? 'border-green-500 text-green-700' :
                            row.type === 'OBSERVATIONS' ? 'border-yellow-500 text-yellow-700' :
                            'border-red-500 text-red-700'
                          }>
                            {row.type}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{row.count}</TableCell>
                        <TableCell className="text-right">{row.percent}%</TableCell>
                        <TableCell className="text-right">{row.closed !== null ? row.closed : <span className="text-gray-400">N/A</span>}</TableCell>
                        <TableCell className="text-right">{row.pending !== null ? row.pending : <span className="text-gray-400">N/A</span>}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {/* Remarks Editor */}
              <div className="mb-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Remarks</label>
                <Textarea
                  value={remarks}
                  onChange={e => setRemarks(e.target.value)}
                  rows={5}
                  placeholder="Enter your analysis remarks here..."
                  className="rounded-lg border-gray-300 focus:border-blue-500 focus:ring-blue-500 shadow"
                />
              </div>
              <div className="flex justify-end">
                <Button
                  className="bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow"
                  onClick={handleFinish}
                  disabled={saving || finished || !remarks.trim()}
                >
                  {saving ? "Saving..." : finished ? "Analysis Finished" : "Finish & Notify MR"}
                </Button>
              </div>
              {saveError && <div className="text-red-500 mt-2 text-right">{saveError}</div>}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
} 