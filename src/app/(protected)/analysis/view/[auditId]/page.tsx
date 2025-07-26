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
  Calendar,
  User,
  Eye
} from "lucide-react";
import { toast } from "sonner";

// Import services
import { getPublicAuditAnalysis } from "@/api/auditAnalysisNotificationService";
import { ComprehensiveAnalysisData } from "@/api/auditAnalysisService";

export default function PublicAuditAnalysisViewPage() {
  const params = useParams();
  const router = useRouter();

  // Extract parameters
  const auditId = params.auditId as string;
  const departmentId = params.departmentId as string;

  // State
  const [loading, setLoading] = useState(false);
  const [analysisData, setAnalysisData] = useState<ComprehensiveAnalysisData | null>(null);

  // Load analysis data
  useEffect(() => {
    loadAnalysisData();
  }, [auditId, departmentId]);

  const loadAnalysisData = async () => {
    setLoading(true);
    try {
      const data = await getPublicAuditAnalysis(auditId, departmentId);
      setAnalysisData(data);
    } catch (error) {
      console.error('Error loading analysis data:', error);
      toast.error("Failed to load audit analysis data");
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    router.back();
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
        return 'Observations and opportunities for improvement that triggered preventive action workflows.';
      case 'NON_CONFORMITY':
        return 'Non-conformities that required corrective action workflows to address.';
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
            <span>Loading audit analysis...</span>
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
            <h3 className="text-lg font-semibold">Analysis Not Available</h3>
            <p className="text-muted-foreground">
              This audit analysis is not yet available or has not been completed.
            </p>
            <Button variant="outline" onClick={handleBack} className="mt-4">
              Go Back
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
        
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4" />
          <span>
            {departmentId ? `${analysisData.departmentName} Analysis` : 'Audit Analysis'}
          </span>
        </div>
      </div>

      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="h-6 w-6" />
            {departmentId ? 'Department Audit Analysis' : 'Comprehensive Audit Analysis'}
          </h1>
          <p className="text-muted-foreground">
            {departmentId 
              ? `Statistical analysis for ${analysisData.departmentName} in ${analysisData.auditTitle}`
              : `Comprehensive statistical analysis for ${analysisData.auditTitle}`
            }
          </p>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="w-fit">
              <Building className="h-3 w-3 mr-1" />
              {analysisData.totalFindings} Total Findings
            </Badge>
            <Badge variant="default" className="bg-green-600">
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Analysis Completed
            </Badge>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleBack}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </div>
      </div>

      {/* Analysis Information Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Analysis Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center gap-2 text-blue-700 mb-2">
                <User className="h-4 w-4" />
                <span className="font-medium">Analyzed By</span>
              </div>
              <p className="text-blue-900 font-semibold">{analysisData.analyzedBy}</p>
            </div>
            
            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
              <div className="flex items-center gap-2 text-green-700 mb-2">
                <Calendar className="h-4 w-4" />
                <span className="font-medium">Completed On</span>
              </div>
              <p className="text-green-900 font-semibold">
                {new Date(analysisData.generatedAt).toLocaleDateString()}
              </p>
            </div>
            
            <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
              <div className="flex items-center gap-2 text-purple-700 mb-2">
                <TrendingUp className="h-4 w-4" />
                <span className="font-medium">Workflow Completion</span>
              </div>
              <p className="text-purple-900 font-semibold">
                {analysisData.completionPercentage.toFixed(1)}%
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building className="h-5 w-5" />
            {departmentId ? `${analysisData.departmentName} Overview` : 'Audit Overview'}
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
                  Preventive Actions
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
                  Corrective Actions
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

      {/* Team Leader Analysis & Remarks */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Team Leader Analysis & Remarks
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="p-4 bg-slate-50 rounded-lg border">
              <div className="prose max-w-none">
                <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                  {analysisData.remarks || 'No remarks provided.'}
                </p>
              </div>
            </div>
            
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle2 className="h-4 w-4" />
                <span className="text-sm font-medium">Analysis completed</span>
              </div>
              <p className="text-xs text-green-600 mt-1">
                This analysis was finalized by {analysisData.analyzedBy} on {new Date(analysisData.generatedAt).toLocaleDateString()}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
