"use client";

import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Search,
  Plus,
  FileText,
  Calendar,
  User,
  Building,
  Target,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Filter,
  BarChart3,
  Users,
  Eye,
  Edit,
  Trash2,
  Tag
} from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { format } from "date-fns";

// Import finding service
import { commitFindings, finishCategorization, updateFindingCategory } from "@/api/findingService";
import { useAuthStore } from "@/store/authStore";
import AddFindingModal from "./AddFindingModal";

interface AuditFindingsManagementProps {
  audit: any;
  program: any;
  currentUser: any;
  findings: any[];
  loading: boolean;
  isTeamLeader: boolean;
  onRefresh: () => Promise<void>;
}

interface FindingStats {
  total: number;
  pending: number;
  underReview: number;
  accepted: number;
  refused: number;
  compliance: number;
  improvement: number;
  nonConformity: number;
}

export default function AuditFindingsManagement({
  audit,
  program,
  currentUser,
  findings,
  loading,
  isTeamLeader,
  onRefresh
}: AuditFindingsManagementProps) {
  const router = useRouter();
  const { accessToken } = useAuthStore();
  
  // State
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isAddFindingModalOpen, setIsAddFindingModalOpen] = useState(false);
  
  // Categorization state
  const [categorizationMode, setCategorizationMode] = useState(false);
  const [categorizationLoading, setCategorizationLoading] = useState(false);
  const [showDebug, setShowDebug] = useState(false);

  // Get unique departments from audit scope
  const departments = useMemo(() => {
    return audit?.scope || [];
  }, [audit?.scope]);

  // Filter findings based on search and filters
  const filteredFindings = useMemo(() => {
    return findings.filter(finding => {
      const matchesSearch = finding.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           finding.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           finding.department.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesDepartment = selectedDepartment === "all" || finding.department === selectedDepartment;
      const matchesStatus = selectedStatus === "all" || finding.status === selectedStatus;
      const matchesCategory = selectedCategory === "all" || finding.category === selectedCategory;
      
      return matchesSearch && matchesDepartment && matchesStatus && matchesCategory;
    });
  }, [findings, searchTerm, selectedDepartment, selectedStatus, selectedCategory]);

  // Calculate statistics
  const stats: FindingStats = useMemo(() => {
    const filtered = selectedDepartment === "all" ? findings : findings.filter(f => f.department === selectedDepartment);
    
    return {
      total: filtered.length,
      pending: filtered.filter(f => f.status === "PENDING").length,
      underReview: filtered.filter(f => f.status === "UNDER_REVIEW").length,
      accepted: filtered.filter(f => f.status === "ACCEPTED").length,
      refused: filtered.filter(f => f.status === "REFUSED").length,
      compliance: filtered.filter(f => f.category === "COMPLIANCE").length,
      improvement: filtered.filter(f => f.category === "IMPROVEMENT").length,
      nonConformity: filtered.filter(f => f.category === "NON_CONFORMITY").length,
    };
  }, [findings, selectedDepartment]);

  // Status color mapping
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400';
      case 'UNDER_REVIEW':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case 'ACCEPTED':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'REFUSED':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800/30 dark:text-slate-400';
    }
  };

  // Category color mapping
  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'COMPLIANCE':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'IMPROVEMENT':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case 'NON_CONFORMITY':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800/30 dark:text-slate-400';
    }
  };

  // Handle create finding
  const handleCreateFinding = () => {
    setIsAddFindingModalOpen(true);
  };

  // Handle edit finding
  const handleEditFinding = (finding: any) => {
    router.push(`/auditors/findings?auditId=${audit.id}&findingId=${finding.id}`);
  };

  // Handle view finding details
  const handleViewFinding = (finding: any) => {
    router.push(`/audits/${program.id}/${audit.id}/findings/${finding.id}`);
  };

  // Handle commit findings for department
  const handleCommitFindings = async (department?: string) => {
    if (!accessToken) return;
    
    try {
      await commitFindings(audit.id, accessToken, department);
      const message = department ? `Findings for ${department} committed successfully` : 'All findings committed successfully';
      toast.success(message);
      onRefresh();
    } catch (error) {
      console.error("Failed to commit findings:", error);
      toast.error("Failed to commit findings");
    }
  };

  // Handle categorization
  const handleUpdateFindingCategory = async (findingId: string, category: string) => {
    if (!accessToken) return;
    
    try {
      await updateFindingCategory(findingId, category, accessToken);
      toast.success("Finding category updated");
      onRefresh();
    } catch (error) {
      console.error("Failed to update finding category:", error);
      toast.error("Failed to update finding category");
    }
  };

  const handleFinishCategorization = async (department?: string) => {
    if (!accessToken) return;
    
    setCategorizationLoading(true);
    try {
      if (department) {
        await finishCategorization(audit.id, department, accessToken);
        toast.success(`Categorization completed for ${department}`);
      } else {
        // Finish for all departments
        const deptList = departments;
        for (const dept of deptList) {
          await finishCategorization(audit.id, dept, accessToken);
        }
        toast.success("Categorization completed for all departments");
      }
      
      setCategorizationMode(false);
      onRefresh();
    } catch (error) {
      console.error("Failed to finish categorization:", error);
      toast.error("Failed to finish categorization");
    } finally {
      setCategorizationLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            Audit Findings Management
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Manage and track findings for {program.title} - Audit #{audit.auditNo}
          </p>
        </div>
        {isTeamLeader && (
          <Button 
            onClick={handleCreateFinding}
            className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Finding
          </Button>
        )}
      </div>

      {/* Audit Context Card */}
      <Card className="border-[#00A79D]/20 bg-gradient-to-r from-[#00A79D]/5 to-[#EF8201]/5">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-3">
            <div className="bg-[#00A79D]/10 p-2 rounded-lg">
              <FileText className="h-5 w-5 text-[#00A79D]" />
            </div>
            <div>
              <CardTitle className="text-lg text-slate-900 dark:text-slate-100">
                {program.title}
              </CardTitle>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Audit #{audit.auditNo} • {audit.type} Audit
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="flex items-center gap-2">
            <Target className="h-4 w-4 text-slate-500" />
            <span className="text-sm text-slate-600 dark:text-slate-400">
              {departments.length} Departments
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-slate-500" />
            <span className="text-sm text-slate-600 dark:text-slate-400">
              {audit.auditDateFrom ? format(new Date(audit.auditDateFrom), 'MMM dd, yyyy') : 'TBD'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-slate-500" />
            <span className="text-sm text-slate-600 dark:text-slate-400">
              {audit.teamMembers?.length || 0} Team Members
            </span>
          </div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-slate-500" />
            <span className="text-sm text-slate-600 dark:text-slate-400">
              {findings.length} Findings
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
        <Card className="border-slate-200/60 dark:border-slate-800/60">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <div className="bg-slate-100 dark:bg-slate-800 p-2 rounded-lg">
                <FileText className="h-4 w-4 text-slate-600 dark:text-slate-400" />
              </div>
              <div>
                <p className="text-xs text-slate-600 dark:text-slate-400">Total</p>
                <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-amber-200/60 dark:border-amber-800/60">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <div className="bg-amber-100 dark:bg-amber-900/30 p-2 rounded-lg">
                <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-xs text-amber-600 dark:text-amber-400">Pending</p>
                <p className="text-lg font-semibold text-amber-900 dark:text-amber-100">{stats.pending}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-blue-200/60 dark:border-blue-800/60">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-lg">
                <Eye className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-xs text-blue-600 dark:text-blue-400">Review</p>
                <p className="text-lg font-semibold text-blue-900 dark:text-blue-100">{stats.underReview}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-green-200/60 dark:border-green-800/60">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-lg">
                <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-xs text-green-600 dark:text-green-400">Accepted</p>
                <p className="text-lg font-semibold text-green-900 dark:text-green-100">{stats.accepted}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-green-200/60 dark:border-green-800/60">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-lg">
                <TrendingUp className="h-4 w-4 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-xs text-green-600 dark:text-green-400">Positives</p>
                <p className="text-lg font-semibold text-green-900 dark:text-green-100">{stats.compliance}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-blue-200/60 dark:border-blue-800/60">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-lg">
                <Target className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-xs text-blue-600 dark:text-blue-400">Observations</p>
                <p className="text-lg font-semibold text-blue-900 dark:text-blue-100">{stats.improvement}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-red-200/60 dark:border-red-800/60">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <div className="bg-red-100 dark:bg-red-900/30 p-2 rounded-lg">
                <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-xs text-red-600 dark:text-red-400">Non-Conformities</p>
                <p className="text-lg font-semibold text-red-900 dark:text-red-100">{stats.nonConformity}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-red-200/60 dark:border-red-800/60">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <div className="bg-red-100 dark:bg-red-900/30 p-2 rounded-lg">
                <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-xs text-red-600 dark:text-red-400">Refused</p>
                <p className="text-lg font-semibold text-red-900 dark:text-red-100">{stats.refused}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters Section */}
      <Card className="border-slate-200/60 dark:border-slate-800/60">
        <CardHeader className="pb-4">
          <div className="flex items-center gap-2">
            <Filter className="h-5 w-5 text-slate-600 dark:text-slate-400" />
            <CardTitle className="text-lg">Filters & Search</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
                <Input
                  placeholder="Search findings..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
              <SelectTrigger>
                <SelectValue placeholder="All Departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map((dept: string) => (
                  <SelectItem key={dept} value={dept}>
                    {dept}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger>
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
                <SelectItem value="ACCEPTED">Accepted</SelectItem>
                <SelectItem value="REFUSED">Refused</SelectItem>
              </SelectContent>
            </Select>

            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger>
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="COMPLIANCE">Positives</SelectItem>
                <SelectItem value="IMPROVEMENT">Observations</SelectItem>
                <SelectItem value="NON_CONFORMITY">Non-Conformities</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isTeamLeader && findings.filter(f => f.status === "PENDING").length > 0 && (
            <div className="flex flex-wrap gap-2 pt-4 border-t border-slate-200/60 dark:border-slate-800/60">
              <Button
                onClick={() => handleCommitFindings()}
                variant="outline"
                size="sm"
                className="text-[#00A79D] border-[#00A79D]/20 hover:bg-[#00A79D]/10"
              >
                Commit All Pending Findings
              </Button>
              {departments.map((dept: string) => {
                const deptPendingCount = findings.filter(f => f.department === dept && f.status === "PENDING").length;
                if (deptPendingCount === 0) return null;
                
                return (
                  <Button
                    key={dept}
                    onClick={() => handleCommitFindings(dept)}
                    variant="outline"
                    size="sm"
                    className="text-blue-600 border-blue-200 hover:bg-blue-50"
                  >
                    Commit {dept} ({deptPendingCount})
                  </Button>
                );
              })}
            </div>
          )}

          {/* Debug Section */}
          {isTeamLeader && (
            <div className="pt-4 border-t border-slate-200/60 dark:border-slate-800/60">
              <Button
                onClick={() => setShowDebug(!showDebug)}
                variant="outline"
                size="sm"
                className="text-purple-600 border-purple-200 hover:bg-purple-50"
              >
                {showDebug ? "Hide Debug" : "Show Debug Info"}
              </Button>
              
              {showDebug && (
                <div className="mt-3 p-4 bg-purple-50/50 dark:bg-purple-950/20 rounded-lg border border-purple-200 dark:border-purple-800">
                  <h4 className="font-medium text-purple-700 dark:text-purple-300 mb-2">Debug Information</h4>
                  <div className="space-y-2 text-xs text-purple-600 dark:text-purple-400">
                    <div>
                      <strong>Is Team Leader:</strong> {isTeamLeader ? "✅ Yes" : "❌ No"}
                    </div>
                    <div>
                      <strong>Total Findings:</strong> {findings.length}
                    </div>
                    <div>
                      <strong>Findings by Status:</strong>
                      <ul className="ml-4 mt-1">
                        <li>PENDING: {findings.filter(f => f.status === "PENDING").length}</li>
                        <li>UNDER_REVIEW: {findings.filter(f => f.status === "UNDER_REVIEW").length}</li>
                        <li>ACCEPTED: {findings.filter(f => f.status === "ACCEPTED").length}</li>
                        <li>REFUSED: {findings.filter(f => f.status === "REFUSED").length}</li>
                      </ul>
                    </div>
                    <div>
                      <strong>HOD Reviewed Findings:</strong>
                      <ul className="ml-4 mt-1">
                        <li>With hodReviewed=true: {findings.filter(f => f.hodReviewed === true).length}</li>
                        <li>With hodReviewed=false: {findings.filter(f => f.hodReviewed === false).length}</li>
                        <li>With hodReviewed=undefined: {findings.filter(f => f.hodReviewed === undefined).length}</li>
                      </ul>
                    </div>
                    <div>
                      <strong>Ready for Categorization:</strong> {findings.filter(f => (f.status === "ACCEPTED" || f.status === "REFUSED") && (f.hodReviewed === true || f.hodReviewed === undefined)).length}
                    </div>
                    <div>
                      <strong>Categorization Condition Met:</strong> {
                        isTeamLeader && findings.filter(f => (f.status === "ACCEPTED" || f.status === "REFUSED") && (f.hodReviewed === true || f.hodReviewed === undefined)).length > 0 
                          ? "✅ Yes - Should show categorization" 
                          : "❌ No - Categorization hidden"
                      }
                    </div>
                    <div className="mt-2">
                      <strong>Sample Finding Details:</strong>
                      {findings.length > 0 && (
                        <pre className="text-xs bg-white dark:bg-gray-900 p-2 rounded mt-1 overflow-auto">
                          {JSON.stringify({
                            id: findings[0].id,
                            status: findings[0].status,
                            hodReviewed: findings[0].hodReviewed,
                            category: findings[0].category,
                            department: findings[0].department
                          }, null, 2)}
                        </pre>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Categorization Section */}
          {isTeamLeader && findings.filter(f => (f.status === "ACCEPTED" || f.status === "REFUSED")).length > 0 && (
            <div className="pt-4 border-t border-slate-200/60 dark:border-slate-800/60">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-orange-600" />
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Categorization Phase
                  </span>
                </div>
                <Button
                  onClick={() => setCategorizationMode(!categorizationMode)}
                  variant="outline"
                  size="sm"
                  className="text-orange-600 border-orange-200 hover:bg-orange-50"
                >
                  {categorizationMode ? "Exit Categorization" : "Start Categorization"}
                </Button>
              </div>
              
              {categorizationMode && (
                <div className="space-y-3 p-4 bg-orange-50/50 dark:bg-orange-950/20 rounded-lg border border-orange-200 dark:border-orange-800">
                  <p className="text-sm text-orange-700 dark:text-orange-300">
                    Review findings and assign appropriate categories. All findings must be categorized before finishing.
                  </p>
                  
                  <div className="flex flex-wrap gap-2">
                    <Button
                      onClick={() => handleFinishCategorization()}
                      disabled={categorizationLoading}
                      size="sm"
                      className="bg-orange-600 hover:bg-orange-700 text-white"
                    >
                      {categorizationLoading ? "Processing..." : "Finish All Categorization"}
                    </Button>
                    
                    {departments.map((dept: string) => {
                      const deptReadyCount = findings.filter(f => 
                        f.department === dept && 
                        (f.status === "ACCEPTED" || f.status === "REFUSED")
                      ).length;
                      if (deptReadyCount === 0) return null;
                      
                      return (
                        <Button
                          key={dept}
                          onClick={() => handleFinishCategorization(dept)}
                          disabled={categorizationLoading}
                          variant="outline"
                          size="sm"
                          className="text-orange-600 border-orange-200 hover:bg-orange-50"
                        >
                          Finish {dept} ({deptReadyCount})
                        </Button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Findings List */}
      <Card className="border-slate-200/60 dark:border-slate-800/60">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Findings ({filteredFindings.length})</span>
            <Badge variant="outline" className="text-xs">
              {selectedDepartment === "all" ? "All Departments" : selectedDepartment}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {(() => {
            if (loading) {
              return (
                <div className="space-y-4">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="animate-pulse">
                      <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-3/4 mb-2"></div>
                      <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded w-1/2"></div>
                    </div>
                  ))}
                </div>
              );
            }
            
            if (filteredFindings.length === 0) {
              return (
                <div className="text-center py-12">
                  <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">
                    No findings found
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                    {searchTerm || selectedDepartment !== "all" || selectedStatus !== "all" || selectedCategory !== "all"
                      ? "Try adjusting your filters or search terms."
                      : "Start by creating your first finding for this audit."}
                  </p>
                  {isTeamLeader && (
                    <Button 
                      onClick={handleCreateFinding}
                      className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Create First Finding
                    </Button>
                  )}
                </div>
              );
            }
            
            return (
              <div className="space-y-4">
                {filteredFindings.map((finding) => {
                  const categoryBadgeText = (() => {
                    if (finding.category === 'NON_CONFORMITY') return 'NC';
                    if (finding.category === 'COMPLIANCE') return 'Positive';
                    return 'Observation';
                  })();
                  
                  return (
                    <Card key={finding.id} className="border-slate-200/60 dark:border-slate-800/60 hover:shadow-md transition-shadow">
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-2">
                              <h4 className="font-medium text-slate-900 dark:text-slate-100 truncate">
                                {finding.title}
                              </h4>
                              <Badge className={getStatusColor(finding.status)}>
                                {finding.status.replace('_', ' ')}
                              </Badge>
                              {finding.category && (
                                <Badge className={getCategoryColor(finding.category)}>
                                  {categoryBadgeText}
                                </Badge>
                              )}
                            </div>
                            
                            <p className="text-sm text-slate-600 dark:text-slate-400 mb-3 line-clamp-2">
                              {finding.description}
                            </p>
                            
                            <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                              <div className="flex items-center gap-1">
                                <Building className="h-3 w-3" />
                                <span>{finding.department}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <User className="h-3 w-3" />
                                <span>{finding.createdBy?.firstName} {finding.createdBy?.lastName}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                <span>{format(new Date(finding.createdAt), 'MMM dd, yyyy')}</span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-2 ml-4">
                            {/* Categorization dropdown when in categorization mode */}
                            {categorizationMode && isTeamLeader && (finding.status === "ACCEPTED" || finding.status === "REFUSED") && (
                              <Select 
                                value={finding.category || ""} 
                                onValueChange={(value) => handleUpdateFindingCategory(finding.id, value)}
                              >
                                <SelectTrigger className="w-32 h-8">
                                  <SelectValue placeholder="Category" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="COMPLIANCE">Positive</SelectItem>
                                  <SelectItem value="IMPROVEMENT">Observation</SelectItem>
                                  <SelectItem value="NON_CONFORMITY">Non-Conformity</SelectItem>
                                </SelectContent>
                              </Select>
                            )}
                            
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleViewFinding(finding)}
                            >
                              <Eye className="h-3 w-3" />
                            </Button>
                            {(isTeamLeader || finding.createdById === currentUser?.id) && finding.status === "PENDING" && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleEditFinding(finding)}
                                >
                                  <Edit className="h-3 w-3" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                  onClick={() => {
                                    // Handle delete finding
                                    if (window.confirm("Are you sure you want to delete this finding?")) {
                                      // Add delete logic here
                                    }
                                  }}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            );
          })()}
        </CardContent>
      </Card>

      {/* Add Finding Modal */}
      <AddFindingModal
        open={isAddFindingModalOpen}
        onOpenChange={setIsAddFindingModalOpen}
        onSuccess={onRefresh}
        audit={audit}
        departments={departments}
      />
    </div>
  );
}
