import React, { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { 
  FileText, 
  CheckCircle, 
  AlertTriangle, 
  Download, 
  Eye,
  Loader2,
  Calendar,
  Users,
  Target
} from 'lucide-react';
import { AuditReportPDFTemplate } from './AuditReportPDFTemplate';
import { PDFGenerationService, PDFUtils } from '@/services/pdfGenerationService';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';

interface AuditReportApprovalModalProps {
  isOpen: boolean;
  onClose: () => void;
  audit: any;
  findings: any[];
  auditPlan?: any;
  openingMeeting?: any;
  closingMeeting?: any;
  isPartial?: boolean;
  categorizedScopes?: any;
  onApproved?: (documentId: string) => void;
}

export const AuditReportApprovalModal: React.FC<AuditReportApprovalModalProps> = ({
  isOpen,
  onClose,
  audit,
  findings,
  auditPlan,
  openingMeeting,
  closingMeeting,
  isPartial = false,
  categorizedScopes,
  onApproved
}) => {
  const router = useRouter();
  // Safety check for audit object
  if (!audit) {
    return null;
  }
  const [step, setStep] = useState<'preview' | 'approval'>('preview');
  const [approvalComment, setApprovalComment] = useState('');
  const [isApproved, setIsApproved] = useState(false);

  const formatDate = (date: string | Date) => {
    if (!date) return 'Not specified';
    return new Date(date).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const getFindingsStats = () => {
    return {
      total: findings.length,
      compliance: findings.filter(f => f.category === 'COMPLIANCE').length,
      improvement: findings.filter(f => f.category === 'IMPROVEMENT').length,
      nonConformity: findings.filter(f => f.category === 'NON_CONFORMITY').length
    };
  };

  const stats = getFindingsStats();

  const handlePreview = () => {
    setStep('preview');
  };

  const handleApproval = () => {
    setStep('approval');
  };

  const handleApprove = () => {
    setIsApproved(true);
    handleRedirectToPDFViewer();
  };

  const handleReject = () => {
    setIsApproved(false);
    setStep('preview');
    toast.error('Report approval rejected');
  };

  const handleRedirectToPDFViewer = () => {
    // Store audit data in localStorage for the PDF viewer
    const auditReportData = {
      audit,
      findings,
      auditPlan,
      openingMeeting,
      closingMeeting,
      isPartial,
      categorizedScopes
    };
    localStorage.setItem('auditReportData', JSON.stringify(auditReportData));

    // Close the modal
    onClose();

    // Redirect to the full-page PDF viewer
    const params = new URLSearchParams({
      auditId: audit.id,
      comment: approvalComment
    });
    router.push(`/audit-management/audits/reports/pdf-viewer?${params.toString()}`);
  };



  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-6xl w-full h-[90vh] p-0" style={{ zIndex: 50 }}>
        <DialogHeader className="p-6 border-b">
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Audit Report Approval
          </DialogTitle>
        </DialogHeader>

        <div className="flex h-full">
          {/* Left Panel - Report Preview */}
          <div className="flex-1 overflow-auto p-6">
            {step === 'preview' && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Target className="h-5 w-5" />
                      Report Summary
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <Label className="text-sm font-medium">Audit Title</Label>
                        <p className="text-gray-700">{audit.programTitle || audit.title}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium">Audit Number</Label>
                        <p className="text-gray-700">{audit.auditNo || 'N/A'}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium">Audit Period</Label>
                        <p className="text-gray-700">
                          {audit.auditDateFrom ? formatDate(audit.auditDateFrom) : 'N/A'} - {audit.auditDateTo ? formatDate(audit.auditDateTo) : 'N/A'}
                        </p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium">Audit Type</Label>
                        <p className="text-gray-700">{audit.type ? audit.type.replace(/_/g, ' ') : 'N/A'}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div className="text-center p-4 bg-green-50 rounded-lg">
                        <div className="text-2xl font-bold text-green-600">{stats.compliance}</div>
                        <div className="text-sm text-green-600">Compliance</div>
                      </div>
                      <div className="text-center p-4 bg-blue-50 rounded-lg">
                        <div className="text-2xl font-bold text-blue-600">{stats.improvement}</div>
                        <div className="text-sm text-blue-600">Improvement</div>
                      </div>
                      <div className="text-center p-4 bg-red-50 rounded-lg">
                        <div className="text-2xl font-bold text-red-600">{stats.nonConformity}</div>
                        <div className="text-sm text-red-600">Non-Conformity</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Users className="h-5 w-5" />
                      Audit Team
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {audit.teamMembers?.map((member: any, index: number) => (
                        <div key={index} className="flex justify-between items-center">
                          <span className="text-gray-700">
                            {member.user?.firstName || 'Unknown'} {member.user?.lastName || 'User'}
                          </span>
                          <Badge variant="outline">
                            {member.role === 'TEAM_LEADER' ? 'Team Leader' : member.role || 'Member'}
                          </Badge>
                        </div>
                      ))}
                      {(!audit.teamMembers || audit.teamMembers.length === 0) && (
                        <p className="text-gray-500 text-sm italic">No team members assigned</p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <div className="flex gap-3">
                  <Button onClick={handleApproval} className="flex-1">
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Approve & Generate PDF
                  </Button>
                  <Button variant="outline" onClick={onClose}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            {step === 'approval' && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5" />
                      Final Approval
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="comment">Approval Comments (Optional)</Label>
                        <Textarea
                          id="comment"
                          placeholder="Add any comments about this audit report..."
                          value={approvalComment}
                          onChange={(e) => setApprovalComment(e.target.value)}
                          rows={4}
                        />
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Checkbox id="confirm" />
                        <Label htmlFor="confirm">
                          I confirm that this audit report is accurate and ready for publication
                        </Label>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <div className="flex gap-3">
                  <Button onClick={handleApprove} className="flex-1">
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Approve & Generate PDF
                  </Button>
                  <Button variant="outline" onClick={handleReject}>
                    Reject
                  </Button>
                  <Button variant="outline" onClick={handlePreview}>
                    Back to Preview
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Right Panel - Report Preview */}
          <div className="w-1/2 border-l overflow-auto">
            <div className="p-4">
              <h3 className="text-lg font-semibold mb-4">Report Preview</h3>
              <div className="border rounded-lg overflow-hidden">
                <div className="bg-white p-4">
                  <AuditReportPDFTemplate
                    audit={audit}
                    findings={findings}
                    auditPlan={auditPlan}
                    openingMeeting={openingMeeting}
                    closingMeeting={closingMeeting}
                    isPartial={isPartial}
                    categorizedScopes={categorizedScopes}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}; 