import { buildApiUrl } from "../config/api";
import { Document } from "@/store/documentsStore";

export interface AuditReportStats {
  totalFindings: number;
  byCategory: {
    positives: number;
    improvements: number;
    nonConformities: number;
  };
  byDepartment: Record<string, {
    total: number;
    positives: number;
    improvements: number;
    nonConformities: number;
  }>;
}

export interface AuditReportDocument {
  id: string;
  title: string;
  description?: string;
  type: string;
  status: string;
  tenantId: string;
  ownerId: string;
  currentVersionId?: string | null;
  createdAt: string;
  updatedAt: string;
  currentVersion?: {
    id: string;
    documentId: string;
    version: number;
    fileUrl: string;
    createdById: string;
    createdAt: string;
  };
  owner?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface AuditReport {
  id: string;
  auditId: string;
  auditTitle: string;
  auditNo: string;
  status: string;
  generatedAt: string;
  generatedBy: string;
  stats: AuditReportStats;
  document?: AuditReportDocument;
}

export interface CategorizationStatus {
  audit: {
    id: string;
    auditNo: number;
    type: string;
    scope: string[];
    title: string;
    organization: string;
  };
  categorizationStatus: {
    categorized: string[];
    total: number;
    isComplete: boolean;
  };
  canGeneratePartial: boolean;
  canGenerateFull: boolean;
}

export async function generateAuditReport(auditId: string, token: string): Promise<{ message: string; document: AuditReportDocument }> {
  if (!token) throw new Error("No access token provided");
  const res = await fetch(buildApiUrl(`/api/audit-reports/${auditId}`), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to generate audit report');
  return res.json();
}

export async function getCategorizationStatus(auditId: string, token: string): Promise<{ message: string } & CategorizationStatus> {
  if (!token) throw new Error("No access token provided");
  const res = await fetch(buildApiUrl(`/api/audit-reports/${auditId}/categorization-status`), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch categorization status');
  return res.json();
}

export async function generatePartialReport(auditId: string, scopes: string[], token: string): Promise<{ message: string; document: AuditReportDocument }> {
  if (!token) throw new Error("No access token provided");
  if (!scopes || scopes.length === 0) throw new Error("Scopes array is required for partial report generation");
  
  const res = await fetch(buildApiUrl(`/api/audit-reports/${auditId}/partial`), {
    method: 'POST',
    headers: { 
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ scopes })
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to generate partial audit report');
  return res.json();
}

export async function getAuditReportStats(auditId: string, token: string): Promise<{ message: string; stats: AuditReportStats }> {
  if (!token) throw new Error("No access token provided");
  const res = await fetch(buildApiUrl(`/api/audit-reports/${auditId}/stats`), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch audit report statistics');
  return res.json();
}

// Fetch all audit reports for the current tenant
export async function getAllAuditReports(token: string): Promise<{ message: string; reports: AuditReport[] }> {
  if (!token) throw new Error("No access token provided");
  const res = await fetch(buildApiUrl('/api/audit-reports'), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error((await res.json()).message || 'Failed to fetch audit reports');
  return res.json();
}

// Concise and robust: Check if an audit report document exists for a given audit
export async function fetchAuditReportDocument(auditId: string, auditTitle: string, auditNo: number, token: string): Promise<AuditReportDocument | null> {
  if (!token) throw new Error("No access token provided");
  // The backend document title format: `Audit Report - ${auditTitle} (Audit #${auditNo})`
  const title = `Audit Report - ${auditTitle} (Audit #${auditNo})`;
  const params = new URLSearchParams({ title, type: 'AUDIT_REPORT' });
  const res = await fetch(buildApiUrl(`/api/documents/search?${params.toString()}`), {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  const data = await res.json();
  // Assume backend returns { documents: Document[] }
  if (data.documents && data.documents.length > 0) {
    return data.documents[0];
  }
  return null;
} 