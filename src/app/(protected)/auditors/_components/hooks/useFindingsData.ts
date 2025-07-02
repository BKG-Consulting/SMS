import { useMemo } from "react";

export function useFindingsData(findings: any[] = []) {
  return useMemo(() => {
    if (!Array.isArray(findings)) return [];
    // Add transformation/filtering logic here as needed
    return findings;
  }, [findings]);
}

export default useFindingsData; 