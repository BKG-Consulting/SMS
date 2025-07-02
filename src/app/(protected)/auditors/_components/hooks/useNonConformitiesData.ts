import { useMemo } from "react";

export function useNonConformitiesData(nonConformities: any[] = []) {
  return useMemo(() => {
    if (!Array.isArray(nonConformities)) return [];
    // Add transformation/filtering logic here as needed
    return nonConformities;
  }, [nonConformities]);
}

export default useNonConformitiesData; 