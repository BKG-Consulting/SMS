'use client';
import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  FileText, 
  AlertTriangle
} from 'lucide-react';
import { toast } from 'sonner';
import { auditProgramService } from '@/api/auditProgramService';
import { getAuditPlansByAudit } from '@/api/auditService';
import { openingMeetingService } from '@/api/openingMeetingService';
import { closingMeetingService } from '@/api/closingMeetingService';
import { getFindingsByAudit } from '@/api/findingService';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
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
  present: boolean;
  remarks?: string;
}

interface MeetingAgenda {
  id: string;
  agendaText: string;
  order: number;
  discussed: boolean;
  notes?: string;
}

interface AuditTimetable {
  id: string;
  activity: string;
  from: string;
  to: string;
  participants: string[];
  location?: string;
  notes?: string;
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
    objectives?: string;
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
  const router = useRouter();
  const params = useParams();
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
      const auditReport: AuditReport = {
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

  // Function to resolve participant IDs to names
  const resolveParticipantNames = (participants: string[]) => {
    if (!participants || !Array.isArray(participants)) return '';
    
    return participants.map(participant => {
      // If it's a role (like AUDITORS, STAFF, etc.), return as is
      if (['AUDITORS', 'STAFF', 'AUDITEE_MANAGEMENT', 'PROCESS_OWNER'].includes(participant)) {
        return participant.replace(/_/g, ' ');
      }
      
      // If it's a user ID, try to find the user in team members
      if (audit?.teamMembers) {
        const teamMember = audit.teamMembers.find((member: any) => member.user?.id === participant);
        if (teamMember) {
          return `${teamMember.user.firstName} ${teamMember.user.lastName}`;
        }
      }
      
      // If not found, return the ID as fallback
      return participant;
    }).join(', ');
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
      <div className="max-w-7xl mx-auto px-8 py-6">
        <div className="text-center py-12">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Audit Report Not Found
          </h2>
          <p className="text-gray-600 mb-6">
            {error || 'The audit report you are looking for could not be found.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-8 py-6">
      {/* Report Content */}
      <div className="bg-white max-w-6xl mx-auto">
        {/* Organization Header */}
       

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

        {/* Action Buttons - Hidden in Print */}
        <div className="flex justify-center gap-4 mb-8 print:hidden">
          <Button 
            variant="outline"
            onClick={() => router.push(`/audit-management/audits/${auditId}`)}
            className="flex items-center gap-2"
          >
            ← Back to Audit
          </Button>
          
          <Button 
            variant="default"
            onClick={() => router.push(`/audit-management/audits/reports?auditId=${auditId}`)}
            className="flex items-center gap-2"
          >
            📄 Generate PDF Report
          </Button>
        </div>

        {/* Audit Program Objectives */}
        {audit.auditProgram?.objectives && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-3 print:text-base">Audit Program Objectives</h3>
            <div className="border-l-4 border-blue-600 pl-4">
              <div 
                className="text-gray-700 text-sm text-justify pr-4"
                dangerouslySetInnerHTML={{ __html: audit.auditProgram.objectives }}
              />
            </div>
          </div>
        )}

        {/* Audit Dates */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-3 print:text-base">Audit Period</h3>
          <div className="border-l-4 border-green-600 pl-4">
            <div className="pr-4">
              <p className="text-gray-700 text-sm text-justify">
                <span className="font-medium">From:</span> {audit.auditDateFrom ? formatDate(audit.auditDateFrom) : 'Not specified'}
              </p>
              <p className="text-gray-700 text-sm text-justify">
                <span className="font-medium">To:</span> {audit.auditDateTo ? formatDate(audit.auditDateTo) : 'Not specified'}
              </p>
            </div>
          </div>
        </div>

        {/* Audit Plan Section */}
        {audit.auditPlan && (
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-base">Audit Plan</h3>
            
            {/* Specific Audit Objectives */}
            {audit.auditPlan.objectives && audit.auditPlan.objectives.length > 0 && (
              <div className="mb-6">
                <h4 className="text-base font-semibold text-gray-900 mb-2 print:text-sm">Specific Audit Objectives</h4>
                <div className="border-l-4 border-purple-600 pl-4">
                  <div className="space-y-2 text-gray-700 text-sm text-justify pr-4">
                    {audit.auditPlan.objectives.map((objective: string, index: number) => {
                      // Split the objective by periods and filter out empty strings
                      const sentences = objective.split('.').filter(sentence => sentence.trim().length > 0);
                      
                      return sentences.map((sentence, sentenceIndex) => (
                        <div key={`${index}-${sentenceIndex}`} className="flex items-start gap-2">
                          <span className="font-medium text-gray-900">{index + sentenceIndex + 1}.</span>
                          <div className="flex-1">
                            {sentence.trim()}.
                          </div>
                        </div>
                      ));
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Scope */}
            {audit.auditPlan.scope && audit.auditPlan.scope.length > 0 && (
              <div className="mb-6">
                <h4 className="text-base font-semibold text-gray-900 mb-2 print:text-sm">Scope</h4>
                <div className="border-l-4 border-orange-600 pl-4">
                  <div className="space-y-2 text-gray-700 text-sm text-justify pr-4">
                    {audit.auditPlan.scope.map((item: string, index: number) => (
                      <div key={index} className="flex items-start gap-2">
                        <span className="font-medium text-gray-900">{index + 1}.</span>
                        <div className="flex-1">
                          {item}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Methods */}
            {audit.auditPlan.methods && audit.auditPlan.methods.length > 0 && (
              <div className="mb-6">
                <h4 className="text-base font-semibold text-gray-900 mb-2 print:text-sm">Methods</h4>
                <div className="border-l-4 border-red-600 pl-4">
                  <div className="space-y-2 text-gray-700 text-sm text-justify pr-4">
                    {audit.auditPlan.methods.map((item: string, index: number) => {
                      // Split the method by periods and filter out empty strings
                      const sentences = item.split('.').filter(sentence => sentence.trim().length > 0);
                      
                      return sentences.map((sentence, sentenceIndex) => (
                        <div key={`${index}-${sentenceIndex}`} className="flex items-start gap-2">
                          <span className="font-medium text-gray-900">{index + sentenceIndex + 1}.</span>
                          <div className="flex-1">
                            {sentence.trim()}.
                          </div>
                        </div>
                      ));
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Criteria */}
            {audit.auditPlan.criteria && audit.auditPlan.criteria.length > 0 && (
              <div className="mb-6">
                <h4 className="text-base font-semibold text-gray-900 mb-2 print:text-sm">Criteria</h4>
                <div className="border-l-4 border-indigo-600 pl-4">
                  <div className="space-y-2 text-gray-700 text-sm text-justify pr-4">
                    {audit.auditPlan.criteria.map((item: string, index: number) => {
                      // Split the criteria by periods and filter out empty strings
                      const sentences = item.split('.').filter(sentence => sentence.trim().length > 0);
                      
                      return sentences.map((sentence, sentenceIndex) => (
                        <div key={`${index}-${sentenceIndex}`} className="flex items-start gap-2">
                          <span className="font-medium text-gray-900">{index + sentenceIndex + 1}.</span>
                          <div className="flex-1">
                            {sentence.trim()}.
                          </div>
                        </div>
                      ));
                    })}
                  </div>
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
                      </tr>
                    </thead>
                    <tbody>
                      {audit.auditPlan.timetable.map((item, index) => (
                        <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                          <td className="border border-gray-200 px-3 py-2 text-gray-900">
                            {item.activity}
                          </td>
                          <td className="border border-gray-200 px-3 py-2 text-gray-700">
                            {formatTime(item.from)} - {formatTime(item.to)}
                          </td>
                          <td className="border border-gray-200 px-3 py-2 text-gray-700">
                            <div className="text-xs">
                              {resolveParticipantNames(item.participants)}
                            </div>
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
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-base">Audit Team</h3>
          <div className="border-l-4 border-blue-600 pl-4">
            <div className="pr-4">
              {audit.teamMembers && audit.teamMembers.length > 0 ? (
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
              ) : (
                <p className="text-gray-500 text-sm italic">No team members have been assigned to this audit yet.</p>
              )}
            </div>
          </div>
        </div>

        {/* Audit Findings */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-base">Audit Findings</h3>
          <div className="space-y-8">
            {departmentFindings.map((deptData, index) => (
              <div key={index}>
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
                  <div className="overflow-x-auto">
                    <table className="w-full border border-gray-200 text-sm">
                      <thead>
                        <tr className="bg-gray-50">
                          <th className="border border-gray-200 px-4 py-3 text-left font-medium text-gray-900">Finding</th>
                          <th className="border border-gray-200 px-4 py-3 text-left font-medium text-gray-900">Description</th>
                          <th className="border border-gray-200 px-4 py-3 text-left font-medium text-gray-900">Category</th>
                          <th className="border border-gray-200 px-4 py-3 text-left font-medium text-gray-900">Reported By</th>
                        </tr>
                      </thead>
                      <tbody>
                        {deptData.findings.map((finding, fIndex) => (
                          <tr key={finding.id} className={fIndex % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                            <td className="border border-gray-200 px-4 py-3 text-gray-900 font-medium">
                              Finding #{fIndex + 1}
                            </td>
                            <td className="border border-gray-200 px-4 py-3 text-gray-700">
                              <div className="space-y-2">
                                <p className="text-sm">{finding.description}</p>
                                {finding.recommendations && (
                                  <div className="mt-2 pt-2 border-t border-gray-100">
                                    <p className="text-xs font-medium text-gray-600">Recommendations:</p>
                                    <p className="text-xs text-gray-600">{finding.recommendations}</p>
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="border border-gray-200 px-4 py-3 text-gray-700">
                              {finding.category}
                            </td>
                            <td className="border border-gray-200 px-4 py-3 text-gray-700">
                              <div className="text-sm">
                                <p>{finding.createdBy.firstName} {finding.createdBy.lastName}</p>
                                <p className="text-xs text-gray-500">{formatDate(finding.createdAt)}</p>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Opening Meeting */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-base">Opening Meeting</h3>
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
            {audit.openingMeeting ? (
              <>
                <div className="mb-6">
                  <h4 className="font-medium text-gray-900 mb-3 text-sm">Attendance</h4>
                  <div className="space-y-2">
                    {audit.openingMeeting.attendances && audit.openingMeeting.attendances.length > 0 ? (
                      audit.openingMeeting.attendances.map((attendance, index) => (
                        <div key={index} className="text-sm">
                          <span className="font-medium text-gray-900">
                            {attendance.user.firstName} {attendance.user.lastName}
                          </span>
                          <span className={`ml-2 ${attendance.present ? 'text-green-600' : 'text-red-600'}`}>
                            {attendance.present ? 'Present' : 'Absent'}
                          </span>
                          {attendance.remarks && (
                            <span className="ml-2 text-gray-500">({attendance.remarks})</span>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500 text-sm italic">No attendance records available.</p>
                    )}
                  </div>
                </div>

                {audit.openingMeeting.agendas && audit.openingMeeting.agendas.length > 0 ? (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3 text-sm">Agenda Items</h4>
                    <div className="space-y-2">
                      {audit.openingMeeting.agendas
                        .sort((a, b) => a.order - b.order)
                        .map((agenda, index) => (
                          <div key={agenda.id} className="text-sm">
                            <div className="flex items-start gap-2">
                              <span className="font-medium text-gray-900">{agenda.order}.</span>
                              <div className="flex-1">
                                <span className="text-gray-900">{agenda.agendaText}</span>
                                <span className={`ml-2 ${agenda.discussed ? 'text-green-600' : 'text-gray-500'}`}>
                                  {agenda.discussed ? 'Discussed' : 'Not Discussed'}
                                </span>
                                {agenda.notes && (
                                  <div className="mt-1 text-gray-600 text-xs">
                                    Notes: {agenda.notes}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ) : (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3 text-sm">Agenda Items</h4>
                    <p className="text-gray-500 text-sm italic">No agenda items recorded.</p>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500 text-sm italic">Opening meeting has not been scheduled or recorded yet.</p>
                <p className="text-gray-400 text-xs mt-2">This section will be populated once the opening meeting is conducted.</p>
              </div>
            )}
          </div>
        </div>

        {/* Closing Meeting */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-base">Closing Meeting</h3>
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
            {audit.closingMeeting ? (
              <>
                <div className="mb-6">
                  <h4 className="font-medium text-gray-900 mb-3 text-sm">Attendance</h4>
                  <div className="space-y-2">
                    {audit.closingMeeting.attendances && audit.closingMeeting.attendances.length > 0 ? (
                      audit.closingMeeting.attendances.map((attendance, index) => (
                        <div key={index} className="text-sm">
                          <span className="font-medium text-gray-900">
                            {attendance.user.firstName} {attendance.user.lastName}
                          </span>
                          <span className={`ml-2 ${attendance.present ? 'text-green-600' : 'text-red-600'}`}>
                            {attendance.present ? 'Present' : 'Absent'}
                          </span>
                          {attendance.remarks && (
                            <span className="ml-2 text-gray-500">({attendance.remarks})</span>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500 text-sm italic">No attendance records available.</p>
                    )}
                  </div>
                </div>

                {audit.closingMeeting.agendas && audit.closingMeeting.agendas.length > 0 ? (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3 text-sm">Agenda Items</h4>
                    <div className="space-y-2">
                      {audit.closingMeeting.agendas
                        .sort((a, b) => a.order - b.order)
                        .map((agenda, index) => (
                          <div key={agenda.id} className="text-sm">
                            <div className="flex items-start gap-2">
                              <span className="font-medium text-gray-900">{agenda.order}.</span>
                              <div className="flex-1">
                                <span className="text-gray-900">{agenda.agendaText}</span>
                                <span className={`ml-2 ${agenda.discussed ? 'text-green-600' : 'text-gray-500'}`}>
                                  {agenda.discussed ? 'Discussed' : 'Not Discussed'}
                                </span>
                                {agenda.notes && (
                                  <div className="mt-1 text-gray-600 text-xs">
                                    Notes: {agenda.notes}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                ) : (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-3 text-sm">Agenda Items</h4>
                    <p className="text-gray-500 text-sm italic">No agenda items recorded.</p>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500 text-sm italic">Closing meeting has not been scheduled or recorded yet.</p>
                <p className="text-gray-400 text-xs mt-2">This section will be populated once the closing meeting is conducted.</p>
              </div>
            )}
          </div>
        </div>

        {/* Conclusions and Recommendations */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 print:text-base">Conclusions and Recommendations</h3>
          <div className="border-l-4 border-indigo-600 pl-4">
            <div className="space-y-4 text-sm pr-4">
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