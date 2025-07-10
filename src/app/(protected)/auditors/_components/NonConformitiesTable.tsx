"use client";

import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { 
  AlertTriangle, 
  Search, 
  Eye, 
  Edit, 
  Plus,
  XCircle,
  ClipboardCheck
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";
import { getNonConformities } from '@/api/findingService';
import { useRouter } from "next/navigation";
import { useNonConformityStore } from "@/store/nonConformityStore";
import { getOrCreateCorrectiveActionForNonConformity } from '@/api/correctiveActionService';

interface NonConformitiesTableProps {
  selectedTimeFrame: string;
}

interface NonConformity {
  id: string;
  title: string;
  description: string;
  type: string;
  severity: string;
  status: string;
  clauseNumber?: string;
  createdAt: string;
  auditNo: string;
  auditProgram?: string;
  auditType?: string;
  department?: string;
}

export default function NonConformitiesTable({ selectedTimeFrame }: NonConformitiesTableProps) {
  const { accessToken } = useAuthStore();
  const [nonConformities, setNonConformities] = useState<NonConformity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const router = useRouter();
  const { setSelectedNonConformity } = useNonConformityStore();
  const [correctiveActionLoadingId, setCorrectiveActionLoadingId] = useState<string | null>(null);

  useEffect(() => {
    if (accessToken) {
      loadNonConformities();
    }
  }, [accessToken, selectedTimeFrame]);

  const loadNonConformities = async () => {
    try {
      setIsLoading(true);
      // Fetch real non-conformities from backend
      const nonConformitiesRaw = await getNonConformities(accessToken || "");
      // Map to table structure
      const mapped = nonConformitiesRaw.map((nc: any) => ({
        id: nc.id,
        title: nc.finding?.title || '',
        description: nc.finding?.description || '',
        type: nc.type || 'MAJOR',
        severity: nc.severity || 'MEDIUM',
        status: nc.status,
        clauseNumber: nc.finding?.criteria || '',
        createdAt: nc.createdAt,
        auditProgram: nc.finding?.audit?.auditProgram?.title || '',
        auditType: nc.finding?.audit?.type || '',
        department: nc.finding?.department || '',
      }));
      setNonConformities(mapped);
    } catch (error) {
      console.error('Error loading non-conformities:', error);
      toast.error('Failed to load non-conformities');
    } finally {
      setIsLoading(false);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity.toUpperCase()) {
      case 'CRITICAL':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'HIGH':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'MEDIUM':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'LOW':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status.toUpperCase()) {
      case 'OPEN':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'IN_PROGRESS':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'RESOLVED':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'CLOSED':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type.toUpperCase()) {
      case 'MAJOR':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'MINOR':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'OBSERVATION':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const filteredNonConformities = nonConformities.filter(nc => {
    return nc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
           nc.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
           String(nc.auditNo || '').toLowerCase().includes(searchTerm.toLowerCase());
  });

  const handleViewNonConformity = (nonConformity: NonConformity) => {
    toast.info(`Viewing non-conformity: ${nonConformity.title}`);
  };

  const handleEditNonConformity = (nonConformity: NonConformity) => {
    toast.info(`Editing non-conformity: ${nonConformity.title}`);
  };

  const handleCreateNonConformity = () => {
    toast.info('Creating new non-conformity');
  };

  const handleCorrectiveAction = async (nonConformity: NonConformity) => {
    setSelectedNonConformity({
      id: nonConformity.id,
      auditProgram: nonConformity.auditProgram || "",
      auditType: nonConformity.auditType || "",
      department: nonConformity.department || "",
      clauseNumber: nonConformity.clauseNumber || "",
      title: nonConformity.title,
      description: nonConformity.description,
      type: nonConformity.type,
      severity: nonConformity.severity,
      status: nonConformity.status,
      createdAt: nonConformity.createdAt,
    });
    if (!accessToken) return;
    setCorrectiveActionLoadingId(nonConformity.id);
    try {
      const result = await getOrCreateCorrectiveActionForNonConformity(nonConformity.id, accessToken);
      const correctiveActionId = result.correctiveAction?.id;
      if (correctiveActionId) {
        router.push(`/auditors/corrective-actions/${correctiveActionId}`);
      } else {
        throw new Error('No corrective action ID returned');
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to get or create corrective action');
    } finally {
      setCorrectiveActionLoadingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
        <span className="ml-2 text-gray-600">Loading non-conformities...</span>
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
              placeholder="Search non-conformities..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-64"
            />
          </div>
        </div>
        <Button onClick={handleCreateNonConformity} size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Add Non-Conformity
        </Button>
      </div>

      {/* Non-Conformities Table */}
      <div className="border rounded-lg overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Program</TableHead>
              <TableHead>Audit Type</TableHead>
              <TableHead>Department</TableHead>
              <TableHead>Clause</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Severity</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredNonConformities.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center py-8 text-gray-500">
                  <XCircle className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                  No non-conformities found
                </TableCell>
              </TableRow>
            ) : (
              filteredNonConformities.map((nc) => (
                <TableRow key={nc.id}>
                  <TableCell>{nc.auditProgram || '-'}</TableCell>
                  <TableCell>{nc.auditType || '-'}</TableCell>
                  <TableCell>{nc.department || '-'}</TableCell>
                  <TableCell>{nc.clauseNumber || '-'}</TableCell>
                  <TableCell>
                    <div className="font-medium text-sm">{nc.title}</div>
                    <div className="text-xs text-gray-500 mt-1 truncate max-w-xs" title={nc.description}>
                      {nc.description}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge className={getTypeColor(nc.type)}>{nc.type}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={getSeverityColor(nc.severity)}>{nc.severity}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className={getStatusColor(nc.status)}>{nc.status.replace('_', ' ')}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm text-gray-500">
                      {new Date(nc.createdAt).toLocaleDateString()}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleViewNonConformity(nc)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCorrectiveAction(nc)}
                        disabled={correctiveActionLoadingId === nc.id}
                      >
                        {correctiveActionLoadingId === nc.id ? (
                          <span className="animate-spin h-4 w-4 block">🔄</span>
                        ) : (
                          <ClipboardCheck className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              <div>
                <div className="text-2xl font-bold">
                  {nonConformities.filter(nc => nc.status === 'OPEN').length}
                </div>
                <div className="text-sm text-gray-500">Open</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-orange-500" />
              <div>
                <div className="text-2xl font-bold">
                  {nonConformities.filter(nc => nc.type === 'MAJOR').length}
                </div>
                <div className="text-sm text-gray-500">Major</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-blue-500" />
              <div>
                <div className="text-2xl font-bold">
                  {nonConformities.filter(nc => nc.status === 'IN_PROGRESS').length}
                </div>
                <div className="text-sm text-gray-500">In Progress</div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-green-500" />
              <div>
                <div className="text-2xl font-bold">
                  {nonConformities.filter(nc => nc.status === 'RESOLVED').length}
                </div>
                <div className="text-sm text-gray-500">Resolved</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
