import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import React from "react";

interface AttendanceSectionProps {
  teamMembers: any[];
  localAttendance: Record<string, boolean>;
  canEdit: boolean;
  loading?: boolean;
  onToggleAttendance: (userId: string, present: boolean) => void;
}

const AttendanceSection: React.FC<AttendanceSectionProps> = ({
  teamMembers,
  localAttendance,
  canEdit,
  loading = false,
  onToggleAttendance,
}) => {
  const presentCount = Object.values(localAttendance).filter(Boolean).length;
  const totalCount = teamMembers.length;

  if (loading) {
    return (
      <div className="space-y-2">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-10 w-full rounded" />
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm text-gray-600">
        <span>
          Present: <span className="font-semibold">{presentCount}</span> / {totalCount}
        </span>
      </div>
      {teamMembers.length === 0 ? (
        <div className="text-gray-400 italic">No team members assigned.</div>
      ) : (
        <ul className="space-y-2">
          {teamMembers.map((tm) => (
            <li
              key={tm.user.id}
              className="flex items-center gap-4 p-2 rounded border hover:bg-gray-50 transition"
            >
              <Avatar className="w-8 h-8">
                <AvatarFallback>
                  {tm.user.firstName?.[0]}
                  {tm.user.lastName?.[0]}
                </AvatarFallback>
              </Avatar>
              <span className="flex-1">
                {tm.user.firstName} {tm.user.lastName}
              </span>
              <Badge variant={localAttendance[tm.user.id] ? "default" : "destructive"}>
                {localAttendance[tm.user.id] ? "Present" : "Absent"}
              </Badge>
              {canEdit && (
                <Switch
                  checked={!!localAttendance[tm.user.id]}
                  onCheckedChange={(checked: boolean) => onToggleAttendance(tm.user.id, checked)}
                  aria-label={`Mark ${tm.user.firstName} ${tm.user.lastName} as present`}
                  className="ml-2"
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AttendanceSection; 