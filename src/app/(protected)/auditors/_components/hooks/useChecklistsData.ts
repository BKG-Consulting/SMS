import { useMemo } from "react";

export function useChecklistsData(checklists: any[] = []) {
  return useMemo(() => {
    if (!Array.isArray(checklists)) return [];
    // Add transformation/filtering logic here as needed
    return checklists;
  }, [checklists]);
}

export default useChecklistsData; 