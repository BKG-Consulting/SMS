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
  TrendingUp, 
  Search, 
  Plus,
  XCircle,
  ClipboardCheck,
  Lightbulb,
  Clock,
  CheckCircle,
  Target,
  FileText,
  Users,
  Calendar,
  AlertTriangle
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { getImprovementOpportunities } from "@/api/preventiveActionService";

interface ImprovementsSectionProps {
  selectedTimeFrame?: string;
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
  opportunity: string;
  actionPlan?: string;
  status: string;
  dueDate?: string;
  completedAt?: string;
  createdAt: string;
}

// Helper function to compute statistics
const computeImprovementStats = (improvements: ImprovementOpportunity[]) => {
  const total = improvements.length;
  const open = improvements.filter(imp => imp.status === 'OPEN').length;
  const inProgress = improvements.filter(imp => imp.status === 'IN_PROGRESS').length;
  const completed = improvements.filter(imp => imp.status === 'COMPLETED').length;
  const closed = improvements.filter(imp => imp.status === 'CLOSED').length;
  const overdue = improvements.filter(imp => {
    if (!imp.dueDate || imp.status === 'COMPLETED' || imp.status === 'CLOSED') return false;
    return new Date(imp.dueDate) < new Date();
  }).length;

  return {
    total,
    open,
    inProgress,
    completed,
    closed,
    overdue,
    completionRate: total > 0 ? (((completed + closed) / total) * 100).toFixed(1) : '0'
  };
};

export default function ImprovementsSection({ selectedTimeFrame }: ImprovementsSectionProps) {
  const { accessToken } = useAuthStore();
  const [improvements, setImprovements] = useState<ImprovementOpportunity[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const router = useRouter();
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Memoized computations
  const stats = useMemo(() => computeImprovementStats(improvements), [improvements]);

  const filteredImprovements = useMemo(() => {
    return improvements.filter((imp) => {
      const f = imp.finding;
      const matchesSearch = 
        f.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (f.description || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (f.audit.auditProgram.title || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (f.department || "").toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = filterStatus === "all" || imp.status === filterStatus;
      
      return matchesSearch && matchesStatus;
    });
  }, [improvements, searchTerm, filterStatus]);

  // Load improvements with error handling
  const loadImprovements = useCallback(async () => {
    if (!accessToken) return;
    
    try {
      setIsLoading(true);
      const data = await getImprovementOpportunities(accessToken);
      setImprovements(data.opportunities || []);
    } catch (error) {
      console.error("Error loading improvements:", error);
      toast.error("Failed to load improvement opportunities");
    } finally {
      setIsLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    loadImprovements();
  }, [loadImprovements, selectedTimeFrame]);

  // Optimized handlers
  const getStatusColor = useCallback((status: string) => {
    switch (status.toUpperCase()) {
      case 'OPEN':
        return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800';
      case 'IN_PROGRESS':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800';
      case 'COMPLETED':
        return 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800';
      case 'CLOSED':
        return 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:border-slate-600';
    }
  }, []);

  const handlePreventiveAction = useCallback(async (imp: ImprovementOpportunity) => {
    setActionLoadingId(imp.id);
    try {
      router.push(`/auditors/preventive-actions/${imp.id}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to launch preventive action");
    } finally {
      setActionLoadingId(null);
    }
  }, [router]);

  const handleCreateImprovement = useCallback(() => {
    toast.info('Creating new improvement opportunity');
  }, []);

  const handleRefresh = useCallback(() => {
    loadImprovements();
    toast.success('Improvement opportunities refreshed');
  }, [loadImprovements]);

  const isOverdue = useCallback((dueDate?: string) => {
    if (!dueDate) return false;
    return new Date(dueDate) < new Date();
  }, []);

  if (isLoading) {
    return (
      <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#00A79D]"></div>
            <span className="ml-3 text-slate-600 dark:text-slate-400">Loading improvement opportunities...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border border-slate-200/60 shadow-sm bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm">
      <CardHeader className="pb-4 bg-gradient-to-r from-slate-50 to-white dark:from-slate-800 dark:to-slate-700 border-b border-slate-200/60">
        <CardTitle className="text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2">
          <div className="p-2 bg-gradient-to-br from-blue-500/10 to-blue-500/5 dark:from-blue-500/20 dark:to-blue-500/10 rounded-lg border border-blue-500/20">
            <Lightbulb className="h-5 w-5 text-blue-500" />
          </div>
          Improvement Opportunities
        </CardTitle>
        <CardDescription className="text-slate-600 dark:text-slate-400">
          Track and manage improvement opportunities for preventive actions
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
            <div className="p-4 rounded-lg border border-slate-200/60 bg-blue-50 dark:bg-blue-900/10">
              <div className="flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-blue-500" />
                <div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white">
                    {stats.open}
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">Open</div>
                </div>
              </div>
            </div>
            
            <div className="p-4 rounded-lg border border-slate-200/60 bg-yellow-50 dark:bg-yellow-900/10">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-yellow-500" />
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
                    {stats.completed}
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">Completed</div>
                </div>
              </div>
            </div>
            
            <div className="p-4 rounded-lg border border-slate-200/60 bg-orange-50 dark:bg-orange-900/10">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-orange-500" />
                <div>
                  <div className="text-2xl font-bold text-slate-900 dark:text-white">
                    {stats.overdue}
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-400">Overdue</div>
                </div>
              </div>
            </div>
          </div>
          
          {stats.total > 0 && (
            <div className="mt-4 p-3 bg-slate-50 dark:bg-slate-700 rounded-lg">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-400">
                  Completion Rate: <span className="font-semibold text-[#00A79D]">{stats.completionRate}%</span>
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
              placeholder="Search improvement opportunities..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <div className="flex gap-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 border border-slate-300 rounded-md text-sm bg-white dark:bg-slate-800 dark:border-slate-600"
            >
              <option value="all">All Status</option>
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Completed</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>
          
          <Button 
            onClick={handleCreateImprovement} 
            size="sm"
            className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Opportunity
          </Button>
        </div>

        {/* Improvements Table */}
        <div className="border border-slate-200/60 rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200/60">
                <TableHead className="text-slate-700 dark:text-slate-300">Program</TableHead>
                <TableHead className="text-slate-700 dark:text-slate-300">Department</TableHead>
                <TableHead className="text-slate-700 dark:text-slate-300">Opportunity</TableHead>
                <TableHead className="text-slate-700 dark:text-slate-300">Status</TableHead>
                <TableHead className="text-slate-700 dark:text-slate-300">Due Date</TableHead>
                <TableHead className="text-slate-700 dark:text-slate-300">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-slate-200/60">
              {filteredImprovements.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                    <Lightbulb className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                    <p>No improvement opportunities found</p>
                    <p className="text-sm text-slate-400">
                      {searchTerm || filterStatus !== "all" 
                        ? "Try adjusting your search or filter criteria"
                        : "No improvement opportunities have been recorded yet"
                      }
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                filteredImprovements.map((imp) => (
                  <TableRow key={imp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <TableCell className="font-medium text-slate-900 dark:text-white">
                      {imp.finding.audit.auditProgram.title || '-'}
                    </TableCell>
                    <TableCell className="text-slate-600 dark:text-slate-400">
                      {imp.finding.department || '-'}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium text-sm text-slate-900 dark:text-white">
                        {imp.finding.title}
                      </div>
                      <div className="text-xs text-slate-500 mt-1 truncate max-w-xs" title={imp.finding.description}>
                        {imp.finding.description || imp.opportunity}
                      </div>
                      {imp.finding.criteria && (
                        <div className="text-xs text-slate-400 mt-1">
                          Clause: {imp.finding.criteria}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge className={`text-xs border ${getStatusColor(imp.status)}`}>
                        {imp.status.replace('_', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-slate-600 dark:text-slate-400">
                        {imp.dueDate ? (
                          <div className={`flex items-center gap-1 ${isOverdue(imp.dueDate) ? 'text-red-600' : ''}`}>
                            <Calendar className="h-3 w-3" />
                            {new Date(imp.dueDate).toLocaleDateString()}
                            {isOverdue(imp.dueDate) && (
                              <Badge variant="destructive" className="text-xs ml-1">
                                Overdue
                              </Badge>
                            )}
                          </div>
                        ) : (
                          '-'
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handlePreventiveAction(imp)}
                          disabled={actionLoadingId === imp.id}
                          className="text-[#EF8201] hover:text-[#EF8201]/80"
                        >
                          {actionLoadingId === imp.id ? (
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
      </CardContent>
    </Card>
  );
} 