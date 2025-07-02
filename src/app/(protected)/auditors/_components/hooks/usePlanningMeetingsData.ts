import { useMemo } from "react";

export function usePlanningMeetingsData(meetings: any[] = []) {
  return useMemo(() => {
    if (!Array.isArray(meetings)) return [];
    // Add transformation/filtering logic here as needed
    return meetings;
  }, [meetings]);
}

export default usePlanningMeetingsData; 