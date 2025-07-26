import { buildApiUrl } from "../config/api";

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
    const res = await fetch(buildApiUrl("/api/comprehensive-audit-analysis"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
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
    
    const res = await fetch(buildApiUrl(`/api/comprehensive-audit-analysis?${params.toString()}`), {
      headers: {
        "Content-Type": "application/json",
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