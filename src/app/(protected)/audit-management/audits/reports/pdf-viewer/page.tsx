'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  ArrowLeft, 
  Download, 
  Eye, 
  Loader2, 
  FileText,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';
import { AuditReportPDFTemplate } from '@/components/AuditReport/AuditReportPDFTemplate';
import { PDFGenerationService } from '@/services/pdfGenerationService';
import { toast } from 'sonner';
import { auditProgramService } from '@/api/auditProgramService';
import { getAuditPlansByAudit } from '@/api/auditService';
import { openingMeetingService } from '@/api/openingMeetingService';
import { closingMeetingService } from '@/api/closingMeetingService';
import { getFindingsByAudit } from '@/api/findingService';
import { useAuth } from '@/context/auth-context';

export default function PDFViewerPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pdfTemplateRef = useRef<HTMLDivElement>(null);
  const { token } = useAuth();
  
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [generating, setGenerating] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [auditData, setAuditData] = useState<any>(null);
  const [findings, setFindings] = useState<any[]>([]);
  const [departmentFindings, setDepartmentFindings] = useState<any[]>([]);
  const [auditPlan, setAuditPlan] = useState<any>(null);
  const [openingMeeting, setOpeningMeeting] = useState<any>(null);
  const [closingMeeting, setClosingMeeting] = useState<any>(null);

  // Get data from URL parameters
  const auditId = searchParams.get('auditId');
  const approvalComment = searchParams.get('comment') || '';

  useEffect(() => {
    if (auditId && token) {
      generatePDF();
    } else if (!token) {
      setError('Authentication token not available');
      setGenerating(false);
    } else if (!auditId) {
      setError('No audit ID provided');
      setGenerating(false);
    }
  }, [auditId, token]);

    const generatePDF = async () => {
    try {
      setGenerating(true);
      setError(null);

      // Fetch audit details using the proper service
      const auditResponse = await auditProgramService.getAuditById(auditId as string, token || undefined);
      console.log('📋 Audit response:', auditResponse);
      
      const foundAudit = auditResponse.audit;
      if (!foundAudit) {
        throw new Error('Audit not found');
      }
      
      // Fetch additional data in parallel
      const [
        auditPlansResponse,
        openingMeetingResponse,
        closingMeetingResponse,
        findingsResponse,
        auditProgramResponse
      ] = await Promise.allSettled([
        getAuditPlansByAudit(auditId as string, token || ''),
        openingMeetingService.getOpeningMeetingByAudit(auditId as string, token || ''),
        closingMeetingService.getClosingMeetingByAudit(auditId as string, token || ''),
        getFindingsByAudit(auditId as string, token || ''),
        auditProgramService.getAuditProgramById(foundAudit.auditProgramId, token || undefined)
      ]);
      
      console.log('📋 Audit plans response:', auditPlansResponse);
      console.log('📋 Opening meeting response:', openingMeetingResponse);
      console.log('📋 Closing meeting response:', closingMeetingResponse);
      console.log('📋 Findings response:', findingsResponse);
      
      // Get the approved audit plan or the first available plan
      const auditPlans = auditPlansResponse.status === 'fulfilled' ? auditPlansResponse.value?.auditPlans || [] : [];
      const auditPlan = auditPlans.find((plan: any) => plan.status === 'APPROVED') || auditPlans[0] || null;
      
      // Get opening meeting data
      const openingMeeting = openingMeetingResponse.status === 'fulfilled' ? openingMeetingResponse.value?.meeting : null;
      
      // Get closing meeting data
      const closingMeeting = closingMeetingResponse.status === 'fulfilled' ? closingMeetingResponse.value?.meeting : null;
      
      // Get findings data
      const allFindings = findingsResponse.status === 'fulfilled' ? (findingsResponse.value?.findings || []) : [];
      
      // Get audit program data with objectives
      const auditProgramData = auditProgramResponse.status === 'fulfilled' ? auditProgramResponse.value?.auditProgram : null;
      
      // Cast to AuditReport type and add all the fetched data
      const auditReport: any = {
        ...foundAudit,
        auditProgram: {
          ...foundAudit.auditProgram!,
          objectives: auditProgramData?.objectives,
          tenant: {
            name: 'Organization Name', // This should come from the program or tenant data
            logoUrl: undefined
          }
        },
        auditPlan: auditPlan ? {
          id: auditPlan.id,
          objectives: auditPlan.objectives || [],
          scope: auditPlan.scope || [],
          criteria: auditPlan.criteria || [],
          methods: auditPlan.methods || [],
          timetable: auditPlan.timetable || []
        } : undefined,
        openingMeeting: openingMeeting ? {
          id: openingMeeting.id,
          attendances: (openingMeeting as any).attendances || [],
          agendas: (openingMeeting as any).agendas || []
        } : undefined,
        closingMeeting: closingMeeting ? {
          id: closingMeeting.id,
          attendances: (closingMeeting as any).attendances || [],
          agendas: (closingMeeting as any).agendas || []
        } : undefined
      };
      
      // Organize findings by department
      const organizeFindingsByDepartment = (findings: any[], scope: string[]) => {
        const departmentMap = new Map<string, any[]>();
        
        // Initialize all departments from scope with empty findings
        scope.forEach(dept => {
          departmentMap.set(dept, []);
        });
        
        // Add actual findings
        findings.forEach(finding => {
          if (departmentMap.has(finding.department)) {
            departmentMap.get(finding.department)!.push(finding);
          }
        });
        
        // Convert to array format
        return Array.from(departmentMap.entries()).map(([department, deptFindings]) => ({
          department,
          findings: deptFindings,
          totalFindings: deptFindings.length
        }));
      };

      const findingsByDepartment = organizeFindingsByDepartment(allFindings, foundAudit.scope);
      
      // Set state for display
      setAuditData(auditReport);
      setFindings(allFindings);
      setDepartmentFindings(findingsByDepartment);
      setAuditPlan(auditPlan);
      setOpeningMeeting(openingMeeting);
      setClosingMeeting(closingMeeting);

      // Wait a bit for the template to render with the new data
      await new Promise(resolve => setTimeout(resolve, 2000));

      console.log('🔍 PDF Template Ref:', pdfTemplateRef.current);
      console.log('🔍 Audit Data:', auditReport);
      console.log('🔍 Findings by Department:', findingsByDepartment);

      if (!pdfTemplateRef.current) {
        throw new Error('PDF template not found');
      }

      // Generate PDF
      const blob = await PDFGenerationService.generateAuditReportPDF(
        pdfTemplateRef.current,
        `audit-report-${auditId}-${new Date().toISOString().split('T')[0]}.pdf`,
        {
          quality: 1,
          scale: 2,
          margin: 15
        }
      );

      setPdfBlob(blob);
      toast.success('PDF generated successfully!');
    } catch (err: any) {
      console.error('Error generating PDF:', err);
      setError(err.message || 'Failed to generate PDF');
      toast.error('Failed to generate PDF');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = () => {
    if (pdfBlob) {
      PDFGenerationService.downloadPDF(pdfBlob, `audit-report-${auditId}-${new Date().toISOString().split('T')[0]}.pdf`);
    }
  };

  const handleBack = () => {
    router.back();
  };

  const handleRegenerate = () => {
    generatePDF();
  };

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              Error Generating PDF
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">{error}</p>
            <div className="flex gap-3">
              <Button onClick={handleBack} variant="outline">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Go Back
              </Button>
              <Button onClick={handleRegenerate}>
                <FileText className="mr-2 h-4 w-4" />
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-4">
              <Button onClick={handleBack} variant="outline" size="sm">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">Audit Report PDF</h1>
                <p className="text-sm text-gray-600">
                  {auditData?.title || 'Generating report...'}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {generating && (
                <div className="flex items-center gap-2 text-blue-600">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="text-sm">Generating...</span>
                </div>
              )}
              
              {pdfBlob && (
                <>
                  <Button onClick={handleDownload} size="sm">
                    <Download className="mr-2 h-4 w-4" />
                    Download PDF
                  </Button>
                  <Badge variant="outline" className="text-green-600 border-green-600">
                    <CheckCircle className="mr-1 h-3 w-3" />
                    Ready
                  </Badge>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Loading State */}
        {generating && (
          <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
            <Loader2 className="h-16 w-16 animate-spin text-blue-600" />
            <div className="text-center">
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">
                Generating PDF Report
              </h2>
              <p className="text-gray-600 max-w-md">
                Please wait while we generate your professional audit report. This may take a few moments.
              </p>
            </div>
          </div>
        )}

        {/* PDF Template - Always rendered */}
        <div 
          className={`bg-white rounded-lg shadow-lg overflow-hidden ${generating ? 'opacity-0 pointer-events-none' : ''}`}
          style={{ 
            visibility: generating ? 'hidden' : 'visible',
            position: generating ? 'absolute' : 'relative',
            top: generating ? '-9999px' : 'auto'
          }}
        >
          {/* PDF Content */}
          <div className="p-8">
            <div 
              ref={pdfTemplateRef}
              className="bg-white mx-auto"
              style={{ maxWidth: '800px' }}
            >
                              <AuditReportPDFTemplate
                  audit={auditData}
                  findings={findings}
                  departmentFindings={departmentFindings}
                  auditPlan={auditPlan}
                  openingMeeting={openingMeeting}
                  closingMeeting={closingMeeting}
                  isPartial={false}
                  categorizedScopes={null}
                />
            </div>
          </div>
        </div>
      </div>

      {/* Approval Comment (if provided) */}
      {approvalComment && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Approval Comments</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-700">{approvalComment}</p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
} 