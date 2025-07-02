import { useMemo } from "react";

export function useCorrectiveActionsData(actions: any[] = []) {
  return useMemo(() => {
    if (!Array.isArray(actions)) return [];
    // Add transformation/filtering logic here as needed
    return actions;
  }, [actions]);
}

export default useCorrectiveActionsData; 