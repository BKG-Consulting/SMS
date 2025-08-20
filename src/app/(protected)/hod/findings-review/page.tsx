"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Calendar,
  Building,
  User,
  FileText,
  ArrowLeft,
  MessageSquare,
  Clock,
  Shield
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/authStore";
import { getFindingsByAudit, hodReviewFinding } from "@/api/findingService";
import { format } from "date-fns";
import { usePermissions } from "@/context/permission-context";

interface Finding {
  id: string;
  title: string;
  description: string;
  criteria: string;
  department: string;
  category: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  categorizationFinished?: boolean;
  categorizationFinishedAt?: string;
  createdBy?: {
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  audit?: {
    id: string;
    auditNo: string;
    title: string;
    program?: {
      title?: string;
    };
  };
  hodFeedback?: string;
  hodReviewedAt?: string;
}

// Add type definitions for user roles and departments
interface Department {
  name: string;
}

interface Role {
  name: string;
  rolePermissions?: Array<{
    permission?: {
      module: string;
      action: string;
    };
    allowed: boolean;
  }>;
}

interface DepartmentRole {
  role: Role;
  department: Department;
}

export default function HODFindingsReviewPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { accessToken, user } = useAuthStore();
  const { permissions, hasPermission } = usePermissions();
  
  const auditId = searchParams.get("auditId");
  const department = searchParams.get("department");
  
  const [findings, setFindings] = useState<Finding[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ [key: string]: string }>({});
  const [accessDenied, setAccessDenied] = useState(false);

  useEffect(() => {
    if (auditId && accessToken) {
      // Check permissions first
      if (!hasPermission('auditFinding:update')) {
        setAccessDenied(true);
        setLoading(false);
        return;
      }
      loadFindings();
    }
  }, [auditId, accessToken, hasPermission]);

  const loadFindings = async () => {
    if (!auditId || !accessToken) return;
    
    setLoading(true);
    try {
      if (!user) {
        toast.error("User information not available");
        setFindings([]);
        setLoading(false);
        return;
      }

      // Get user's assigned departments based on their roles and permissions
      const userDepartmentNames = new Set<string>();
      
      // Check if user has tenant-wide auditFinding:update permission
      const hasTenantWidePermission = hasPermission('auditFinding:update');
      
      if (hasTenantWidePermission) {
        // User has tenant-wide permission, get their department assignments
        user.userDepartmentRoles?.forEach((deptRole: DepartmentRole) => {
          userDepartmentNames.add(deptRole.department.name);
        });
        
        // Also include primary department if available
        if (user.primaryDepartment?.name) {
          userDepartmentNames.add(user.primaryDepartment.name);
        }
      } else {
        // User only has department-specific permissions
        // Only include departments where they have the auditFinding:update permission
        user.userDepartmentRoles?.forEach((deptRole: DepartmentRole) => {
          // Check if this role has the auditFinding:update permission
          const roleHasPermission = deptRole.role?.rolePermissions?.some((rp: any) => 
            rp.permission?.module === 'auditFinding' && 
            rp.permission?.action === 'update' && 
            rp.allowed
          );
          
          if (roleHasPermission) {
            userDepartmentNames.add(deptRole.department.name);
          }
        });
      }
      
      const userDeptNamesArray = Array.from(userDepartmentNames);
      
      if (userDeptNamesArray.length === 0) {
        toast.error("You don't have permission to review findings for any departments");
        setFindings([]);
        setLoading(false);
        return;
      }

      // Fetch all findings for the audit
      const response = await getFindingsByAudit(auditId, accessToken);
      
      // Filter findings for HOD - include both pending review and categorized findings
      const hodFindings = response.findings.filter((finding: Finding) => {
        // CRITICAL: Only show findings from user's own departments
        const isUserDepartment = userDeptNamesArray.includes(finding.department);
        
        // Match specific department filter if provided (but still within user's departments)
        const matchesDeptFilter = !department || finding.department === department;
        
        // Include findings that are either:
        // 1. Under review (pending HOD action)
        // 2. Already reviewed by HOD (ACCEPTED/REFUSED) - for viewing categorized results
        const isRelevantStatus = finding.status === 'UNDER_REVIEW' || 
                                finding.status === 'ACCEPTED' || 
                                finding.status === 'REFUSED';
        
        return isUserDepartment && matchesDeptFilter && isRelevantStatus;
      });
      
      setFindings(hodFindings);
    } catch (error) {
      console.error("Failed to load findings:", error);
      toast.error("Failed to load findings for review");
    } finally {
      setLoading(false);
    }
  };

  const handleReview = async (findingId: string, status: 'ACCEPTED' | 'REFUSED') => {
    if (!accessToken) return;
    
    // Check permission before allowing review
    if (!hasPermission('auditFinding:update')) {
      toast.error("You don't have permission to review findings");
      return;
    }
    
    setSubmitting(findingId);
    try {
      await hodReviewFinding(
        findingId, 
        status, 
        feedback[findingId] || undefined, 
        accessToken
      );
      
      toast.success(`Finding ${status.toLowerCase()} successfully`);
      
      // Remove from local state
      setFindings(prev => prev.filter(f => f.id !== findingId));
      
      // Clear feedback
      setFeedback(prev => {
        const newFeedback = { ...prev };
        delete newFeedback[findingId];
        return newFeedback;
      });
      
    } catch (error) {
      console.error("Failed to review finding:", error);
      toast.error("Failed to submit review");
    } finally {
      setSubmitting(null);
    }
  };

  const getCategoryColor = (category: string | null | undefined) => {
    switch (category) {
      case 'NON_CONFORMITY':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      case 'IMPROVEMENT_OPPORTUNITY':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400';
      case 'COMPLIANCE':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800/30 dark:text-slate-400';
    }
  };

  const getCategoryIcon = (category: string | null | undefined) => {
    switch (category) {
      case 'NON_CONFORMITY':
        return <XCircle className="h-4 w-4" />;
      case 'IMPROVEMENT_OPPORTUNITY':
        return <AlertTriangle className="h-4 w-4" />;
      case 'COMPLIANCE':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Header Skeleton */}
          <Card className="border-slate-200/60 dark:border-slate-800/60">
            <CardHeader className="space-y-4">
              <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded w-1/3 animate-pulse"></div>
              <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-2/3 animate-pulse"></div>
            </CardHeader>
          </Card>
          
          {/* Findings Skeleton */}
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-6 bg-slate-200 dark:bg-slate-700 rounded w-3/4"></div>
                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/2"></div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-full"></div>
                <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-5/6"></div>
                <div className="h-10 bg-slate-200 dark:bg-slate-700 rounded w-full"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (accessDenied) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 p-6">
        <div className="max-w-6xl mx-auto space-y-6">
          <Card className="border-red-200/60 dark:border-red-800/60 bg-red-50/50 dark:bg-red-900/20">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="bg-red-100 dark:bg-red-900/30 p-4 rounded-full mb-4">
                <Shield className="h-12 w-12 text-red-600 dark:text-red-400" />
              </div>
              <h3 className="text-xl font-semibold text-red-900 dark:text-red-100 mb-2">
                Access Denied
              </h3>
              <p className="text-red-700 dark:text-red-300 text-center mb-4">
                You don't have permission to review findings. 
                <br />
                Required permission: <code className="bg-red-100 dark:bg-red-900/30 px-2 py-1 rounded text-sm">auditFinding:update</code>
              </p>
              <Button
                variant="outline"
                onClick={() => router.back()}
                className="border-red-200 text-red-700 hover:bg-red-50 hover:border-red-300 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Go Back
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-lg bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
          <CardHeader className="bg-gradient-to-r from-[#00A79D]/10 to-[#EF8201]/10 border-b border-slate-200/60 dark:border-slate-800/60">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => router.back()}
                  className="hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back
                </Button>
                <div className="bg-[#00A79D]/10 p-3 rounded-xl">
                  <Shield className="h-8 w-8 text-[#00A79D]" />
                </div>
                <div>
                  <CardTitle className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                    HOD Findings Review
                  </CardTitle>
                  <p className="text-slate-600 dark:text-slate-400 mt-1">
                    {(() => {
                      const pendingCount = findings.filter(f => f.status === 'UNDER_REVIEW').length;
                      const categorizedCount = findings.filter(f => f.categorizationFinished).length;
                      
                      if (pendingCount > 0) {
                        return "Review and approve/reject audit findings for your department";
                      } else if (categorizedCount > 0) {
                        return "View categorized findings that have been processed for your department";
                      } else {
                        return "No findings available for review or viewing";
                      }
                    })()}
                  </p>
                </div>
              </div>
              
              <div className="text-right">
                {(() => {
                  const pendingCount = findings.filter(f => f.status === 'UNDER_REVIEW').length;
                  const categorizedCount = findings.filter(f => f.categorizationFinished).length;
                  
                  if (pendingCount > 0) {
                    return (
                      <>
                        <div className="text-sm text-slate-600 dark:text-slate-400">
                          Pending Reviews
                        </div>
                        <div className="text-2xl font-bold text-[#00A79D]">
                          {pendingCount}
                        </div>
                      </>
                    );
                  } else if (categorizedCount > 0) {
                    return (
                      <>
                        <div className="text-sm text-slate-600 dark:text-slate-400">
                          Categorized Findings
                        </div>
                        <div className="text-2xl font-bold text-green-600">
                          {categorizedCount}
                        </div>
                      </>
                    );
                  } else {
                    return (
                      <>
                        <div className="text-sm text-slate-600 dark:text-slate-400">
                          Total Findings
                        </div>
                        <div className="text-2xl font-bold text-slate-400">
                          {findings.length}
                        </div>
                      </>
                    );
                  }
                })()}
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Department Filter Info */}
        {department && (
          <Card className="border-blue-200/60 dark:border-blue-800/60 bg-blue-50/50 dark:bg-blue-900/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-lg">
                  <Building className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h3 className="font-medium text-blue-900 dark:text-blue-100">
                    Department: {department}
                  </h3>
                  <p className="text-sm text-blue-700 dark:text-blue-300">
                    Reviewing findings specifically for this department
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* User Departments Info - Show which departments the user can review */}
        {user && (
          <Card className="border-green-200/60 dark:border-green-800/60 bg-green-50/50 dark:bg-green-900/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="bg-green-100 dark:bg-green-900/30 p-2 rounded-lg">
                  <Shield className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <h3 className="font-medium text-green-900 dark:text-green-100">
                    Your Departments
                  </h3>
                  <p className="text-sm text-green-700 dark:text-green-300">
                    You can review findings for: {
                      (() => {
                        const userDepartmentNames = new Set<string>();
                        
                        // Check if user has tenant-wide auditFinding:update permission
                        const hasTenantWidePermission = hasPermission('auditFinding:update');
                        
                        if (hasTenantWidePermission) {
                          // User has tenant-wide permission, get their department assignments
                          user.userDepartmentRoles?.forEach((deptRole: DepartmentRole) => {
                            userDepartmentNames.add(deptRole.department.name);
                          });
                          
                          // Also include primary department if available
                          if (user.primaryDepartment?.name) {
                            userDepartmentNames.add(user.primaryDepartment.name);
                          }
                        } else {
                          // User only has department-specific permissions
                          user.userDepartmentRoles?.forEach((deptRole: DepartmentRole) => {
                            const roleHasPermission = deptRole.role?.rolePermissions?.some((rp: any) => 
                              rp.permission?.module === 'auditFinding' && 
                              rp.permission?.action === 'update' && 
                              rp.allowed
                            );
                            
                            if (roleHasPermission) {
                              userDepartmentNames.add(deptRole.department.name);
                            }
                          });
                        }
                        
                        return Array.from(userDepartmentNames).join(', ') || 'None';
                      })()
                    }
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Findings List */}
        {findings.length === 0 ? (
          <Card className="border-dashed border-slate-300 dark:border-slate-700">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="bg-green-100 dark:bg-green-900/30 p-4 rounded-full mb-4">
                <CheckCircle className="h-12 w-12 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
                All Caught Up!
              </h3>
              <p className="text-slate-600 dark:text-slate-400 text-center">
                No findings are pending your review or available for viewing at this time.
                {department && ` Check other departments or contact the audit team for more information.`}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {findings.map((finding) => (
              <Card key={finding.id} className="border-slate-200/60 dark:border-slate-800/60 shadow-lg hover:shadow-xl transition-all duration-300 overflow-hidden">
                <CardHeader className="bg-gradient-to-r from-slate-50 to-slate-100 dark:from-slate-800 dark:to-slate-700 border-b border-slate-200/60 dark:border-slate-800/60">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge className={getCategoryColor(finding.category)}>
                          {getCategoryIcon(finding.category)}
                          <span className="ml-1">
                            {finding.category?.replace('_', ' ') || 'Uncategorized'}
                          </span>
                        </Badge>
                        <Badge variant="outline" className="border-[#00A79D] text-[#00A79D]">
                          {finding.department}
                        </Badge>
                        {/* Status Badge */}
                        {finding.status === 'UNDER_REVIEW' ? (
                          <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                            <Clock className="h-3 w-3 mr-1" />
                            Pending Review
                          </Badge>
                        ) : finding.status === 'ACCEPTED' ? (
                          <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Accepted
                          </Badge>
                        ) : finding.status === 'REFUSED' ? (
                          <Badge className="bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
                            <XCircle className="h-3 w-3 mr-1" />
                            Rejected
                          </Badge>
                        ) : null}
                        {finding.categorizationFinished && (
                          <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400">
                            <Shield className="h-3 w-3 mr-1" />
                            Categorized
                          </Badge>
                        )}
                      </div>
                      
                      <CardTitle className="text-xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                        {finding.title}
                      </CardTitle>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-slate-600 dark:text-slate-400">
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4" />
                          <span>
                            {finding.createdBy?.firstName || 'Unknown'} {finding.createdBy?.lastName || 'User'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          <span>{format(new Date(finding.createdAt), 'MMM dd, yyyy')}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4" />
                          <span>{finding.audit?.program?.title || 'Unknown Program'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-6 space-y-6">
                  {/* Finding Details */}
                  <div className="space-y-4">
                    <div>
                      <Label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 block">
                        Description
                      </Label>
                      <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                          {finding.description}
                        </p>
                      </div>
                    </div>
                    
                    <div>
                      <Label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 block">
                        Audit Criteria
                      </Label>
                      <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800">
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                          {finding.criteria}
                        </p>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* HOD Feedback Section */}
                  <div className="space-y-4">
                    <Label className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
                      <MessageSquare className="h-4 w-4" />
                      Your Feedback (Optional)
                    </Label>
                    <Textarea
                      value={feedback[finding.id] || ''}
                      onChange={(e) => setFeedback(prev => ({
                        ...prev,
                        [finding.id]: e.target.value
                      }))}
                      placeholder="Provide additional comments or feedback for this finding..."
                      className="min-h-[100px] border-slate-200 dark:border-slate-700 focus:border-[#00A79D] focus:ring-[#00A79D]"
                    />
                  </div>

                  <Separator />

                  {/* Action Buttons or Status Display */}
                  {finding.status === 'UNDER_REVIEW' ? (
                    /* Pending Review - Show Action Buttons */
                    <div className="flex items-center justify-between pt-4">
                      <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                        <Clock className="h-4 w-4" />
                        <span>Review required</span>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <Button
                          variant="outline"
                          onClick={() => handleReview(finding.id, 'REFUSED')}
                          disabled={submitting === finding.id}
                          className="border-red-200 text-red-700 hover:bg-red-50 hover:border-red-300 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20"
                        >
                          {submitting === finding.id ? (
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 border-2 border-red-400 border-t-transparent rounded-full animate-spin" />
                              Processing...
                            </div>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4 mr-2" />
                              Reject
                            </>
                          )}
                        </Button>
                        
                        <Button
                          onClick={() => handleReview(finding.id, 'ACCEPTED')}
                          disabled={submitting === finding.id}
                          className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
                        >
                          {submitting === finding.id ? (
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              Processing...
                            </div>
                          ) : (
                            <>
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Accept
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    /* Already Reviewed - Show Status */
                    <div className="pt-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                          {finding.status === 'ACCEPTED' ? (
                            <>
                              <CheckCircle className="h-4 w-4 text-green-600" />
                              <span>Accepted by you</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-4 w-4 text-red-600" />
                              <span>Rejected by you</span>
                            </>
                          )}
                        </div>
                        
                        {finding.hodReviewedAt && (
                          <div className="text-sm text-slate-500 dark:text-slate-400">
                            {format(new Date(finding.hodReviewedAt), 'MMM dd, yyyy HH:mm')}
                          </div>
                        )}
                      </div>
                      
                      {finding.categorizationFinished && (
                        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
                          <div className="flex items-center gap-2 text-sm">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                            <span className="font-medium text-green-800 dark:text-green-200">
                              Categorization Complete
                            </span>
                          </div>
                          <p className="text-xs text-green-700 dark:text-green-300 mt-1">
                            This finding has been categorized by the audit team and is ready for final processing.
                            {finding.categorizationFinishedAt && (
                              <span className="block mt-1">
                                Completed: {format(new Date(finding.categorizationFinishedAt), 'MMM dd, yyyy HH:mm')}
                              </span>
                            )}
                          </p>
                        </div>
                      )}
                      
                      {finding.hodFeedback && (
                        <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-3">
                          <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                            <MessageSquare className="h-4 w-4" />
                            Your Feedback
                          </div>
                          <p className="text-sm text-slate-600 dark:text-slate-400">
                            {finding.hodFeedback}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
