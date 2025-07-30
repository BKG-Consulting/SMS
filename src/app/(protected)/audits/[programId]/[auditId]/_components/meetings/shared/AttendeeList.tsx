import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, CheckCircle2, Square } from "lucide-react";
import { AttendeeData } from "../types";

interface AttendeeListProps {
  attendees: AttendeeData[];
  onToggleAttendance: (attendeeId: string) => void;
  meetingSaved: boolean;
}

export const AttendeeList = ({
  attendees,
  onToggleAttendance,
  meetingSaved
}: AttendeeListProps) => {
  return (
    <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2">
          <div className="bg-blue-100 dark:bg-blue-900/30 p-2 rounded-lg">
            <Users className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          </div>
          Attendance
          <Badge variant="secondary" className="ml-auto">
            {attendees.filter(a => a.isPresent).length} / {attendees.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {attendees.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-slate-400 text-center py-4">
            No attendees loaded
          </p>
        ) : (
          attendees.map((attendee) => (
            <div 
              key={attendee.id}
              className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                meetingSaved ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'
              } ${
                attendee.isPresent
                  ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                  : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              onClick={() => onToggleAttendance(attendee.id)}
            >
              <div className="flex items-center gap-3">
                <div className={`p-1 rounded ${attendee.isPresent ? 'bg-green-600' : 'bg-slate-400'}`}>
                  {attendee.isPresent ? (
                    <CheckCircle2 className="h-4 w-4 text-white" />
                  ) : (
                    <Square className="h-4 w-4 text-white" />
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {attendee.firstName} {attendee.lastName}
                    </p>
                    <Badge 
                      variant="outline"
                      className={
                        attendee.role === 'MR' || attendee.role === 'PRINCIPAL' 
                          ? "border-purple-200 text-purple-700 bg-purple-50" 
                          : attendee.role === 'HOD'
                          ? "border-blue-200 text-blue-700 bg-blue-50"
                          : attendee.role === 'AUDITOR'
                          ? "border-[#00A79D] text-[#00A79D] bg-[#00A79D]/10"
                          : "border-slate-200 text-slate-700 bg-slate-50"
                      }
                    >
                      {attendee.role}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {attendee.email}
                  </p>
                </div>
              </div>
              <Badge 
                variant={attendee.isPresent ? "default" : "secondary"}
                className={attendee.isPresent ? "bg-green-600 text-white" : ""}
              >
                {attendee.isPresent ? "Present" : "Absent"}
              </Badge>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}; 