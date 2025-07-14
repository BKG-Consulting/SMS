import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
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
  Plus,
  XCircle,
  ClipboardCheck,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  Target,
  FileText
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";
import { getNonConformities } from '@/api/findingService';
import { useRouter } from "next/navigation";
import { useNonConformityStore } from "@/store/nonConformityStore";
import { getOrCreateCorrectiveActionForNonConformity } from '@/api/correctiveActionService';

interface NonConformitiesSectionProps {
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

// Helper function to compute statistics
const computeNonConformityStats = (nonConformities: NonConformity[]) => {
  const total = nonConformities.length;
  const open = nonConformities.filter(nc => nc.status === 'OPEN').length;
  const inProgress = nonConformities.filter(nc => nc.status === 'IN_PROGRESS').length;
  const resolved = nonConformities.filter(nc => nc.status === 'RESOLVED').length;
  const major = nonConformities.filter(nc => nc.type === 'MAJOR').length;
  const minor = nonConformities.filter(nc => nc.type === 'MINOR').length;
  const critical = nonConformities.filter(nc => nc.severity === 'CRITICAL').length;
  const high = nonConformities.filter(nc => nc.severity === 'HIGH').length;

  return {
    total,
    open,
    inProgress,
    resolved,
    major,
    minor,
    critical,
    high,
    resolutionRate: total > 0 ? ((resolved / total) * 100).toFixed(1) : '0'
  };
};

export default function NonConformitiesSection({ selectedTimeFrame }: NonConformitiesSectionProps) {
  const { accessToken } = useAuthStore();
  const [nonConformities, setNonConformities] = useState<NonConformity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const router = useRouter();
  const { setSelectedNonConformity } = useNonConformityStore();
  const [correctiveActionLoadingId, setCorrectiveActionLoadingId] = useState<string | null>(null);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [pageSize] = useState(10);

  // Memoized computations
  const stats = useMemo(() => computeNonConformityStats(nonConformities), [nonConformities]);

  const filteredNonConformities = useMemo(() => {
    return nonConformities.filter(nc => {
      const matchesSearch = 
        nc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        nc.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(nc.auditNo || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (nc.department || '').toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesType = filterType === "all" || nc.type === filterType;
      const matchesStatus = filterStatus === "all" || nc.status === filterStatus;
      
      return matchesSearch && matchesType && matchesStatus;
    });
  }, [nonConformities, searchTerm, filterType, filterStatus]);

  // Load non-conformities with pagination
  const loadNonConformities = useCallback(async (page: number = 1, filters: Record<string, any> = {}) => {
    if (!accessToken) return;
    
    try {
      setIsLoading(true);
      
      // Build filter parameters
      const filterParams: Record<string, any> = {
        page,
        pageSize,
        ...filters
      };

      // Add time frame filter if specified
      if (selectedTimeFrame && selectedTimeFrame !== 'all') {
        const now = new Date();
        let startDate: Date;
        
        switch (selectedTimeFrame) {
          case '7d':
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
          case '30d':
            startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            break;
          case '90d':
            startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
            break;
          default:
            startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        }
        
        filterParams.dateFrom = startDate.toISOString();
      }

      const response = await getNonConformities(accessToken, filterParams);
      
      const mapped = response.nonConformities.map((nc: any) => ({
        id: nc.id,
        title: nc.finding?.title || nc.title || '',
        description: nc.finding?.description || nc.description || '',
        type: nc.type || 'MAJOR',
        severity: nc.severity || 'MEDIUM',
        status: nc.status,
        clauseNumber: nc.finding?.criteria || nc.clauseNumber || '',
        createdAt: nc.createdAt,
        auditProgram: nc.finding?.audit?.auditProgram?.title || '',
        auditType: nc.finding?.audit?.type || '',
        department: nc.finding?.department || '',
        auditNo: nc.finding?.audit?.auditNo || '',
      }));
      
      setNonConformities(mapped);
      setTotalPages(response.totalPages || 1);
      setTotalItems(response.total || 0);
      setCurrentPage(page);
    } catch (error) {
      console.error('Error loading non-conformities:', error);
      toast.error('Failed to load non-conformities');
    } finally {
      setIsLoading(false);
    }
  }, [accessToken, selectedTimeFrame, pageSize]);

  // Load data on mount and when filters change
  useEffect(() => {
    loadNonConformities(1);
  }, [loadNonConformities]);

  // Handle pagination
  const handlePageChange = useCallback((page: number) => {
    loadNonConformities(page);
  }, [loadNonConformities]);

  // Handle search and filters
  const handleSearch = useCallback((term: string) => {
    setSearchTerm(term);
    loadNonConformities(1, { search: term });
  }, [loadNonConformities]);

  const handleFilterChange = useCallback((type: string, value: string) => {
    if (type === 'status') {
      setFilterStatus(value);
      loadNonConformities(1, { status: value === 'all' ? undefined : value });
    } else if (type === 'type') {
      setFilterType(value);
      loadNonConformities(1, { type: value === 'all' ? undefined : value });
    }
  }, [loadNonConformities]);

  // Optimized handlers
  const getSeverityColor = useCallback((severity: string) => {
    switch (severity.toUpperCase()) {
      case 'CRITICAL':
        return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800';
      case 'HIGH':
        return 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800';
      case 'MEDIUM':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800';
      case 'LOW':
        return 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600';
    }
  }, []);

  const getStatusColor = useCallback((status: string) => {
    switch (status.toUpperCase()) {
      case 'OPEN':
        return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800';
      case 'IN_PROGRESS':
        return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800';
      case 'RESOLVED':
        return 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800';
      case 'CLOSED':
        return 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600';
    }
  }, []);

  const getTypeColor = useCallback((type: string) => {
    switch (type.toUpperCase()) {
      case 'MAJOR':
        return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800';
      case 'MINOR':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800';
      case 'OBSERVATION':
        return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600';
    }
  }, []);

  const handleViewNonConformity = useCallback((nonConformity: NonConformity) => {
    toast.info(`Viewing non-conformity: ${nonConformity.title}`);
  }, []);

  const handleCreateNonConformity = useCallback(() => {
    toast.info('Creating new non-conformity');
  }, []);

  const handleCorrectiveAction = useCallback(async (nonConformity: NonConformity) => {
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
  }, [accessToken, router, setSelectedNonConformity]);

  const handleRefresh = useCallback(() => {
    loadNonConformities();
    toast.success('Non-conformities refreshed');
  }, [loadNonConformities]);

  if (isLoading) {
    return (
      <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#00A79D]"></div>
            <span className="ml-3 text-slate-600 dark:text-slate-400">Loading non-conformities...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
      <CardHeader className="pb-4 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-700 border-b border-slate-200/60">
        <CardTitle className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <div className="p-2 bg-gradient-to-br from-red-500/10 to-red-500/5 dark:from-red-500/20 dark:to-red-500/10 rounded-lg border border-red-500/20">
            <XCircle className="h-5 w-5 text-red-500" />
          </div>
          Non-Conformities
        </CardTitle>
        <CardDescription className="text-slate-600 dark:text-slate-400">
          Track and manage non-conformities requiring attention and corrective actions
        </CardDescription>
      </CardHeader>
      
      <CardContent className="p-6">
        {/* Statistics Overview */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Overview
            </h3>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleRefresh}
              className="text-xs"
            >
              Refresh
            </Button>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg border border-slate-200/60 bg-red-50 dark:bg-red-900/10">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-500" />
                <div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white">
                    {stats.open}
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">Open</div>
                </div>
              </div>
            </div>
            
            <div className="p-4 rounded-lg border border-slate-200/60 bg-orange-50 dark:bg-orange-900/10">
              <div className="flex items-center gap-2">
                <XCircle className="h-5 w-5 text-orange-500" />
                <div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white">
                    {stats.major}
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">Major</div>
                </div>
              </div>
            </div>
            
            <div className="p-4 rounded-lg border border-slate-200/60 bg-blue-50 dark:bg-blue-900/10">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-blue-500" />
                <div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white">
                    {stats.inProgress}
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">In Progress</div>
                </div>
              </div>
            </div>
            
            <div className="p-4 rounded-lg border border-slate-200/60 bg-green-50 dark:bg-green-900/10">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-500" />
                <div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white">
                    {stats.resolved}
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">Resolved</div>
                </div>
              </div>
            </div>
          </div>
          
          {stats.total > 0 && (
            <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-700 rounded-lg">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-400">
                  Resolution Rate: <span className="font-semibold text-[#00A79D]">{stats.resolutionRate}%</span>
                </span>
                <span className="text-slate-600 dark:text-slate-400">
                  Total: <span className="font-semibold">{stats.total}</span>
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Search and Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search non-conformities..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <div className="flex gap-2">
            <select
              value={filterType}
              onChange={(e) => handleFilterChange('type', e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-md text-sm bg-white dark:bg-slate-800 dark:border-slate-600"
            >
              <option value="all">All Types</option>
              <option value="MAJOR">Major</option>
              <option value="MINOR">Minor</option>
              <option value="OBSERVATION">Observation</option>
            </select>
            
            <select
              value={filterStatus}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-md text-sm bg-white dark:bg-slate-800 dark:border-slate-600"
            >
              <option value="all">All Status</option>
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>
          
          <Button 
            onClick={handleCreateNonConformity} 
            size="sm"
            className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add NC
          </Button>
        </div>

        {/* Non-Conformities Table */}
        <div className="border border-slate-200/60 rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200/60">
                <TableHead className="text-slate-700 dark:text-slate-300">Program</TableHead>
                <TableHead className="text-slate-700 dark:text-slate-300">Department</TableHead>
                <TableHead className="text-slate-700 dark:text-slate-300">Title</TableHead>
                <TableHead className="text-slate-700 dark:text-slate-300">Type</TableHead>
                <TableHead className="text-slate-700 dark:text-slate-300">Severity</TableHead>
                <TableHead className="text-slate-700 dark:text-slate-300">Status</TableHead>
                <TableHead className="text-slate-700 dark:text-slate-300">Date</TableHead>
                <TableHead className="text-slate-700 dark:text-slate-300">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-slate-200/60">
              {filteredNonConformities.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-slate-500">
                    <XCircle className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                    <p>No non-conformities found</p>
                    <p className="text-sm text-slate-400">
                      {searchTerm || filterType !== "all" || filterStatus !== "all" 
                        ? "Try adjusting your search or filter criteria"
                        : "No non-conformities have been recorded yet"
                      }
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                filteredNonConformities.map((nc) => (
                  <TableRow key={nc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <TableCell className="font-medium text-slate-900 dark:text-white">
                      {nc.auditProgram || '-'}
                    </TableCell>
                    <TableCell className="text-slate-600 dark:text-slate-400">
                      {nc.department || '-'}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-sm text-slate-900 dark:text-white">{nc.title}</div>
                      <div className="text-xs text-slate-500 mt-1 truncate max-w-xs" title={nc.description}>
                        {nc.description}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={`text-xs border ${getTypeColor(nc.type)}`}>
                        {nc.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={`text-xs border ${getSeverityColor(nc.severity)}`}>
                        {nc.severity}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={`text-xs border ${getStatusColor(nc.status)}`}>
                        {nc.status.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-slate-600 dark:text-slate-400">
                      {new Date(nc.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewNonConformity(nc)}
                          className="text-slate-600 hover:text-slate-900"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCorrectiveAction(nc)}
                          disabled={correctiveActionLoadingId === nc.id}
                          className="text-[#EF8201] hover:text-[#EF8201]/80"
                        >
                          {correctiveActionLoadingId === nc.id ? (
                            <div className="animate-spin h-4 w-4 border-2 border-[#EF8201] border-t-transparent rounded-full" />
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

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-6 flex justify-center items-center gap-2">
            <Button
              variant="outline"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="text-slate-600 hover:text-slate-900"
            >
              Previous
            </Button>
            <span className="text-slate-600 dark:text-slate-400">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="text-slate-600 hover:text-slate-900"
            >
              Next
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
} 