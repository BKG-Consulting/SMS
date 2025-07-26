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

export default function PublicDepartmentAnalysisViewPage() {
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
      toast.error("Failed to load department audit analysis data");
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
        return 'Positive findings demonstrating compliance with standards.';
      case 'IMPROVEMENT':
        return 'Observations requiring preventive action workflows.';
      case 'NON_CONFORMITY':
        return 'Non-conformities requiring corrective action workflows.';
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
            <span>Loading department analysis...</span>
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
            <h3 className="text-lg font-semibold">Department Analysis Not Available</h3>
            <p className="text-muted-foreground">
              The department audit analysis is not yet available or has not been completed.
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
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push(`/analysis/view/${auditId}`)}
          className="p-0 h-auto font-normal hover:bg-transparent"
        >
          <BarChart3 className="h-4 w-4 mr-1" />
          Audit Analysis
        </Button>
        <ChevronRight className="h-4 w-4 mx-2" />
        
        <div className="flex items-center gap-2">
          <Building className="h-4 w-4" />
          <span>{analysisData.departmentName}</span>
        </div>
      </div>

      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Building className="h-6 w-6" />
            {analysisData.departmentName} Department Analysis
          </h1>
          <p className="text-muted-foreground">
            Statistical analysis for {analysisData.departmentName} in {analysisData.auditTitle}
          </p>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="w-fit">
              <Target className="h-3 w-3 mr-1" />
              {analysisData.totalFindings} Department Findings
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

      {/* Department Analysis Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Department Analysis Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center gap-2 text-blue-700 mb-2">
                <Building className="h-4 w-4" />
                <span className="font-medium">Department</span>
              </div>
              <p className="text-blue-900 font-semibold">{analysisData.departmentName}</p>
            </div>
            
            <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
              <div className="flex items-center gap-2 text-purple-700 mb-2">
                <User className="h-4 w-4" />
                <span className="font-medium">Analyzed By</span>
              </div>
              <p className="text-purple-900 font-semibold">{analysisData.analyzedBy}</p>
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
            
            <div className="p-4 bg-orange-50 rounded-lg border border-orange-200">
              <div className="flex items-center gap-2 text-orange-700 mb-2">
                <TrendingUp className="h-4 w-4" />
                <span className="font-medium">Completion Rate</span>
              </div>
              <p className="text-orange-900 font-semibold">
                {analysisData.completionPercentage.toFixed(1)}%
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Department Findings Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            {analysisData.departmentName} Findings Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-gray-50 rounded-lg border-2 border-gray-200">
              <div className="text-3xl font-bold text-gray-900">{analysisData.totalFindings}</div>
              <div className="text-sm text-muted-foreground">Total Findings</div>
              <div className="text-xs text-muted-foreground mt-1">Department Scope</div>
            </div>
            
            {analysisData.analysisData.map((finding) => (
              <div key={finding.category} className={`text-center p-4 rounded-lg border-2 ${getCategoryColor(finding.category)}`}>
                <div className="flex justify-center mb-2">
                  {getCategoryIcon(finding.category)}
                </div>
                <div className="text-2xl font-bold">{finding.count}</div>
                <div className="text-sm font-medium">{getCategoryLabel(finding.category)}</div>
                <div className="text-xs text-muted-foreground">{finding.percentage.toFixed(1)}%</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Detailed Department Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                <span className="font-medium">Department Total</span>
                <span className="text-xl font-bold">{finding.count}</span>
              </div>
              
              {/* Status breakdown for non-compliance categories */}
              {finding.category !== 'COMPLIANCE' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="p-3 bg-green-50 rounded border border-green-200 text-center">
                      <div className="text-lg font-bold text-green-700">{finding.closed}</div>
                      <div className="text-xs text-green-600">Closed</div>
                      <div className="text-xs text-muted-foreground">
                        {finding.count > 0 ? ((finding.closed / finding.count) * 100).toFixed(0) : 0}%
                      </div>
                    </div>
                    
                    <div className="p-3 bg-orange-50 rounded border border-orange-200 text-center">
                      <div className="text-lg font-bold text-orange-700">{finding.pending}</div>
                      <div className="text-xs text-orange-600">Pending</div>
                      <div className="text-xs text-muted-foreground">
                        {finding.count > 0 ? ((finding.pending / finding.count) * 100).toFixed(0) : 0}%
                      </div>
                    </div>
                  </div>

                  {/* Progress Visualization */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Department Progress</span>
                      <span>{finding.count > 0 ? ((finding.closed / finding.count) * 100).toFixed(1) : 0}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div 
                        className="bg-gradient-to-r from-green-500 to-green-600 h-3 rounded-full transition-all duration-500" 
                        style={{ 
                          width: `${finding.count > 0 ? (finding.closed / finding.count) * 100 : 0}%` 
                        }}
                      ></div>
                    </div>
                  </div>
                </>
              )}
              
              {/* Performance indicator for compliance */}
              {finding.category === 'COMPLIANCE' && (
                <div className="p-3 bg-green-50 rounded border border-green-200">
                  <div className="flex items-center justify-center gap-2 text-green-700">
                    <CheckCircle2 className="h-5 w-5" />
                    <span className="font-medium">Strong Compliance Performance</span>
                  </div>
                  <p className="text-xs text-green-600 text-center mt-2">
                    {analysisData.departmentName} demonstrates excellent adherence to standards with {finding.count} positive findings.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Department-Specific Action Items */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            {analysisData.departmentName} Action Items
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Preventive Actions for Observations */}
            {analysisData.analysisData.find(f => f.category === 'IMPROVEMENT') && (
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <h4 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
                  <Lightbulb className="h-4 w-4" />
                  Preventive Actions Required
                </h4>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-900">
                      {analysisData.analysisData.find(f => f.category === 'IMPROVEMENT')?.count || 0}
                    </div>
                    <div className="text-blue-700">Total Observations</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {analysisData.analysisData.find(f => f.category === 'IMPROVEMENT')?.closed || 0}
                    </div>
                    <div className="text-green-700">Actions Completed</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600">
                      {analysisData.analysisData.find(f => f.category === 'IMPROVEMENT')?.pending || 0}
                    </div>
                    <div className="text-orange-700">Actions Pending</div>
                  </div>
                </div>
              </div>
            )}

            {/* Corrective Actions for Non-Conformities */}
            {analysisData.analysisData.find(f => f.category === 'NON_CONFORMITY') && (
              <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                <h4 className="font-semibold text-red-900 mb-3 flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4" />
                  Corrective Actions Required
                </h4>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-900">
                      {analysisData.analysisData.find(f => f.category === 'NON_CONFORMITY')?.count || 0}
                    </div>
                    <div className="text-red-700">Total Non-Conformities</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {analysisData.analysisData.find(f => f.category === 'NON_CONFORMITY')?.closed || 0}
                    </div>
                    <div className="text-green-700">Actions Completed</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-orange-600">
                      {analysisData.analysisData.find(f => f.category === 'NON_CONFORMITY')?.pending || 0}
                    </div>
                    <div className="text-orange-700">Actions Pending</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Team Leader Department Analysis & Remarks */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Team Leader Analysis for {analysisData.departmentName}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="p-4 bg-slate-50 rounded-lg border">
              <div className="prose max-w-none">
                <h4 className="text-sm font-medium text-gray-600 mb-2">Department-Specific Remarks:</h4>
                <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                  {analysisData.remarks || `No specific remarks provided for ${analysisData.departmentName} department.`}
                </p>
              </div>
            </div>
            
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle2 className="h-4 w-4" />
                <span className="text-sm font-medium">Department analysis completed</span>
              </div>
              <p className="text-xs text-green-600 mt-1">
                {analysisData.departmentName} analysis was finalized by {analysisData.analyzedBy} on {new Date(analysisData.generatedAt).toLocaleDateString()}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
