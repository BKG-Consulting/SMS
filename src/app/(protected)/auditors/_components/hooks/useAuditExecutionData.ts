import { useMemo } from "react";

export function useAuditExecutionData(auditAssignments: any[] = []) {
  return useMemo(() => {
    if (!Array.isArray(auditAssignments)) return [];
    // Add transformation/filtering logic here as needed
    return auditAssignments;
  }, [auditAssignments]);
}

export default useAuditExecutionData; 