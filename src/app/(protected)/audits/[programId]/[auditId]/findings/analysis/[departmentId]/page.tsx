"use client";

import { useState, useEffect } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { 
  BarChart3, 
  ChevronRight, 
  Home, 
  FileText,
  Clock,
  User,
  Building,
  Target,
  Save,
  ArrowLeft,
  AlertCircle,
  TrendingUp,
  Lightbulb,
  CheckCircle2,
  Loader2,
  Users
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

// Import stores
import { useAuditStore } from "@/store/auditStore";
import { useAuthStore } from "@/store/authStore";

// Import services
import { saveComprehensiveAuditAnalysis, getComprehensiveAuditAnalysis } from "@/api/auditAnalysisService";

interface AuditAnalysisData {
  id?: string;
  findingId: string;
  auditId: string;
  analysisType: 'ROOT_CAUSE' | 'IMPACT_ASSESSMENT' | 'TREND_ANALYSIS' | 'RISK_EVALUATION';
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  keyMetrics: Record<string, any>;
  recommendations: string;
  estimatedTimeframe: string;
  assignedToId?: string;
  departmentId?: string;
  status: 'DRAFT' | 'UNDER_REVIEW' | 'APPROVED' | 'IMPLEMENTED';
  createdAt?: Date;
  updatedAt?: Date;
}

export default function DepartmentAuditAnalysisPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { currentAudit, currentProgram } = useAuditStore();
  const { user } = useAuthStore();

  // Extract parameters
  const programId = params.programId as string;
  const auditId = params.auditId as string;
  const departmentId = params.departmentId as string;
  const findingId = searchParams.get('findingId');

  // State
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [analysisData, setAnalysisData] = useState<AuditAnalysisData>({
    findingId: findingId || '',
    auditId: auditId,
    analysisType: 'ROOT_CAUSE',
    priority: 'MEDIUM',
    description: '',
    keyMetrics: {},
    recommendations: '',
    estimatedTimeframe: '',
    departmentId: departmentId,
    status: 'DRAFT'
  });

  // Load existing analysis if available
  useEffect(() => {
    if (findingId && departmentId) {
      loadExistingAnalysis();
    }
  }, [findingId, departmentId]);

  const loadExistingAnalysis = async () => {
    if (!findingId || !departmentId) return;
    
    setLoading(true);
    try {
      const existingAnalysis = await getComprehensiveAuditAnalysis(auditId, findingId, departmentId);
      if (existingAnalysis) {
        setAnalysisData(existingAnalysis);
      }
    } catch (error) {
      console.error('Error loading existing analysis:', error);
      // Continue with new analysis if loading fails
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!analysisData.description.trim() || !analysisData.recommendations.trim()) {
      toast.error("Please fill in all required fields");
      return;
    }

    setSaving(true);
    try {
      const result = await saveComprehensiveAuditAnalysis({
        ...analysisData,
        assignedToId: user?.id,
        departmentId: departmentId
      });

      if (result.success) {
        toast.success("Department audit analysis saved successfully");
        
        // Navigate back to findings with success state
        router.push(`/audits/${programId}/${auditId}?tab=findings&department_analysis_saved=true`);
      } else {
        throw new Error(result.error || 'Failed to save analysis');
      }
    } catch (error) {
      console.error('Error saving audit analysis:', error);
      toast.error("Failed to save audit analysis");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    router.push(`/audits/${programId}/${auditId}?tab=findings`);
  };

  // Show loading state
  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex items-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Loading department audit analysis...</span>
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
          <Building className="h-4 w-4 mr-1" />
          Department Analysis
        </div>
      </div>

      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="h-6 w-6" />
            Department Audit Analysis
          </h1>
          <p className="text-muted-foreground">
            Department-specific analysis for finding in {currentAudit?.type ? `Audit #${currentAudit.auditNo} - ${currentAudit.type.replace(/_/g, ' ')}` : 'audit'}
          </p>
          <Badge variant="outline" className="w-fit">
            <Building className="h-3 w-3 mr-1" />
            Department-Focused Analysis
          </Badge>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleCancel}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Findings
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Save Analysis
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Main Analysis Form */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Primary Analysis Form */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Department Analysis Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Analysis Type and Priority */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Analysis Type</label>
                  <Select
                    value={analysisData.analysisType}
                    onValueChange={(value: any) => setAnalysisData(prev => ({ ...prev, analysisType: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ROOT_CAUSE">Root Cause Analysis</SelectItem>
                      <SelectItem value="IMPACT_ASSESSMENT">Impact Assessment</SelectItem>
                      <SelectItem value="TREND_ANALYSIS">Trend Analysis</SelectItem>
                      <SelectItem value="RISK_EVALUATION">Risk Evaluation</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Priority Level</label>
                  <Select
                    value={analysisData.priority}
                    onValueChange={(value: any) => setAnalysisData(prev => ({ ...prev, priority: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="LOW">Low Priority</SelectItem>
                      <SelectItem value="MEDIUM">Medium Priority</SelectItem>
                      <SelectItem value="HIGH">High Priority</SelectItem>
                      <SelectItem value="CRITICAL">Critical Priority</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Department-Specific Analysis Description */}
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Department Analysis Description <span className="text-red-500">*</span>
                </label>
                <Textarea
                  placeholder="Provide detailed analysis specific to this department, including departmental context, processes, stakeholders, and organizational impact..."
                  value={analysisData.description}
                  onChange={(e) => setAnalysisData(prev => ({ ...prev, description: e.target.value }))}
                  className="min-h-[140px]"
                />
                <p className="text-xs text-muted-foreground">
                  Focus on department-specific factors, processes, and stakeholder impacts
                </p>
              </div>

              {/* Department-Specific Recommendations */}
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Department Recommendations <span className="text-red-500">*</span>
                </label>
                <Textarea
                  placeholder="Provide department-specific recommendations, including process improvements, training needs, resource requirements, and implementation strategies..."
                  value={analysisData.recommendations}
                  onChange={(e) => setAnalysisData(prev => ({ ...prev, recommendations: e.target.value }))}
                  className="min-h-[140px]"
                />
                <p className="text-xs text-muted-foreground">
                  Consider department-specific constraints, capabilities, and improvement opportunities
                </p>
              </div>

              {/* Estimated Timeframe */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Department Implementation Timeframe</label>
                <Input
                  placeholder="e.g., 2-4 weeks, 1-3 months, requires coordination with other departments"
                  value={analysisData.estimatedTimeframe}
                  onChange={(e) => setAnalysisData(prev => ({ ...prev, estimatedTimeframe: e.target.value }))}
                />
                <p className="text-xs text-muted-foreground">
                  Consider department-specific resource availability and dependencies
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Context Information Sidebar */}
        <div className="space-y-6">
          {/* Audit Context */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Target className="h-4 w-4" />
                Audit Context
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-1">
                <p className="text-sm font-medium">Program</p>
                <p className="text-sm text-muted-foreground">{currentProgram?.title || 'Loading...'}</p>
              </div>
              
              <div className="space-y-1">
                <p className="text-sm font-medium">Audit</p>
                <p className="text-sm text-muted-foreground">{currentAudit?.type ? `Audit #${currentAudit.auditNo} - ${currentAudit.type.replace(/_/g, ' ')}` : 'Loading...'}</p>
              </div>
              
              <div className="space-y-1">
                <p className="text-sm font-medium">Department Focus</p>
                <Badge variant="secondary" className="text-xs">
                  <Building className="h-3 w-3 mr-1" />
                  Department ID: {departmentId}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Analysis Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Clock className="h-4 w-4" />
                Analysis Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <label className="text-sm font-medium">Status</label>
                <Select
                  value={analysisData.status}
                  onValueChange={(value: any) => setAnalysisData(prev => ({ ...prev, status: value }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DRAFT">Draft</SelectItem>
                    <SelectItem value="UNDER_REVIEW">Under Review</SelectItem>
                    <SelectItem value="APPROVED">Approved</SelectItem>
                    <SelectItem value="IMPLEMENTED">Implemented</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <p className="text-sm font-medium">Analyst</p>
                <div className="flex items-center gap-2">
                  <User className="h-3 w-3" />
                  <span className="text-sm text-muted-foreground">
                    {user?.fullName || 'Current User'}
                  </span>
                </div>
              </div>

              {analysisData.createdAt && (
                <div className="space-y-1">
                  <p className="text-sm font-medium">Created</p>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(analysisData.createdAt), 'MMM dd, yyyy HH:mm')}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Department Analysis Tips */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="h-4 w-4" />
                Department Analysis Tips
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="text-sm space-y-2">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-3 w-3 mt-0.5 text-green-600" />
                  <span>Consider department-specific processes</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-3 w-3 mt-0.5 text-green-600" />
                  <span>Assess departmental resource constraints</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-3 w-3 mt-0.5 text-green-600" />
                  <span>Include stakeholder impact analysis</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-3 w-3 mt-0.5 text-green-600" />
                  <span>Address interdepartmental dependencies</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="h-3 w-3 mt-0.5 text-green-600" />
                  <span>Consider department-specific metrics</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
