"use client";

import { Users, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";

function getInitials(name: any) {
  if (!name) return "?";
  const parts = name.split(" ");
  if (parts.length === 1) return parts[0][0];
  return parts[0][0] + parts[1][0];
}

function AuditTeam({ team }: any) {
  const teamLeader = team?.find((tm: any) => tm.role === "TEAM_LEADER");
  const teamMembers = team?.filter((tm: any) => tm.role === "TEAM_MEMBER") || [];
  return (
    <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100 mb-8">
      <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center gap-2">
        <Users className="h-6 w-6 text-indigo-600" /> Audit Team
      </h2>
      <div className="flex flex-wrap gap-6">
        <div className="flex flex-col items-center min-w-[160px]">
          <div className="bg-indigo-100 rounded-full w-14 h-14 flex items-center justify-center text-2xl font-bold text-indigo-700 mb-2">
            {teamLeader ? getInitials(`${teamLeader.user?.firstName ?? ""} ${teamLeader.user?.lastName ?? ""}`) : <User className="h-8 w-8 text-indigo-400" />}
          </div>
          <div className="font-semibold text-indigo-800">{teamLeader?.user?.firstName ?? ""} {teamLeader?.user?.lastName ?? ""}</div>
          <div className="text-xs text-gray-500">{teamLeader?.user?.email ?? "N/A"}</div>
          <Badge className="mt-2 bg-indigo-50 text-indigo-700">Team Leader</Badge>
        </div>
        <div className="flex-1 flex flex-wrap gap-6">
          {teamMembers.length > 0 ? teamMembers.map((tm: any) => (
            <div key={tm.user?.id} className="flex flex-col items-center min-w-[120px]">
              <div className="bg-gray-100 rounded-full w-12 h-12 flex items-center justify-center text-lg font-bold text-gray-600 mb-2">
                {getInitials(`${tm.user?.firstName ?? ""} ${tm.user?.lastName ?? ""}`)}
              </div>
              <div className="font-medium text-gray-800 text-sm">{tm.user?.firstName ?? ""} {tm.user?.lastName ?? ""}</div>
              <div className="text-xs text-gray-500">{tm.user?.email ?? "N/A"}</div>
              <Badge className="mt-2 bg-gray-50 text-gray-600">Team Member</Badge>
            </div>
          )) : (
            <div className="text-gray-400 italic flex items-center h-full">No team members assigned</div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AuditTeam; 