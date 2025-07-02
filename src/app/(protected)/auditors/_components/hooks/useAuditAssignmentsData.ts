import { useMemo } from "react";

export function useAuditAssignmentsData(assignments: any[] = []) {
  return useMemo(() => {
    if (!Array.isArray(assignments)) return [];
    // Add transformation/filtering logic here as needed
    return assignments;
  }, [assignments]);
} 