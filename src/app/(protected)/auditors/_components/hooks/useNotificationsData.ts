import { useMemo } from "react";

export function useNotificationsData(notifications: any[] = []) {
  return useMemo(() => {
    if (!Array.isArray(notifications)) return [];
    // Add transformation/filtering logic here as needed
    return notifications;
  }, [notifications]);
}

export default useNotificationsData; 