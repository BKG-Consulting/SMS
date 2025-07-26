"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  BarChart3, 
  ChevronRight, 
  Home, 
  FileText,
  Target,
  ArrowLeft,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Loader2,
  Building,
  TrendingUp,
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
import { getComprehensiveAnalysis, saveComprehensiveAnalysis, ComprehensiveAnalysisData, DetailedFindingAnalysis } from "@/api/auditAnalysisService";
import { sendAuditAnalysisCompletionNotification } from "@/api/auditAnalysisNotificationService";

export default function DepartmentAuditAnalysisPage() {
  const params = useParams();
  const router = useRouter();
  const { currentAudit, currentProgram } = useAuditStore();
  const { user, accessToken } = useAuthStore();

  // Extract parameters
  const programId = params.programId as string;
  const auditId = params.auditId as string;
  const departmentId = params.departmentId as string;

  // State
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [analysisData, setAnalysisData] = useState<ComprehensiveAnalysisData | null>(null);
  const [remarks, setRemarks] = useState("");
  const [isCompleted, setIsCompleted] = useState(false);

  // Load analysis data for specific department
  useEffect(() => {
    loadDepartmentAnalysisData();
  }, [auditId, departmentId]);

  const loadDepartmentAnalysisData = async () => {
    if (!accessToken) return;
    
    setLoading(true);
    try {
      // Use the enhanced service to get real workflow data
      const data = await getComprehensiveAnalysis(auditId, accessToken, departmentId);
      setAnalysisData(data);
      setRemarks(data.remarks || "");
      setIsCompleted(data.isCompleted || false);
    } catch (error) {
      console.error('Error loading department analysis data:', error);
      toast.error("Failed to load department audit analysis data");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAnalysis = async (finishAnalysis = false) => {
    if (!analysisData || !accessToken) return;
    
    setSaving(true);
    try {
      const updatedAnalysis: ComprehensiveAnalysisData = {
        ...analysisData,
        remarks: remarks.trim(),
        isCompleted: finishAnalysis,
        analyzedBy: user?.firstName && user?.lastName ? `${user.firstName} ${user.lastName}` : user?.email || 'Unknown'
      };
      
      await saveComprehensiveAnalysis(updatedAnalysis, accessToken);
      
      if (finishAnalysis) {
        setIsCompleted(true);
        
        // Send notification to all users when analysis is completed
        try {
          await sendAuditAnalysisCompletionNotification(
            auditId,
            departmentId,
            updatedAnalysis
          );
          
          toast.success("Audit analysis completed and notification sent to all users!");
        } catch (notificationError) {
          console.error('Error sending completion notification:', notificationError);
          toast.success("Audit analysis completed, but notification failed to send");
        }
      } else {
        toast.success("Analysis saved successfully");
      }
      
      setAnalysisData(updatedAnalysis);
    } catch (error) {
      console.error('Error saving analysis:', error);
      toast.error("Failed to save analysis");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    router.push(`/audits/${programId}/${auditId}?tab=findings`);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'COMPLIANCE':
        return <CheckCircle2 className="h-6 w-6 text-green-600" />;
      case 'IMPROVEMENT':
        return <Lightbulb className="h-6 w-6 text-blue-600" />;
      case 'NON_CONFORMITY':
        return <AlertTriangle className="h-6 w-6 text-red-600" />;
      default:
        return <Activity className="h-6 w-6" />;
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

  const getCategoryDescription = (category: string) => {
    switch (category) {
      case 'COMPLIANCE':
        return 'Positive findings that demonstrate compliance with standards and requirements.';
      case 'IMPROVEMENT':
        return 'Observations and opportunities for improvement that trigger preventive action workflows.';
      case 'NON_CONFORMITY':
        return 'Non-conformities that require corrective action workflows to address.';
      default:
        return '';
    }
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

  if (!analysisData) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <AlertTriangle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold">No Analysis Data Available</h3>
            <p className="text-muted-foreground">Unable to load analysis data for this department.</p>
            <Button variant="outline" onClick={handleCancel} className="mt-4">
              Back to Findings
            </Button>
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
        
        <div className="flex items-center gap-2">
          <Building className="h-3 w-3 mr-1" />
          {analysisData.departmentName} Analysis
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
            Statistical analysis for {analysisData.departmentName} in {currentAudit?.type ? `Audit #${currentAudit.auditNo} - ${currentAudit.type.replace(/_/g, ' ')}` : 'audit'}
          </p>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="w-fit">
              <Building className="h-3 w-3 mr-1" />
              {analysisData.totalFindings} Total Findings
            </Badge>
            {analysisData.isCompleted && (
              <Badge variant="default" className="bg-green-600">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                Analysis Completed
              </Badge>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            onClick={() => handleSaveAnalysis(false)}
            disabled={saving || isCompleted}
          >
            <Save className="h-4 w-4 mr-2" />
            {saving ? "Saving..." : "Save"}
          </Button>
          <Button 
            onClick={() => handleSaveAnalysis(true)}
            disabled={saving || isCompleted || !remarks.trim()}
            className="bg-green-600 hover:bg-green-700"
          >
            <Send className="h-4 w-4 mr-2" />
            {saving ? "Finishing..." : "Finish Analysis"}
          </Button>
          <Button variant="outline" onClick={handleCancel}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Findings
          </Button>
        </div>
      </div>

      {/* Department Summary Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building className="h-5 w-5" />
            {analysisData.departmentName} Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <div className="text-2xl font-bold text-gray-900">{analysisData.totalFindings}</div>
              <div className="text-sm text-muted-foreground">Total Findings</div>
            </div>
            
            {analysisData.analysisData.map((finding) => (
              <div key={finding.category} className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-2xl font-bold text-gray-900">{finding.count}</div>
                <div className="text-sm text-muted-foreground">{getCategoryLabel(finding.category)}</div>
                <div className="text-xs text-muted-foreground">{finding.percentage.toFixed(1)}%</div>
              </div>
            ))}
          </div>
          
          {/* Completion Progress */}
          <div className="mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex justify-between items-center mb-2">
              <span className="font-medium text-blue-900">Workflow Completion</span>
              <span className="text-blue-700 font-semibold">{analysisData.completionPercentage.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-blue-200 rounded-full h-2">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                style={{ width: `${analysisData.completionPercentage}%` }}
              ></div>
            </div>
            <div className="text-xs text-blue-600 mt-1">
              All corrective and preventive actions must be completed before finalizing analysis
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Detailed Analysis Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {analysisData.analysisData.map((finding) => (
          <Card key={finding.category} className={`border-2 ${getCategoryColor(finding.category)}`}>
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {getCategoryIcon(finding.category)}
                  <div>
                    <CardTitle className="text-lg">{getCategoryLabel(finding.category)}</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">
                      {getCategoryDescription(finding.category)}
                    </p>
                  </div>
                </div>
                <Badge variant="outline" className="text-lg px-3 py-1">
                  {finding.percentage.toFixed(1)}%
                </Badge>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4">
              {/* Total Count */}
              <div className="flex justify-between items-center p-3 bg-white rounded border">
                <span className="font-medium">Total Count</span>
                <span className="text-xl font-bold">{finding.count}</span>
              </div>
              
              {/* Closed/Pending only for non-compliance categories */}
              {finding.category !== 'COMPLIANCE' && (
                <>
                  <div className="flex justify-between items-center p-3 bg-white rounded border">
                    <span className="font-medium text-green-700">Closed</span>
                    <div className="text-right">
                      <span className="text-xl font-bold text-green-700">{finding.closed}</span>
                      <div className="text-sm text-muted-foreground">
                        {finding.count > 0 ? ((finding.closed / finding.count) * 100).toFixed(1) : 0}% Complete
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-center p-3 bg-white rounded border">
                    <span className="font-medium text-orange-700">Pending</span>
                    <div className="text-right">
                      <span className="text-xl font-bold text-orange-700">{finding.pending}</span>
                      <div className="text-sm text-muted-foreground">
                        {finding.count > 0 ? ((finding.pending / finding.count) * 100).toFixed(1) : 0}% Remaining
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Progress</span>
                      <span>{finding.count > 0 ? ((finding.closed / finding.count) * 100).toFixed(1) : 0}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-green-600 h-2 rounded-full transition-all duration-300" 
                        style={{ 
                          width: `${finding.count > 0 ? (finding.closed / finding.count) * 100 : 0}%` 
                        }}
                      ></div>
                    </div>
                  </div>
                </>
              )}
              
              {/* Additional info for compliance */}
              {finding.category === 'COMPLIANCE' && (
                <div className="p-3 bg-green-50 rounded border border-green-200">
                  <div className="flex items-center gap-2 text-green-700">
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="text-sm font-medium">Excellent compliance performance</span>
                  </div>
                  <p className="text-xs text-green-600 mt-1">
                    These positive findings demonstrate strong adherence to standards.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Action Items Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Action Items Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Observations Action Items */}
            {analysisData.analysisData.find(f => f.category === 'IMPROVEMENT') && (
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
                  <Lightbulb className="h-4 w-4" />
                  Preventive Actions Required
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Total Observations:</span>
                    <span className="font-medium">{analysisData.analysisData.find(f => f.category === 'IMPROVEMENT')?.count || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Actions Completed:</span>
                    <span className="font-medium text-green-600">{analysisData.analysisData.find(f => f.category === 'IMPROVEMENT')?.closed || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Actions Pending:</span>
                    <span className="font-medium text-orange-600">{analysisData.analysisData.find(f => f.category === 'IMPROVEMENT')?.pending || 0}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Non-Conformities Action Items */}
            {analysisData.analysisData.find(f => f.category === 'NON_CONFORMITY') && (
              <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                <h4 className="font-semibold text-red-900 mb-2 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Corrective Actions Required
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Total Non-Conformities:</span>
                    <span className="font-medium">{analysisData.analysisData.find(f => f.category === 'NON_CONFORMITY')?.count || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Actions Completed:</span>
                    <span className="font-medium text-green-600">{analysisData.analysisData.find(f => f.category === 'NON_CONFORMITY')?.closed || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Actions Pending:</span>
                    <span className="font-medium text-orange-600">{analysisData.analysisData.find(f => f.category === 'NON_CONFORMITY')?.pending || 0}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Team Leader Remarks Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Team Leader Remarks
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <Textarea
              placeholder="Provide your analysis remarks, conclusions, and recommendations..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              rows={6}
              className="w-full"
              disabled={isCompleted}
            />
            
            {isCompleted && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-2 text-green-700">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="text-sm font-medium">Analysis completed</span>
                </div>
                <p className="text-xs text-green-600 mt-1">
                  This analysis has been finalized by {analysisData.analyzedBy} on {new Date(analysisData.generatedAt).toLocaleDateString()}
                </p>
              </div>
            )}
            
            {!isCompleted && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="flex items-center gap-2 text-amber-700">
                  <AlertTriangle className="h-4 w-4" />
                  <span className="text-sm font-medium">Analysis in progress</span>
                </div>
                <p className="text-xs text-amber-600 mt-1">
                  Remarks are required to finish the analysis. Ensure all corrective and preventive actions are completed before finalizing.
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
