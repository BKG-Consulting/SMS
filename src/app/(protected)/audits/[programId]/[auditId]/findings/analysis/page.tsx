"use client";

import { useState, useEffect } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  BarChart3, 
  ChevronRight, 
  Home, 
  FileText,
  Target,
  ArrowLeft,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Loader2,
  Building,
  PieChart,
  Activity,
  Save,
  Send
} from "lucide-react";
import { toast } from "sonner";

// Import stores
import { useAuditStore } from "@/store/auditStore";
import { useAuthStore } from "@/store/authStore";
import { Textarea } from "@/components/ui/textarea";

// Import services
import { getComprehensiveAnalysis, saveComprehensiveAnalysis, ComprehensiveAnalysisData, DetailedFindingAnalysis, generateComprehensiveAuditAnalysis } from "@/api/auditAnalysisService";

// Type definitions for analysis data
interface FindingAnalysis {
  category: 'COMPLIANCE' | 'IMPROVEMENT' | 'NON_CONFORMITY';
  count: number;
  percentage: number;
  closed: number;
  pending: number;
}

interface DepartmentAnalysis {
  departmentId: string;
  departmentName: string;
  findings: FindingAnalysis[];
  totalFindings: number;
}

export default function AuditAnalysisPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { currentAudit, currentProgram } = useAuditStore();
  const { user } = useAuthStore();

  // Extract parameters
  const programId = params.programId as string;
  const auditId = params.auditId as string;
  const selectedDepartmentId = searchParams.get('departmentId');

  // State
  const [loading, setLoading] = useState(false);
  const [analysisData, setAnalysisData] = useState<DepartmentAnalysis[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState<string>(selectedDepartmentId || 'all');

  // Load analysis data
  useEffect(() => {
    loadAnalysisData();
  }, [auditId, selectedDepartment]);

  const loadAnalysisData = async () => {
    setLoading(true);
    try {
      // Try to get existing analysis first
      const params = new URLSearchParams();
      params.set('auditId', auditId);
      if (selectedDepartment !== 'all') {
        params.set('departmentId', selectedDepartment);
      }
      
      // Get token from auth store
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication token not found');
      }

      // Generate comprehensive analysis using our service
      const comprehensiveAnalysis = await generateComprehensiveAuditAnalysis(
        auditId, 
        token, 
        selectedDepartment !== 'all' ? selectedDepartment : undefined
      );

      // Transform the comprehensive analysis data to our component format
      const transformedData: DepartmentAnalysis[] = comprehensiveAnalysis.analysisData.map(analysis => ({
        departmentId: comprehensiveAnalysis.departmentId || 'all',
        departmentName: comprehensiveAnalysis.departmentName || 'All Departments',
        findings: [{
          category: analysis.category,
          count: analysis.count,
          percentage: analysis.percentage,
          closed: analysis.closed,
          pending: analysis.pending
        }],
        totalFindings: analysis.count
      }));

      // Group by department if showing all departments
      if (selectedDepartment === 'all') {
        // For now, use the single analysis as a department
        setAnalysisData([{
          departmentId: 'all',
          departmentName: 'All Departments',
          findings: comprehensiveAnalysis.analysisData.map(analysis => ({
            category: analysis.category,
            count: analysis.count,
            percentage: analysis.percentage,
            closed: analysis.closed,
            pending: analysis.pending
          })),
          totalFindings: comprehensiveAnalysis.totalFindings
        }]);
      } else {
        setAnalysisData(transformedData);
      }
      
    } catch (error) {
      console.error('Error loading analysis data:', error);
      toast.error("Failed to load audit analysis data");
      
      // Fallback to mock data if API fails
      const mockData: DepartmentAnalysis[] = [
        {
          departmentId: 'dept-1',
          departmentName: 'Information Technology',
          findings: [
            { category: 'COMPLIANCE', count: 8, percentage: 50, closed: 0, pending: 0 },
            { category: 'IMPROVEMENT', count: 5, percentage: 31.25, closed: 2, pending: 3 },
            { category: 'NON_CONFORMITY', count: 3, percentage: 18.75, closed: 1, pending: 2 }
          ],
          totalFindings: 16
        }
      ];
      setAnalysisData(mockData);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    router.push(`/audits/${programId}/${auditId}?tab=findings`);
  };

  // Filter data based on selected department
  const filteredData = selectedDepartment === 'all' 
    ? analysisData 
    : analysisData.filter(dept => dept.departmentId === selectedDepartment);

  // Calculate overall statistics for all departments view
  const overallStats = analysisData.reduce((acc, dept) => {
    dept.findings.forEach(finding => {
      const existing = acc.find(item => item.category === finding.category);
      if (existing) {
        existing.count += finding.count;
        existing.closed += finding.closed;
        existing.pending += finding.pending;
      } else {
        acc.push({ ...finding });
      }
    });
    return acc;
  }, [] as FindingAnalysis[]);

  // Recalculate percentages for overall stats
  const totalFindings = overallStats.reduce((sum, stat) => sum + stat.count, 0);
  overallStats.forEach(stat => {
    stat.percentage = totalFindings > 0 ? (stat.count / totalFindings) * 100 : 0;
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'COMPLIANCE':
        return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case 'IMPROVEMENT':
        return <Lightbulb className="h-5 w-5 text-blue-600" />;
      case 'NON_CONFORMITY':
        return <AlertTriangle className="h-5 w-5 text-red-600" />;
      default:
        return <Activity className="h-5 w-5" />;
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'COMPLIANCE':
        return 'Positives';
      case 'IMPROVEMENT':
        return 'Observations';
      case 'NON_CONFORMITY':
        return 'Non-Conformities';
      default:
        return category;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'COMPLIANCE':
        return 'bg-green-50 border-green-200';
      case 'IMPROVEMENT':
        return 'bg-blue-50 border-blue-200';
      case 'NON_CONFORMITY':
        return 'bg-red-50 border-red-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  // Show loading state
  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex items-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Loading audit analysis...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Professional Breadcrumb Navigation */}
      <div className="flex items-center text-sm text-muted-foreground bg-white rounded-lg p-4 border">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push('/dashboard')}
          className="p-0 h-auto font-normal hover:bg-transparent"
        >
          <Home className="h-4 w-4 mr-1" />
          Dashboard
        </Button>
        <ChevronRight className="h-4 w-4 mx-2" />
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push(`/audits/${programId}`)}
          className="p-0 h-auto font-normal hover:bg-transparent"
        >
          <FileText className="h-4 w-4 mr-1" />
          {currentProgram?.title || 'Audit Program'}
        </Button>
        <ChevronRight className="h-4 w-4 mx-2" />
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push(`/audits/${programId}/${auditId}?tab=findings`)}
          className="p-0 h-auto font-normal hover:bg-transparent"
        >
          <Target className="h-4 w-4 mr-1" />
          {currentAudit?.type ? `Audit #${currentAudit.auditNo} - ${currentAudit.type.replace(/_/g, ' ')}` : 'Audit Findings'}
        </Button>
        <ChevronRight className="h-4 w-4 mx-2" />
        
        <div className="flex items-center font-medium text-foreground">
          <BarChart3 className="h-4 w-4 mr-1" />
          Audit Analysis
        </div>
      </div>

      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="h-6 w-6" />
            Audit Analysis Dashboard
          </h1>
          <p className="text-muted-foreground">
            Statistical analysis of findings for {currentAudit?.type ? `Audit #${currentAudit.auditNo} - ${currentAudit.type.replace(/_/g, ' ')}` : 'audit'}
          </p>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleCancel}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Findings
          </Button>
        </div>
      </div>

      {/* Department Filter */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Building className="h-5 w-5" />
            Department Analysis Filter
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <label className="text-sm font-medium">Select Department:</label>
            <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
              <SelectTrigger className="w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {analysisData.map(dept => (
                  <SelectItem key={dept.departmentId} value={dept.departmentId}>
                    {dept.departmentName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Analysis Results */}
      {selectedDepartment === 'all' ? (
        // Overall Statistics View
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PieChart className="h-5 w-5" />
                Overall Audit Analysis (All Departments)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {overallStats.map((stat) => (
                  <div key={stat.category} className={`p-6 rounded-lg border-2 ${getCategoryColor(stat.category)}`}>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        {getCategoryIcon(stat.category)}
                        <h3 className="font-semibold">{getCategoryLabel(stat.category)}</h3>
                      </div>
                      <Badge variant="outline">{stat.percentage.toFixed(1)}%</Badge>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Total Count:</span>
                        <span className="font-medium">{stat.count}</span>
                      </div>
                      
                      {stat.category !== 'COMPLIANCE' && (
                        <>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Closed:</span>
                            <span className="font-medium text-green-600">{stat.closed}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Pending:</span>
                            <span className="font-medium text-orange-600">{stat.pending}</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Department Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {analysisData.map((dept) => (
              <Card key={dept.departmentId}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Building className="h-4 w-4" />
                    {dept.departmentName}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {dept.findings.map((finding) => (
                      <div key={finding.category} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                        <div className="flex items-center gap-2">
                          {getCategoryIcon(finding.category)}
                          <span className="text-sm font-medium">{getCategoryLabel(finding.category)}</span>
                        </div>
                        <div className="flex items-center gap-4 text-sm">
                          <span>{finding.count} ({finding.percentage.toFixed(1)}%)</span>
                          {finding.category !== 'COMPLIANCE' && (
                            <span className="text-muted-foreground">
                              {finding.closed}C / {finding.pending}P
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ) : (
        // Single Department View
        filteredData.map((dept) => (
          <Card key={dept.departmentId}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="h-5 w-5" />
                {dept.departmentName} Analysis
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {dept.findings.map((finding) => (
                  <div key={finding.category} className={`p-6 rounded-lg border-2 ${getCategoryColor(finding.category)}`}>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        {getCategoryIcon(finding.category)}
                        <h3 className="font-semibold">{getCategoryLabel(finding.category)}</h3>
                      </div>
                      <Badge variant="outline">{finding.percentage.toFixed(1)}%</Badge>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Total Count:</span>
                        <span className="font-medium">{finding.count}</span>
                      </div>
                      
                      {finding.category !== 'COMPLIANCE' && (
                        <>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Closed:</span>
                            <span className="font-medium text-green-600">{finding.closed}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Pending:</span>
                            <span className="font-medium text-orange-600">{finding.pending}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-muted-foreground">Completion:</span>
                            <span className="font-medium">
                              {finding.count > 0 ? ((finding.closed / finding.count) * 100).toFixed(1) : 0}%
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
