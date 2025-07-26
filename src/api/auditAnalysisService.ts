import { buildApiUrl } from "../config/api";

// Enhanced interfaces for audit analysis with actual workflow tracking
export interface WorkflowStatus {
  correctionRequirement?: {
    status: string;
    completedAt?: string;
  };
  proposedAction?: {
    status: string;
    completedAt?: string;
  };
  appropriatenessReview?: {
    response: 'YES' | 'NO';
    status: string;
    completedAt?: string;
  };
  followUpAction?: {
    action: 'ACTION_FULLY_COMPLETED' | 'ACTION_PARTIALLY_COMPLETED' | 'NO_ACTION_TAKEN';
    status: 'OPEN' | 'CLOSED';
    completedAt?: string;
  };
  actionEffectiveness?: {
    response: 'YES' | 'NO';
    status: 'OPEN' | 'CLOSED';
    completedAt?: string;
  };
}

export interface CorrectiveActionData {
  id: string;
  nonConformityId: string;
  status: string;
  workflow: WorkflowStatus;
  isCompleted: boolean;
}

export interface PreventiveActionData {
  id: string;
  improvementOpportunityId: string;
  status: string;
  workflow: WorkflowStatus;
  isCompleted: boolean;
}

export interface FindingWithWorkflows {
  id: string;
  title: string;
  department: string;
  category: 'COMPLIANCE' | 'IMPROVEMENT' | 'NON_CONFORMITY';
  status: string;
  correctiveActions?: CorrectiveActionData[];
  preventiveActions?: PreventiveActionData[];
}

export interface DetailedFindingAnalysis {
  category: 'COMPLIANCE' | 'IMPROVEMENT' | 'NON_CONFORMITY';
  count: number;
  percentage: number;
  closed: number;
  pending: number;
  findings: FindingWithWorkflows[];
}

export interface ComprehensiveAnalysisData {
  auditId: string;
  auditTitle: string;
  auditType: string;
  departmentId?: string;
  departmentName?: string;
  analysisData: DetailedFindingAnalysis[];
  totalFindings: number;
  completionPercentage: number;
  generatedAt: string;
  analyzedBy: string;
  remarks?: string;
  isCompleted: boolean;
}

/**
 * Fetch detailed findings with their actual workflow completion status
 */
// Get detailed findings for a specific audit and department
export const getDetailedFindings = async (auditId: string, departmentId?: string): Promise<FindingWithWorkflows[]> => {
  const url = departmentId 
    ? `/api/audit-analysis/${auditId}/detailed-findings?departmentId=${encodeURIComponent(departmentId)}`
    : `/api/audit-analysis/${auditId}/detailed-findings`;
  
  const res = await fetch(buildApiUrl(url), {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${localStorage.getItem('token')}`
    }
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch detailed findings: ${res.statusText}`);
  }

  const data = await res.json();
  return data.findings || [];
};

/**
 * Generate comprehensive audit analysis with actual workflow completion tracking
 */
export async function generateComprehensiveAuditAnalysis(auditId: string, token: string, departmentId?: string): Promise<ComprehensiveAnalysisData> {
  try {
    // Fetch detailed findings with workflow status
    const findings = await getDetailedFindings(auditId, departmentId);
    
    // Process findings by category
    const categories = ['COMPLIANCE', 'IMPROVEMENT', 'NON_CONFORMITY'] as const;
    const analysisData: DetailedFindingAnalysis[] = [];
    
    let totalCompleted = 0;
    let totalWorkflows = 0;
    
    categories.forEach(category => {
      const categoryFindings: FindingWithWorkflows[] = findings.filter((f: any) => f.category === category);
      let closed = 0;
      let pending = 0;
      
      categoryFindings.forEach((finding: any) => {
        if (category === 'COMPLIANCE') {
          // Compliance findings don't have workflows - they are inherently "closed"
          closed++;
        } else if (category === 'NON_CONFORMITY') {
          // Check corrective action completion
          const hasCompletedCA = finding.correctiveActions?.some((ca: any) => ca.isCompleted) || false;
          if (hasCompletedCA) {
            closed++;
            totalCompleted++;
          } else {
            pending++;
          }
          totalWorkflows++;
        } else if (category === 'IMPROVEMENT') {
          // Check preventive action completion
          const hasCompletedPA = finding.preventiveActions?.some((pa: any) => pa.isCompleted) || false;
          if (hasCompletedPA) {
            closed++;
            totalCompleted++;
          } else {
            pending++;
          }
          totalWorkflows++;
        }
      });
      
      const count = categoryFindings.length;
      const percentage = findings.length > 0 ? (count / findings.length) * 100 : 0;
      
      analysisData.push({
        category,
        count,
        percentage,
        closed,
        pending,
        findings: categoryFindings
      });
    });
    
    const completionPercentage = totalWorkflows > 0 ? (totalCompleted / totalWorkflows) * 100 : 100;
    
    return {
      auditId,
      auditTitle: `Audit ${auditId}`, // This would come from audit data
      auditType: 'Internal Audit', // This would come from audit data  
      departmentId,
      departmentName: departmentId, // This would be resolved from department data
      analysisData,
      totalFindings: findings.length,
      completionPercentage,
      generatedAt: new Date().toISOString(),
      analyzedBy: 'Current User', // This would come from user context
      isCompleted: false
    };
  } catch (error) {
    console.error('Error generating comprehensive audit analysis:', error);
    throw error;
  }
}

/**
 * Save comprehensive audit analysis with remarks and completion status
 */
export async function saveComprehensiveAnalysis(analysis: ComprehensiveAnalysisData, token: string) {
  const res = await fetch(buildApiUrl('/api/audit-analysis/comprehensive'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(analysis),
  });
  
  if (!res.ok) {
    throw new Error((await res.json()).message || 'Failed to save comprehensive audit analysis');
  }
  
  return res.json();
}

/**
 * Get saved comprehensive audit analysis
 */
export async function getComprehensiveAnalysis(auditId: string, token: string, departmentId?: string): Promise<ComprehensiveAnalysisData> {
  const params = new URLSearchParams({ auditId });
  if (departmentId) {
    params.append('departmentId', departmentId);
  }
  
  const res = await fetch(buildApiUrl(`/api/audit-analysis/comprehensive?${params.toString()}`), {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });
  
  if (!res.ok) {
    if (res.status === 404) {
      // No saved analysis found, generate new one
      return generateComprehensiveAuditAnalysis(auditId, token, departmentId);
    }
    throw new Error((await res.json()).message || 'Failed to fetch comprehensive audit analysis');
  }
  
  return res.json() as Promise<ComprehensiveAnalysisData>;
}

// Legacy audit analysis function (for backward compatibility)
export async function saveAuditAnalysis(
  auditId: string,
  department: string | null,
  metrics: any[],
  remarks: string,
  finished: boolean,
  token: string
) {
  const res = await fetch(buildApiUrl("/api/audit-analysis"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ auditId, department, metrics, remarks, finished }),
  });
  if (!res.ok) throw new Error((await res.json()).message || "Failed to save audit analysis");
  return res.json();
}

// New comprehensive audit analysis function
export async function saveComprehensiveAuditAnalysis(analysisData: {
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
}) {
  try {
    const res = await fetch(buildApiUrl("/api/audit-analysis/comprehensive"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${localStorage.getItem('token')}`
      },
      body: JSON.stringify(analysisData),
    });
    
    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.message || "Failed to save comprehensive audit analysis");
    }
    
    return {
      success: true,
      data: await res.json()
    };
  } catch (error) {
    console.error('Error saving comprehensive audit analysis:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    };
  }
}

// Legacy function for backward compatibility
export async function getAuditAnalysis(
  auditId: string,
  department: string | null,
  token: string
) {
  const params = new URLSearchParams();
  params.set("auditId", auditId);
  if (department) params.set("department", department);
  const res = await fetch(buildApiUrl(`/api/audit-analysis?${params.toString()}`), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || "Failed to fetch audit analysis");
  return res.json();
}

// New comprehensive audit analysis getter
export async function getComprehensiveAuditAnalysis(
  auditId: string,
  findingId: string,
  departmentId?: string
) {
  try {
    const params = new URLSearchParams();
    params.set("auditId", auditId);
    params.set("findingId", findingId);
    if (departmentId) params.set("departmentId", departmentId);
    
    const res = await fetch(buildApiUrl(`/api/audit-analysis/comprehensive?${params.toString()}`), {
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${localStorage.getItem('token')}`
      },
    });
    
    if (!res.ok) {
      // Return null if not found, instead of throwing error
      if (res.status === 404) {
        return null;
      }
      const errorData = await res.json();
      throw new Error(errorData.message || "Failed to fetch comprehensive audit analysis");
    }
    
    return await res.json();
  } catch (error) {
    console.error('Error fetching comprehensive audit analysis:', error);
    // Return null for not found, re-throw other errors
    if (error instanceof Error && error.message.includes('404')) {
      return null;
    }
    throw error;
  }
} 