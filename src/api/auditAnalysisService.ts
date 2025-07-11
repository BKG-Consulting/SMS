import { buildApiUrl } from "../config/api";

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