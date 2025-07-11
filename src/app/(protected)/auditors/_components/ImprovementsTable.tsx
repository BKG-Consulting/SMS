import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, ClipboardCheck, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { getImprovementOpportunities } from "@/api/preventiveActionService";

interface ImprovementsTableProps {
  // Optionally accept props for filtering, etc.
}

interface ImprovementOpportunity {
  id: string;
  finding: {
    audit: {
      auditProgram: { title: string };
      type: string;
    };
    department: string;
    criteria?: string;
    title: string;
    description?: string;
  };
}

export default function ImprovementsTable({}: ImprovementsTableProps) {
  const { accessToken } = useAuthStore();
  const [improvements, setImprovements] = useState<ImprovementOpportunity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const router = useRouter();
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  useEffect(() => {
    if (accessToken) {
      loadImprovements();
    }
  }, [accessToken]);

  const loadImprovements = async () => {
    try {
      setIsLoading(true);
      const data = await getImprovementOpportunities(accessToken || "");
      setImprovements(data.opportunities || []);
    } catch (error) {
      console.error("Error loading improvements:", error);
      toast.error("Failed to load improvement opportunities");
    } finally {
      setIsLoading(false);
    }
  };

  const filteredImprovements = improvements.filter((imp) => {
    const f = imp.finding;
    return (
      f.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (f.description || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (f.audit.auditProgram.title || "").toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  const handlePreventiveAction = async (imp: ImprovementOpportunity) => {
    setActionLoadingId(imp.id);
    try {
      router.push(`/auditors/preventive-actions/${imp.id}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to launch preventive action");
    } finally {
      setActionLoadingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
        <span className="ml-2 text-gray-600">Loading improvement opportunities...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with search */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search improvement opportunities..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-64"
            />
          </div>
        </div>
      </div>

      {/* Improvements Table */}
      <div className="border rounded-lg overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Program</TableHead>
              <TableHead>Audit Type</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Clause</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredImprovements.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-gray-500">
                  <XCircle className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                  No improvement opportunities found
                </TableCell>
              </TableRow>
            ) : (
              filteredImprovements.map((imp) => (
                <TableRow key={imp.id}>
                  <TableCell>{imp.finding.audit.auditProgram.title || '-'}</TableCell>
                  <TableCell>{imp.finding.audit.type || '-'}</TableCell>
                  <TableCell>{imp.finding.department || '-'}</TableCell>
                  <TableCell>{imp.finding.criteria || '-'}</TableCell>
                  <TableCell>
                    <div className="font-medium text-sm">{imp.finding.title}</div>
                    <div className="text-xs text-gray-500 mt-1 truncate max-w-xs" title={imp.finding.description}>
                      {imp.finding.description}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handlePreventiveAction(imp)}
                      disabled={actionLoadingId === imp.id}
                    >
                      {actionLoadingId === imp.id ? (
                        <span className="animate-spin h-4 w-4 block">🔄</span>
                      ) : (
                        <ClipboardCheck className="h-4 w-4" />
                      )}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
} 