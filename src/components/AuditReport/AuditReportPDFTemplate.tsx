import React from 'react';

interface AuditReportPDFTemplateProps {
  audit: any;
  findings: any[];
  departmentFindings?: any[];
  auditPlan?: any;
  openingMeeting?: any;
  closingMeeting?: any;
  isPartial?: boolean;
  categorizedScopes?: any;
  className?: string;
}

export const AuditReportPDFTemplate: React.FC<AuditReportPDFTemplateProps> = ({
  audit,
  findings,
  departmentFindings,
  auditPlan,
  openingMeeting,
  closingMeeting,
  isPartial = false,
  categorizedScopes,
  className = ''
}) => {
  const formatDate = (date: string | Date) => {
    if (!date) return 'Not specified';
    return new Date(date).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'COMPLIANCE':
        return 'Compliance';
      case 'IMPROVEMENT':
        return 'Improvement';
      case 'NON_CONFORMITY':
        return 'Non-Conformity';
      default:
        return status;
    }
  };

  const resolveParticipantNames = (participants: string[]) => {
    if (!participants || !Array.isArray(participants)) return '';
    
    return participants.map(participant => {
      if (['AUDITORS', 'STAFF', 'AUDITEE_MANAGEMENT', 'PROCESS_OWNER'].includes(participant)) {
        return participant.replace(/_/g, ' ');
      }
      
      if (audit?.teamMembers) {
        const teamMember = audit.teamMembers.find((member: any) => member.user?.id === participant);
        if (teamMember) {
          return `${teamMember.user.firstName} ${teamMember.user.lastName}`;
        }
      }
      
      return participant;
    }).join(', ');
  };

  const getObjectivesFromMeetings = () => {
    if (openingMeeting?.agendas) {
      const objectivesAgenda = openingMeeting.agendas.find((agenda: any) => 
        agenda.agendaText?.toLowerCase().includes('objectives') ||
        agenda.agendaText?.toLowerCase().includes('confirmation of audit objectives')
      );
      if (objectivesAgenda?.notes) {
        return objectivesAgenda.notes.split('.').filter((obj: string) => obj.trim().length > 0);
      }
    }
    return auditPlan?.objectives || [];
  };

  const getCriteriaFromMeetings = () => {
    if (openingMeeting?.agendas) {
      const criteriaAgenda = openingMeeting.agendas.find((agenda: any) => 
        agenda.agendaText?.toLowerCase().includes('criteria') ||
        agenda.agendaText?.toLowerCase().includes('scope & criteria')
      );
      if (criteriaAgenda?.notes) {
        return criteriaAgenda.notes.split(',').filter((crit: string) => crit.trim().length > 0);
      }
    }
    return auditPlan?.criteria || [];
  };

  const getMethodsFromMeetings = () => {
    if (openingMeeting?.agendas) {
      const methodsAgenda = openingMeeting.agendas.find((agenda: any) => 
        agenda.agendaText?.toLowerCase().includes('methods') ||
        agenda.agendaText?.toLowerCase().includes('procedures')
      );
      if (methodsAgenda?.notes) {
        return methodsAgenda.notes.split(',').filter((method: string) => method.trim().length > 0);
      }
    }
    return auditPlan?.methods || [];
  };

  if (!audit) {
    return <div>No audit data available</div>;
  }

  const allScopeItems = audit.scope || [];
  const objectives = getObjectivesFromMeetings();
  const criteria = getCriteriaFromMeetings();
  const methods = getMethodsFromMeetings();

  // Consistent spacing variables
  const sectionSpacing = '24pt';
  const subSectionSpacing = '16pt';
  const itemSpacing = '8pt';
  const tablePadding = '8pt';
  const pagePadding = '1in';

  return (
    <div className={`audit-report-pdf ${className}`} style={{ fontFamily: 'Times New Roman, serif', fontSize: '12pt', lineHeight: '1.5' }}>
      {/* Page 1: Cover Page */}
      <div className="page-break-after" style={{ minHeight: '100vh', padding: pagePadding }}>
        <div className="text-center" style={{ marginTop: '2in' }}>
          
          <h2 style={{ fontSize: '18pt', fontWeight: 'bold', marginBottom: sectionSpacing }}>
            INTERNAL AUDIT REPORT
          </h2>
          <div style={{ fontSize: '14pt', marginBottom: itemSpacing }}>
            {audit.auditProgram?.title || audit.programTitle || audit.title || 'Audit Program'}
          </div>
          <div style={{ fontSize: '12pt', marginBottom: sectionSpacing }}>
            {audit.type ? audit.type.replace(/_/g, ' ') : 'Internal'} Audit
          </div>
          
          <div style={{ fontSize: '12pt', marginBottom: itemSpacing }}>
            <strong>Audit Period:</strong> {audit.auditDateFrom ? formatDate(audit.auditDateFrom) : 'Not specified'} to {audit.auditDateTo ? formatDate(audit.auditDateTo) : 'Not specified'}
          </div>
          
        </div>

        <div style={{ marginTop: sectionSpacing }}>
          <h3 style={{ fontSize: '14pt', fontWeight: 'bold', marginBottom: subSectionSpacing }}>Audit Team</h3>
          <div>
            {audit.teamMembers?.map((member: any, index: number) => (
              <div key={index} style={{ marginBottom: itemSpacing }}>
                <span>
                  {member.user?.firstName || 'Unknown'} {member.user?.lastName || 'User'} - {member.role === 'TEAM_LEADER' ? 'Team Leader' : member.role || 'Member'}
                </span>
              </div>
            ))}
            {(!audit.teamMembers || audit.teamMembers.length === 0) && (
              <p style={{ fontStyle: 'italic', marginBottom: itemSpacing }}>No team members assigned</p>
            )}
          </div>
        </div>

      </div>

      {/* Page 2: Executive Summary */}
      <div className="page-break-after" style={{ minHeight: '100vh', padding: pagePadding }}>
        <h2 style={{ fontSize: '16pt', fontWeight: 'bold', marginBottom: sectionSpacing }}>Executive Summary</h2>
        
        <div style={{ marginBottom: sectionSpacing }}>
          <h3 style={{ fontSize: '14pt', fontWeight: 'bold', marginBottom: subSectionSpacing }}>Audit Overview</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: itemSpacing }}>
            <tbody>
              <tr>
                <td style={{ padding: tablePadding, borderBottom: '1pt solid #000', width: '50%' }}><strong>Audit Type:</strong></td>
                <td style={{ padding: tablePadding, borderBottom: '1pt solid #000' }}>{audit.type ? audit.type.replace(/_/g, ' ') : 'Internal'}</td>
              </tr>
              <tr>
                <td style={{ padding: tablePadding, borderBottom: '1pt solid #000' }}><strong>Audit Period:</strong></td>
                <td style={{ padding: tablePadding, borderBottom: '1pt solid #000' }}>{audit.auditDateFrom ? formatDate(audit.auditDateFrom) : 'Not specified'} - {audit.auditDateTo ? formatDate(audit.auditDateTo) : 'Not specified'}</td>
              </tr>
              <tr>
                <td style={{ padding: tablePadding, borderBottom: '1pt solid #000' }}><strong>Total Findings:</strong></td>
                <td style={{ padding: tablePadding, borderBottom: '1pt solid #000' }}>{findings?.length || 0}</td>
              </tr>
              <tr>
                <td style={{ padding: tablePadding, borderBottom: '1pt solid #000' }}><strong>Departments Audited:</strong></td>
                <td style={{ padding: tablePadding, borderBottom: '1pt solid #000' }}>{allScopeItems?.length || 0}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div style={{ marginBottom: sectionSpacing }}>
          <h3 style={{ fontSize: '14pt', fontWeight: 'bold', marginBottom: subSectionSpacing }}>Findings Summary</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#f0f0f0' }}>
                <th style={{ padding: tablePadding, border: '1pt solid #000', textAlign: 'center' }}>Category</th>
                <th style={{ padding: tablePadding, border: '1pt solid #000', textAlign: 'center' }}>Count</th>
                <th style={{ padding: tablePadding, border: '1pt solid #000', textAlign: 'center' }}>Percentage</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style={{ padding: tablePadding, border: '1pt solid #000' }}>Compliance</td>
                <td style={{ padding: tablePadding, border: '1pt solid #000', textAlign: 'center' }}>{findings?.filter(f => f.category === 'COMPLIANCE').length || 0}</td>
                <td style={{ padding: tablePadding, border: '1pt solid #000', textAlign: 'center' }}>{findings?.length ? Math.round((findings.filter(f => f.category === 'COMPLIANCE').length / findings.length) * 100) : 0}%</td>
              </tr>
              <tr>
                <td style={{ padding: tablePadding, border: '1pt solid #000' }}>Improvement</td>
                <td style={{ padding: tablePadding, border: '1pt solid #000', textAlign: 'center' }}>{findings?.filter(f => f.category === 'IMPROVEMENT').length || 0}</td>
                <td style={{ padding: tablePadding, border: '1pt solid #000', textAlign: 'center' }}>{findings?.length ? Math.round((findings.filter(f => f.category === 'IMPROVEMENT').length / findings.length) * 100) : 0}%</td>
              </tr>
              <tr>
                <td style={{ padding: tablePadding, border: '1pt solid #000' }}>Non-Conformity</td>
                <td style={{ padding: tablePadding, border: '1pt solid #000', textAlign: 'center' }}>{findings?.filter(f => f.category === 'NON_CONFORMITY').length || 0}</td>
                <td style={{ padding: tablePadding, border: '1pt solid #000', textAlign: 'center' }}>{findings?.length ? Math.round((findings.filter(f => f.category === 'NON_CONFORMITY').length / findings.length) * 100) : 0}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Page 3: Audit Plan */}
      {auditPlan && (
        <div className="page-break-after" style={{ minHeight: '100vh', padding: pagePadding }}>
          <h2 style={{ fontSize: '16pt', fontWeight: 'bold', marginBottom: sectionSpacing }}>Audit Plan</h2>
          
          <div style={{ marginBottom: sectionSpacing }}>
            <h3 style={{ fontSize: '14pt', fontWeight: 'bold', marginBottom: subSectionSpacing }}>Objectives</h3>
            {objectives.length > 0 ? (
              <ol style={{ marginLeft: '20pt' }}>
                {objectives.map((objective: string, index: number) => (
                  <li key={index} style={{ marginBottom: itemSpacing }}>
                    {objective.trim()}
                  </li>
                ))}
              </ol>
            ) : (
              <p style={{ fontStyle: 'italic', marginBottom: itemSpacing }}>No objectives specified</p>
            )}
          </div>

          <div style={{ marginBottom: sectionSpacing }}>
            <h3 style={{ fontSize: '14pt', fontWeight: 'bold', marginBottom: subSectionSpacing }}>Scope</h3>
            {auditPlan.scope?.length > 0 ? (
              <ul style={{ marginLeft: '20pt' }}>
                {auditPlan.scope.map((item: string, index: number) => (
                  <li key={index} style={{ marginBottom: itemSpacing }}>{item}</li>
                ))}
              </ul>
            ) : (
              <p style={{ fontStyle: 'italic', marginBottom: itemSpacing }}>No scope items specified</p>
            )}
          </div>

          <div style={{ marginBottom: sectionSpacing }}>
            <h3 style={{ fontSize: '14pt', fontWeight: 'bold', marginBottom: subSectionSpacing }}>Criteria</h3>
            {criteria.length > 0 ? (
              <ul style={{ marginLeft: '20pt' }}>
                {criteria.map((item: string, index: number) => (
                  <li key={index} style={{ marginBottom: itemSpacing }}>
                    {item.trim()}
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ fontStyle: 'italic', marginBottom: itemSpacing }}>No criteria specified</p>
            )}
          </div>

          <div style={{ marginBottom: sectionSpacing }}>
            <h3 style={{ fontSize: '14pt', fontWeight: 'bold', marginBottom: subSectionSpacing }}>Methods</h3>
            {methods.length > 0 ? (
              <ul style={{ marginLeft: '20pt' }}>
                {methods.map((item: string, index: number) => (
                  <li key={index} style={{ marginBottom: itemSpacing }}>
                    {item.trim()}
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ fontStyle: 'italic', marginBottom: itemSpacing }}>No methods specified</p>
            )}
          </div>

          {auditPlan.timetable && auditPlan.timetable.length > 0 && (
            <div style={{ marginBottom: sectionSpacing }}>
              <h3 style={{ fontSize: '14pt', fontWeight: 'bold', marginBottom: subSectionSpacing }}>Timetable</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ backgroundColor: '#f0f0f0' }}>
                    <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Time</th>
                    <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Activity</th>
                    <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Participants</th>
                  </tr>
                </thead>
                <tbody>
                  {auditPlan.timetable.map((item: any, index: number) => (
                    <tr key={index}>
                      <td style={{ padding: tablePadding, border: '1pt solid #000' }}>
                        {item.from || 'N/A'} - {item.to || 'N/A'}
                      </td>
                      <td style={{ padding: tablePadding, border: '1pt solid #000' }}>{item.activity || 'N/A'}</td>
                      <td style={{ padding: tablePadding, border: '1pt solid #000' }}>
                        {resolveParticipantNames(item.participants || []) || 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {auditPlan.notes && (
            <div style={{ marginBottom: sectionSpacing }}>
              <h3 style={{ fontSize: '14pt', fontWeight: 'bold', marginBottom: subSectionSpacing }}>Notes</h3>
              <p style={{ marginBottom: itemSpacing }}>{auditPlan.notes}</p>
            </div>
          )}

          {auditPlan.requirements && (
            <div style={{ marginBottom: sectionSpacing }}>
              <h3 style={{ fontSize: '14pt', fontWeight: 'bold', marginBottom: subSectionSpacing }}>Requirements</h3>
              <p style={{ marginBottom: itemSpacing }}>{auditPlan.requirements}</p>
            </div>
          )}
        </div>
      )}

      {/* Page 4+: Detailed Findings by Department */}
      {departmentFindings && departmentFindings.length > 0 && departmentFindings.map((deptData, deptIndex) => (
        <div key={deptIndex} className="page-break-after" style={{ minHeight: '100vh', padding: pagePadding }}>
          <h2 style={{ fontSize: '16pt', fontWeight: 'bold', marginBottom: sectionSpacing }}>
            Detailed Findings - {deptData.department}
          </h2>
          
          <div style={{ marginBottom: sectionSpacing }}>
            <p style={{ marginBottom: itemSpacing }}><strong>Total Findings:</strong> {deptData.totalFindings}</p>
          </div>

          {deptData.findings && deptData.findings.length > 0 ? (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#f0f0f0' }}>
                  <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Finding</th>
                  <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Category</th>
                  <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Status</th>
                  <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Criteria</th>
                  <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Description</th>
                </tr>
              </thead>
              <tbody>
                {deptData.findings.map((finding: any, findingIndex: number) => (
                  <tr key={findingIndex}>
                    <td style={{ padding: tablePadding, border: '1pt solid #000', verticalAlign: 'top' }}>
                      <strong>{finding.title || 'Untitled Finding'}</strong>
                    </td>
                    <td style={{ padding: tablePadding, border: '1pt solid #000', verticalAlign: 'top' }}>
                      {getStatusText(finding.category)}
                    </td>
                    <td style={{ padding: tablePadding, border: '1pt solid #000', verticalAlign: 'top' }}>
                      {finding.status || 'N/A'}
                    </td>
                    <td style={{ padding: tablePadding, border: '1pt solid #000', verticalAlign: 'top' }}>
                      {finding.criteria || 'N/A'}
                    </td>
                    <td style={{ padding: tablePadding, border: '1pt solid #000', verticalAlign: 'top' }}>
                      {finding.description || 'No description provided'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p style={{ fontStyle: 'italic', marginBottom: itemSpacing }}>No findings for this department</p>
          )}
        </div>
      ))}

      {/* Meetings Section */}
      {(openingMeeting || closingMeeting) && (
        <div className="page-break-after" style={{ minHeight: '100vh', padding: pagePadding }}>
          <h2 style={{ fontSize: '16pt', fontWeight: 'bold', marginBottom: sectionSpacing }}>Meeting Records</h2>
          
          {openingMeeting && (
            <div style={{ marginBottom: sectionSpacing }}>
              <h3 style={{ fontSize: '14pt', fontWeight: 'bold', marginBottom: subSectionSpacing }}>Opening Meeting</h3>
              
              <div style={{ marginBottom: sectionSpacing }}>
                <h4 style={{ fontSize: '12pt', fontWeight: 'bold', marginBottom: subSectionSpacing }}>Attendance:</h4>
                {openingMeeting.attendances && openingMeeting.attendances.length > 0 ? (
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f0f0f0' }}>
                        <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Name</th>
                        <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Email</th>
                        <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Present</th>
                        <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {openingMeeting.attendances.map((attendance: any, index: number) => (
                        <tr key={index}>
                          <td style={{ padding: tablePadding, border: '1pt solid #000' }}>
                            {attendance.user?.firstName || 'Unknown'} {attendance.user?.lastName || 'User'}
                          </td>
                          <td style={{ padding: tablePadding, border: '1pt solid #000' }}>
                            {attendance.user?.email || 'N/A'}
                          </td>
                          <td style={{ padding: tablePadding, border: '1pt solid #000' }}>
                            {attendance.present ? 'Yes' : 'No'}
                          </td>
                          <td style={{ padding: tablePadding, border: '1pt solid #000' }}>
                            {attendance.remarks || 'N/A'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p style={{ fontStyle: 'italic', marginBottom: itemSpacing }}>No attendance records</p>
                )}
              </div>

              <div style={{ marginBottom: sectionSpacing }}>
                <h4 style={{ fontSize: '12pt', fontWeight: 'bold', marginBottom: subSectionSpacing }}>Agenda Items:</h4>
                {openingMeeting.agendas && openingMeeting.agendas.length > 0 ? (
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f0f0f0' }}>
                        <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Order</th>
                        <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Agenda Item</th>
                        <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Discussed</th>
                        <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {openingMeeting.agendas.map((agenda: any, index: number) => (
                        <tr key={index}>
                          <td style={{ padding: tablePadding, border: '1pt solid #000' }}>
                            {agenda.order || index + 1}
                          </td>
                          <td style={{ padding: tablePadding, border: '1pt solid #000' }}>
                            {agenda.agendaText || 'Agenda item'}
                          </td>
                          <td style={{ padding: tablePadding, border: '1pt solid #000' }}>
                            {agenda.discussed ? 'Yes' : 'No'}
                          </td>
                          <td style={{ padding: tablePadding, border: '1pt solid #000' }}>
                            {agenda.notes || 'N/A'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p style={{ fontStyle: 'italic', marginBottom: itemSpacing }}>No agenda items</p>
                )}
              </div>
            </div>
          )}

          {closingMeeting && (
            <div style={{ marginBottom: sectionSpacing }}>
              <h3 style={{ fontSize: '14pt', fontWeight: 'bold', marginBottom: subSectionSpacing }}>Closing Meeting</h3>
              
              <div style={{ marginBottom: sectionSpacing }}>
                <h4 style={{ fontSize: '12pt', fontWeight: 'bold', marginBottom: subSectionSpacing }}>Attendance:</h4>
                {closingMeeting.attendances && closingMeeting.attendances.length > 0 ? (
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f0f0f0' }}>
                        <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Name</th>
                        <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Email</th>
                        <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Present</th>
                        <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {closingMeeting.attendances.map((attendance: any, index: number) => (
                        <tr key={index}>
                          <td style={{ padding: tablePadding, border: '1pt solid #000' }}>
                            {attendance.user?.firstName || 'Unknown'} {attendance.user?.lastName || 'User'}
                          </td>
                          <td style={{ padding: tablePadding, border: '1pt solid #000' }}>
                            {attendance.user?.email || 'N/A'}
                          </td>
                          <td style={{ padding: tablePadding, border: '1pt solid #000' }}>
                            {attendance.present ? 'Yes' : 'No'}
                          </td>
                          <td style={{ padding: tablePadding, border: '1pt solid #000' }}>
                            {attendance.remarks || 'N/A'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p style={{ fontStyle: 'italic', marginBottom: itemSpacing }}>No attendance records</p>
                )}
              </div>

              <div style={{ marginBottom: sectionSpacing }}>
                <h4 style={{ fontSize: '12pt', fontWeight: 'bold', marginBottom: subSectionSpacing }}>Agenda Items:</h4>
                {closingMeeting.agendas && closingMeeting.agendas.length > 0 ? (
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ backgroundColor: '#f0f0f0' }}>
                        <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Order</th>
                        <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Agenda Item</th>
                        <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Discussed</th>
                        <th style={{ padding: tablePadding, border: '1pt solid #000' }}>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {closingMeeting.agendas.map((agenda: any, index: number) => (
                        <tr key={index}>
                          <td style={{ padding: tablePadding, border: '1pt solid #000' }}>
                            {agenda.order || index + 1}
                          </td>
                          <td style={{ padding: tablePadding, border: '1pt solid #000' }}>
                            {agenda.agendaText || 'Agenda item'}
                          </td>
                          <td style={{ padding: tablePadding, border: '1pt solid #000' }}>
                            {agenda.discussed ? 'Yes' : 'No'}
                          </td>
                          <td style={{ padding: tablePadding, border: '1pt solid #000' }}>
                            {agenda.notes || 'N/A'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p style={{ fontStyle: 'italic', marginBottom: itemSpacing }}>No agenda items</p>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Final Page: Conclusion */}
      <div style={{ minHeight: '100vh', padding: pagePadding }}>
        <h2 style={{ fontSize: '16pt', fontWeight: 'bold', marginBottom: sectionSpacing }}>Conclusion</h2>
        
        <div style={{ marginBottom: sectionSpacing }}>
          <p style={{ textAlign: 'justify', marginBottom: itemSpacing }}>
            This audit report presents the findings and observations from the {audit.type ? audit.type.replace(/_/g, ' ') : 'Internal'} audit 
            conducted from {audit.auditDateFrom ? formatDate(audit.auditDateFrom) : 'the specified period'} to {audit.auditDateTo ? formatDate(audit.auditDateTo) : 'the specified period'}.
          </p>
          
          <p style={{ textAlign: 'justify', marginBottom: itemSpacing }}>
            A total of {findings?.length || 0} findings were identified across {allScopeItems?.length || 0} departments, 
            with {findings?.filter(f => f.category === 'COMPLIANCE').length || 0} compliance findings, 
            {findings?.filter(f => f.category === 'IMPROVEMENT').length || 0} improvement opportunities, and 
            {findings?.filter(f => f.category === 'NON_CONFORMITY').length || 0} non-conformities.
          </p>
          
          <p style={{ textAlign: 'justify', marginBottom: itemSpacing }}>
            The audit team recommends that management review these findings and implement appropriate corrective actions 
            to address the identified issues and improve the organization's processes and controls.
          </p>
        </div>

        <div style={{ marginTop: sectionSpacing }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <div style={{ textAlign: 'center', width: '45%' }}>
              <div style={{ borderTop: '1pt solid #000', paddingTop: '10pt', marginBottom: sectionSpacing }}>
                <p><strong>Team Leader Signature</strong></p>
              </div>
              <p>Date: _________________</p>
            </div>
            <div style={{ textAlign: 'center', width: '45%' }}>
              <div style={{ borderTop: '1pt solid #000', paddingTop: '10pt', marginBottom: sectionSpacing }}>
                <p><strong>Management Representative</strong></p>
              </div>
              <p>Date: _________________</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};