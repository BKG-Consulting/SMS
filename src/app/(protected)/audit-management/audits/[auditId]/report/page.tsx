'use client';
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  ArrowLeft, 
  FileText, 
  Calendar, 
  User, 
  Clock, 
  Users, 
  CheckCircle,
  AlertTriangle,
  Download,
  Printer,
  Eye,
  Target,
  MapPin,
  Settings,
  MessageSquare
} from 'lucide-react';
import { toast } from 'sonner';
import { buildApiUrl } from '@/config/api';
import { auditProgramService } from '@/api/auditProgramService';
import { getAuditPlansByAudit } from '@/api/auditService';
import { openingMeetingService } from '@/api/openingMeetingService';
import { closingMeetingService } from '@/api/closingMeetingService';
import type { Audit } from '@/types/audit';
import '@/styles/audit-report-print.css';

interface AuditFinding {
  id: string;
  department: string;
  category: string;
  description: string;
  severity: string;
  recommendations: string;
  status: string;
  createdAt: string;
  createdBy: {
    firstName: string;
    lastName: string;
  };
}

interface MeetingAttendance {
  id: string;
  user: {
    firstName: string;
    lastName: string;
    email: string;
  };
  role: string;
  attended: boolean;
}

interface MeetingAgenda {
  id: string;
  title: string;
  description: string;
  order: number;
}

interface AuditTimetable {
  id: string;
  activity: string;
  startTime: string;
  endTime: string;
  participants: {
    id: string;
    firstName: string;
    lastName: string;
    role: string;
  }[];
  location: string;
  notes: string;
}

interface AuditPlan {
  id: string;
  objectives: string[];
  scope: string[];
  criteria: string[];
  methods: string[];
  timetable: AuditTimetable[];
}

// Extended Audit interface for report with additional fields
interface AuditReport extends Audit {
  auditProgram: {
    id: string;
    title: string;
    status: string;
    tenant: {
      name: string;
      logoUrl?: string;
    };
  };
  openingMeeting?: {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    location: string;
    attendances: MeetingAttendance[];
    agendas: MeetingAgenda[];
  };
  closingMeeting?: {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    location: string;
    attendances: MeetingAttendance[];
    agendas: MeetingAgenda[];
  };
  auditPlan?: AuditPlan;
}

interface DepartmentFindings {
  department: string;
  findings: AuditFinding[];
  totalFindings: number;
}

export default function AuditReportPage() {
  const { token } = useAuth();
  const params = useParams();
  const router = useRouter();
  const { auditId } = params;

  const [audit, setAudit] = useState<AuditReport | null>(null);
  const [findings, setFindings] = useState<AuditFinding[]>([]);
  const [departmentFindings, setDepartmentFindings] = useState<DepartmentFindings[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (auditId && token) {
      fetchAuditData();
    }
  }, [auditId, token]);

  const fetchAuditData = async () => {
    try {
      setLoading(true);
      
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
        findingsResponse
      ] = await Promise.allSettled([
        getAuditPlansByAudit(auditId as string, token || ''),
        openingMeetingService.getOpeningMeetingByAudit(auditId as string, token || ''),
        closingMeetingService.getClosingMeetingByAudit(auditId as string, token || ''),
        fetch(buildApiUrl(`/findings/audit/${auditId}`), {
          headers: { 'Authorization': `Bearer ${token}` }
        }).then(res => res.ok ? res.json() : null).catch(() => null)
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
      
      // Cast to AuditReport type and add all the fetched data
      const auditReport: AuditReport = {
        ...foundAudit,
        auditProgram: {
          ...foundAudit.auditProgram!,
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
          date: (openingMeeting as any).scheduledAt || (openingMeeting as any).date,
          startTime: (openingMeeting as any).startTime || '09:00',
          endTime: (openingMeeting as any).endTime || '10:00',
          location: (openingMeeting as any).venue || (openingMeeting as any).location || 'TBD',
          attendances: (openingMeeting as any).attendances || [],
          agendas: (openingMeeting as any).agendas || []
        } : undefined,
        closingMeeting: closingMeeting ? {
          id: closingMeeting.id,
          date: (closingMeeting as any).scheduledAt || (closingMeeting as any).date,
          startTime: (closingMeeting as any).startTime || '09:00',
          endTime: (closingMeeting as any).endTime || '10:00',
          location: (closingMeeting as any).venue || (closingMeeting as any).location || 'TBD',
          attendances: (closingMeeting as any).attendances || [],
          agendas: (closingMeeting as any).agendas || []
        } : undefined
      } as AuditReport;
      
      setAudit(auditReport);
      setFindings(allFindings);

      // Organize findings by department
      const findingsByDepartment = organizeFindingsByDepartment(allFindings, foundAudit.scope);
      setDepartmentFindings(findingsByDepartment);
      
      console.log('📊 Organized findings by department:', findingsByDepartment);
      console.log('📋 Complete audit report data:', auditReport);

    } catch (err: any) {
      console.error('❌ Error fetching audit report data:', err);
      setError(err.message);
      toast.error('Failed to load audit report data');
    } finally {
      setLoading(false);
    }
  };

  const organizeFindingsByDepartment = (findings: AuditFinding[], scope: string[]): DepartmentFindings[] => {
    const departmentMap = new Map<string, AuditFinding[]>();
    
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (timeString: string) => {
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getSeverityColor = (severity: string) => {
    switch (severity?.toUpperCase()) {
      case 'CRITICAL': return 'bg-red-100 text-red-800';
      case 'HIGH': return 'bg-orange-100 text-orange-800';
      case 'MEDIUM': return 'bg-yellow-100 text-yellow-800';
      case 'LOW': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleGeneratePDF = async () => {
    try {
      const response = await fetch(buildApiUrl(`/audit-reports/${auditId}/partial`), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        toast.success('PDF report generated successfully');
        const data = await response.json();
        if (data.document?.id) {
          router.push(`/documents/${data.document.id}`);
        }
      } else {
        throw new Error('Failed to generate PDF');
      }
    } catch (error) {
      toast.error('Failed to generate PDF report');
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="space-y-6">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-32" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (error || !audit) {
    return (
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="text-center py-12">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Audit Report Not Found
          </h2>
          <p className="text-gray-600 mb-6">
            {error || 'The audit report you are looking for could not be found.'}
          </p>
          <Button onClick={() => router.push('/audit-management/audits')} variant="outline">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Audits
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="mb-8 print-hidden">
        <Button
          variant="ghost"
          onClick={() => router.push(`/audit-management/audits/${auditId}`)}
          className="mb-6 text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Audit
        </Button>
        
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Audit Report
            </h1>
            <p className="text-gray-600">
              {audit.auditProgram.tenant.name} - {audit.auditProgram.title}
            </p>
          </div>
          
          <div className="flex gap-3">
            <Button onClick={handlePrint} variant="outline" className="flex items-center gap-2">
              <Printer className="h-4 w-4" />
              Print Report
            </Button>
            <Button onClick={handleGeneratePDF} className="flex items-center gap-2">
              <Download className="h-4 w-4" />
              Generate PDF
            </Button>
          </div>
        </div>
      </div>

      {/* Report Content */}
      <div className="bg-white print:bg-white">
        {/* Organization Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2 print:text-xl">
            {audit.auditProgram.tenant.name}
          </h1>
        </div>

        {/* Report Title */}
        <div className="text-center mb-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-1 print:text-lg">
            AUDIT REPORT
          </h2>
          <p className="text-lg text-gray-700 mb-2 print:text-base">
            {audit.auditProgram.title}
          </p>
          <p className="text-base text-gray-600 print:text-sm">
            {audit.type.replace('_', ' ')} Audit
          </p>
        </div>

        {/* Main Program Objective */}
        {audit.objectives && audit.objectives.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-3 print:text-base">Main Program Objective</h3>
            <div className="border-l-4 border-blue-600 pl-4">
              <p className="text-gray-700 text-sm leading-relaxed">
                {audit.objectives[0]}
              </p>
            </div>
          </div>
        )}

        {/* Audit Dates */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-3 print:text-base">Audit Period</h3>
          <div className="border-l-4 border-green-600 pl-4">
                                 <p className="text-gray-700 text-sm">
                       <span className="font-medium">From:</span> {audit.auditDateFrom ? formatDate(audit.auditDateFrom) : 'Not specified'}
                     </p>
                     <p className="text-gray-700 text-sm">
                       <span className="font-medium">To:</span> {audit.auditDateTo ? formatDate(audit.auditDateTo) : 'Not specified'}
                     </p>
          </div>
        </div>

        {/* Audit Plan Section */}
        {audit.auditPlan && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-base">Audit Plan</h3>
            
            {/* Objectives */}
            {audit.auditPlan.objectives && audit.auditPlan.objectives.length > 0 && (
              <div className="mb-6">
                <h4 className="text-base font-semibold text-gray-900 mb-2 print:text-sm">Objectives</h4>
                <div className="border-l-4 border-purple-600 pl-4">
                  <ol className="list-decimal list-inside space-y-1 text-gray-700 text-sm">
                    {audit.auditPlan.objectives.map((objective: string, index: number) => (
                      <li key={index}>{objective}</li>
                    ))}
                  </ol>
                </div>
              </div>
            )}

            {/* Scope */}
            {audit.auditPlan.scope && audit.auditPlan.scope.length > 0 && (
              <div className="mb-6">
                <h4 className="text-base font-semibold text-gray-900 mb-2 print:text-sm">Scope</h4>
                <div className="border-l-4 border-orange-600 pl-4">
                  <ol className="list-decimal list-inside space-y-1 text-gray-700 text-sm">
                    {audit.auditPlan.scope.map((item: string, index: number) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ol>
                </div>
              </div>
            )}

            {/* Methods */}
            {audit.auditPlan.methods && audit.auditPlan.methods.length > 0 && (
              <div className="mb-6">
                <h4 className="text-base font-semibold text-gray-900 mb-2 print:text-sm">Methods</h4>
                <div className="border-l-4 border-red-600 pl-4">
                  <ol className="list-decimal list-inside space-y-1 text-gray-700 text-sm">
                    {audit.auditPlan.methods.map((item: string, index: number) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ol>
                </div>
              </div>
            )}

            {/* Criteria */}
            {audit.auditPlan.criteria && audit.auditPlan.criteria.length > 0 && (
              <div className="mb-6">
                <h4 className="text-base font-semibold text-gray-900 mb-2 print:text-sm">Criteria</h4>
                <div className="border-l-4 border-indigo-600 pl-4">
                  <ol className="list-decimal list-inside space-y-1 text-gray-700 text-sm">
                    {audit.auditPlan.criteria.map((item: string, index: number) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ol>
                </div>
              </div>
            )}

            {/* Timetable */}
            {audit.auditPlan.timetable && audit.auditPlan.timetable.length > 0 && (
              <div className="mb-6">
                <h4 className="text-base font-semibold text-gray-900 mb-3 print:text-sm">Audit Timetable</h4>
                <div className="overflow-x-auto">
                  <table className="w-full border border-gray-200 text-sm">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="border border-gray-200 px-3 py-2 text-left font-medium text-gray-900">Activity</th>
                        <th className="border border-gray-200 px-3 py-2 text-left font-medium text-gray-900">Time</th>
                        <th className="border border-gray-200 px-3 py-2 text-left font-medium text-gray-900">Participants</th>
                        <th className="border border-gray-200 px-3 py-2 text-left font-medium text-gray-900">Location</th>
                        <th className="border border-gray-200 px-3 py-2 text-left font-medium text-gray-900">Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {audit.auditPlan.timetable.map((item, index) => (
                        <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                          <td className="border border-gray-200 px-3 py-2 text-gray-900">
                            {item.activity}
                          </td>
                          <td className="border border-gray-200 px-3 py-2 text-gray-700">
                            {formatTime(item.startTime)} - {formatTime(item.endTime)}
                          </td>
                          <td className="border border-gray-200 px-3 py-2 text-gray-700">
                            <div className="space-y-1">
                              {item.participants.map((participant, pIndex) => (
                                <div key={pIndex} className="text-xs">
                                  {participant.firstName} {participant.lastName} ({participant.role})
                                </div>
                              ))}
                            </div>
                          </td>
                          <td className="border border-gray-200 px-3 py-2 text-gray-700">
                            {item.location}
                          </td>
                          <td className="border border-gray-200 px-3 py-2 text-gray-700">
                            {item.notes}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Audit Team */}
        {audit.teamMembers && audit.teamMembers.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-base">Audit Team</h3>
            <div className="border-l-4 border-blue-600 pl-4">
              <div className="space-y-2">
                {audit.teamMembers.map((member, index) => (
                  <div key={index} className="text-sm text-gray-700">
                    <span className="font-medium">
                      {member.user.firstName} {member.user.lastName}
                    </span>
                    <span className="text-gray-500 ml-2">({member.role.replace('_', ' ')})</span>
                    <div className="text-xs text-gray-500 ml-4">{member.user.email}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Audit Findings */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-base">Audit Findings</h3>
          <div className="space-y-6">
            {departmentFindings.map((deptData, index) => (
              <div key={index} className="border border-gray-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-base font-semibold text-gray-900">
                    {deptData.department}
                  </h4>
                  <Badge className="bg-blue-100 text-blue-800">
                    {deptData.totalFindings} Finding{deptData.totalFindings !== 1 ? 's' : ''}
                  </Badge>
                </div>
                
                {deptData.findings.length === 0 ? (
                  <p className="text-gray-500 text-sm italic">No findings recorded for this department.</p>
                ) : (
                  <div className="space-y-4">
                    {deptData.findings.map((finding, fIndex) => (
                      <div key={finding.id} className="border-l-4 border-gray-300 pl-4">
                        <div className="flex items-start justify-between mb-2">
                          <h5 className="font-medium text-gray-900 text-sm">
                            Finding #{fIndex + 1}
                          </h5>
                          <div className="flex items-center gap-2">
                            <Badge className={getSeverityColor(finding.severity)}>
                              {finding.severity}
                            </Badge>
                            <span className="text-xs text-gray-500">{finding.category}</span>
                          </div>
                        </div>
                        
                        <div className="space-y-2 text-sm">
                          <div>
                            <span className="font-medium text-gray-700">Description:</span>
                            <p className="text-gray-600 mt-1">{finding.description}</p>
                          </div>
                          
                          {finding.recommendations && (
                            <div>
                              <span className="font-medium text-gray-700">Recommendations:</span>
                              <p className="text-gray-600 mt-1">{finding.recommendations}</p>
                            </div>
                          )}
                        </div>
                        
                        <div className="mt-3 pt-2 border-t border-gray-200 text-xs text-gray-500">
                          <span>Reported by: {finding.createdBy.firstName} {finding.createdBy.lastName}</span>
                          <span className="mx-2">•</span>
                          <span>{formatDate(finding.createdAt)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Opening Meeting */}
        {audit.openingMeeting && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-base">Opening Meeting</h3>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2 text-sm">Meeting Details</h4>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">Date:</span> {formatDate(audit.openingMeeting.date)}</p>
                    <p><span className="font-medium">Time:</span> {formatTime(audit.openingMeeting.startTime)} - {formatTime(audit.openingMeeting.endTime)}</p>
                    <p><span className="font-medium">Location:</span> {audit.openingMeeting.location}</p>
                  </div>
                </div>
                
                <div>
                  <h4 className="font-medium text-gray-900 mb-2 text-sm">Attendance</h4>
                  <div className="space-y-1">
                    {audit.openingMeeting.attendances.map((attendance, index) => (
                      <div key={index} className="flex items-center gap-2 text-sm">
                        <CheckCircle className={`h-4 w-4 ${attendance.attended ? 'text-green-500' : 'text-gray-300'}`} />
                        <span className={attendance.attended ? 'text-gray-900' : 'text-gray-500'}>
                          {attendance.user.firstName} {attendance.user.lastName} ({attendance.role})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {audit.openingMeeting.agendas.length > 0 && (
                <div>
                  <h4 className="font-medium text-gray-900 mb-3 text-sm">Agenda Items</h4>
                  <div className="space-y-3">
                    {audit.openingMeeting.agendas
                      .sort((a, b) => a.order - b.order)
                      .map((agenda, index) => (
                        <div key={index} className="bg-white border border-gray-200 rounded-lg p-4">
                          <h5 className="font-medium text-gray-900 mb-1 text-sm">
                            {index + 1}. {agenda.title}
                          </h5>
                          <p className="text-sm text-gray-600">{agenda.description}</p>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Closing Meeting */}
        {audit.closingMeeting && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-base">Closing Meeting</h3>
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2 text-sm">Meeting Details</h4>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">Date:</span> {formatDate(audit.closingMeeting.date)}</p>
                    <p><span className="font-medium">Time:</span> {formatTime(audit.closingMeeting.startTime)} - {formatTime(audit.closingMeeting.endTime)}</p>
                    <p><span className="font-medium">Location:</span> {audit.closingMeeting.location}</p>
                  </div>
                </div>
                
                <div>
                  <h4 className="font-medium text-gray-900 mb-2 text-sm">Attendance</h4>
                  <div className="space-y-1">
                    {audit.closingMeeting.attendances.map((attendance, index) => (
                      <div key={index} className="flex items-center gap-2 text-sm">
                        <CheckCircle className={`h-4 w-4 ${attendance.attended ? 'text-green-500' : 'text-gray-300'}`} />
                        <span className={attendance.attended ? 'text-gray-900' : 'text-gray-500'}>
                          {attendance.user.firstName} {attendance.user.lastName} ({attendance.role})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {audit.closingMeeting.agendas.length > 0 && (
                <div>
                  <h4 className="font-medium text-gray-900 mb-3 text-sm">Agenda Items</h4>
                  <div className="space-y-3">
                    {audit.closingMeeting.agendas
                      .sort((a, b) => a.order - b.order)
                      .map((agenda, index) => (
                        <div key={index} className="bg-white border border-gray-200 rounded-lg p-4">
                          <h5 className="font-medium text-gray-900 mb-1 text-sm">
                            {index + 1}. {agenda.title}
                          </h5>
                          <p className="text-sm text-gray-600">{agenda.description}</p>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Conclusions and Recommendations */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-base">Conclusions and Recommendations</h3>
          <div className="border-l-4 border-indigo-600 pl-4">
            <div className="space-y-4 text-sm">
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Overall Assessment</h4>
                <p className="text-gray-700 leading-relaxed">
                  Based on the audit findings across {departmentFindings.length} departments, 
                  this audit identified {findings.length} total findings with varying levels of severity. 
                  The audit team has provided specific recommendations for each finding to address 
                  identified gaps and improve organizational processes.
                </p>
              </div>
              
              <div>
                <h4 className="font-medium text-gray-900 mb-2">Key Recommendations</h4>
                <ul className="list-disc list-inside space-y-1 text-gray-700">
                  <li>Implement corrective actions for all identified findings within the specified timeframe</li>
                  <li>Establish monitoring mechanisms to track progress on recommendations</li>
                  <li>Conduct follow-up reviews to ensure sustained compliance</li>
                  <li>Provide training where gaps in knowledge or skills were identified</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Signature Section */}
        <div className="mt-12 pt-8 border-t border-gray-200">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <p className="text-sm text-gray-600 mb-4">Report prepared by:</p>
              <div className="border-t-2 border-gray-400 w-48 pt-2">
                <p className="font-medium text-gray-900">
                  {audit.teamMembers.find(m => m.role.includes('TEAM_LEADER') || m.role.includes('AUDITOR'))?.user.firstName} {' '}
                  {audit.teamMembers.find(m => m.role.includes('TEAM_LEADER') || m.role.includes('AUDITOR'))?.user.lastName}
                </p>
                <p className="text-sm text-gray-600">Team Leader</p>
              </div>
            </div>
            
            <div className="text-right">
              <p className="text-sm text-gray-600 mb-4">Date:</p>
              <div className="border-t-2 border-gray-400 w-32 pt-2">
                <p className="font-medium text-gray-900">{formatDate(new Date().toISOString())}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Report Footer */}
        <div className="mt-12 pt-8 border-t border-gray-200 text-center text-sm text-gray-600 print:mt-8">
          <p>Report generated on {formatDate(new Date().toISOString())}</p>
          <p className="mt-1">This report is confidential and intended for internal use only.</p>
        </div>
      </div>
    </div>
  );
} 