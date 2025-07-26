import { buildApiUrl } from "../config/api";
import { ComprehensiveAnalysisData } from "./auditAnalysisService";

/**
 * Send audit analysis completion notification to all users in the system
 */
export async function sendAuditAnalysisCompletionNotification(
  auditId: string,
  departmentId: string | null,
  analysisData: ComprehensiveAnalysisData
): Promise<void> {
  try {
    // Generate navigation link for the analysis
    const analysisLink = departmentId 
      ? `/analysis/view/${auditId}/${departmentId}`
      : `/analysis/view/${auditId}`;

    // Prepare notification data
    const notificationData = {
      title: departmentId 
        ? `${analysisData.departmentName} Audit Analysis Completed`
        : `Audit Analysis Completed`,
      message: departmentId 
        ? `The audit analysis for ${analysisData.departmentName} in ${analysisData.auditTitle} has been completed by ${analysisData.analyzedBy}. View the comprehensive statistical analysis and team leader remarks.`
        : `The comprehensive audit analysis for ${analysisData.auditTitle} has been completed by ${analysisData.analyzedBy}. View the complete statistical breakdown and analysis.`,
      type: 'AUDIT_ANALYSIS_COMPLETED',
      priority: 'HIGH',
      auditId: auditId,
      departmentId: departmentId,
      actionUrl: analysisLink,
      actionText: 'View Analysis',
      metadata: {
        auditTitle: analysisData.auditTitle,
        departmentName: analysisData.departmentName,
        analyzedBy: analysisData.analyzedBy,
        totalFindings: analysisData.totalFindings,
        completionPercentage: analysisData.completionPercentage,
        analysisBreakdown: analysisData.analysisData.map(item => ({
          category: item.category,
          count: item.count,
          percentage: item.percentage
        })),
        viewUrl: analysisLink
      }
    };

    // Send notification to all users (similar to general audit notifications)
    const response = await fetch(buildApiUrl('/api/notifications/broadcast'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(notificationData),
    });

    if (!response.ok) {
      throw new Error('Failed to send audit analysis completion notification');
    }

    // Also send real-time socket notification for immediate updates
    if (typeof window !== 'undefined' && (window as any).socket) {
      (window as any).socket.emit('audit_analysis_completed', {
        auditId,
        departmentId,
        analysisData: {
          auditTitle: analysisData.auditTitle,
          departmentName: analysisData.departmentName,
          analyzedBy: analysisData.analyzedBy,
          totalFindings: analysisData.totalFindings
        },
        actionUrl: analysisLink
      });
    }

    // Log successful notification
    console.log('Audit analysis completion notification sent successfully', {
      auditId,
      departmentId,
      analyzedBy: analysisData.analyzedBy,
      viewUrl: analysisLink
    });

  } catch (error) {
    console.error('Error sending audit analysis completion notification:', error);
    throw error;
  }
}

/**
 * Get audit analysis completion details for viewing
 */
export async function getAuditAnalysisForViewing(auditId: string, departmentId?: string, token?: string) {
  const url = departmentId 
    ? `/api/audit-analysis/${auditId}/view?departmentId=${encodeURIComponent(departmentId)}`
    : `/api/audit-analysis/${auditId}/view`;
    
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
    
  const res = await fetch(buildApiUrl(url), {
    headers,
  });
  
  if (!res.ok) {
    throw new Error((await res.json()).message || 'Failed to fetch audit analysis for viewing');
  }
  
  return res.json();
}

/**
 * Get public audit analysis (for general viewing by all users)
 */
export async function getPublicAuditAnalysis(auditId: string, departmentId?: string): Promise<ComprehensiveAnalysisData> {
  return getAuditAnalysisForViewing(auditId, departmentId);
}
