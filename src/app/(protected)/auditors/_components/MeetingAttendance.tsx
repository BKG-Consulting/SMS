"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  Calendar, 
  Users, 
  Play, 
  CheckCircle,
  Clock,
  Building2,
  Loader2
} from "lucide-react";
import { toast } from "sonner";

interface MeetingAttendanceProps {
  meeting: {
    id: string;
    scheduledAt: string;
    notes?: string;
    audit: {
      auditNo: string;
      auditProgram: {
        title: string;
      };
    };
    createdBy: {
      firstName: string;
      lastName: string;
    };
    attendances?: Array<{
      id: string;
      present: boolean;
      remarks?: string;
      user: {
        firstName: string;
        lastName: string;
      };
    }>;
  };
  userRole: 'TEAM_LEADER' | 'TEAM_MEMBER';
  accessToken: string;
  onAttendanceUpdated?: () => void;
}

export default function MeetingAttendance({ 
  meeting, 
  userRole, 
  accessToken, 
  onAttendanceUpdated 
}: MeetingAttendanceProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [attendanceForm, setAttendanceForm] = useState({
    present: true,
    remarks: ""
  });

  const handleStartMeeting = async () => {
    setIsLoading(true);
    try {
      // TODO: Implement start meeting logic
      toast.success("Meeting started successfully!");
      setIsModalOpen(false);
      onAttendanceUpdated?.();
    } catch (error: any) {
      toast.error(error.message || "Failed to start meeting");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAttendMeeting = async () => {
    if (!attendanceForm.present && !attendanceForm.remarks.trim()) {
      toast.error("Please provide remarks if you cannot attend");
      return;
    }
    
    setIsLoading(true);
    try {
      // TODO: Implement attendance recording logic
      const action = attendanceForm.present ? "attending" : "declining";
      toast.success(`Meeting attendance recorded: ${action}`);
      setIsModalOpen(false);
      onAttendanceUpdated?.();
    } catch (error: any) {
      toast.error(error.message || "Failed to record attendance");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const meetingDate = new Date(meeting.scheduledAt);
  const isUpcoming = meetingDate > new Date();
  const isTeamLeader = userRole === 'TEAM_LEADER';

  return (
    <>
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Planning Meeting
              </CardTitle>
              <p className="text-sm text-gray-500">
                Audit: {meeting.audit.auditNo} - {meeting.audit.auditProgram.title}
              </p>
            </div>
            <Badge 
              variant={isUpcoming ? "outline" : "secondary"}
              className={isUpcoming ? "text-green-600 border-green-300" : "text-gray-600"}
            >
              {isUpcoming ? "Upcoming" : "Past"}
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {/* Meeting Details */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                <span>{meetingDate.toLocaleDateString()} at {meetingDate.toLocaleTimeString()}</span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                <span>Organized by: {meeting.createdBy.firstName} {meeting.createdBy.lastName}</span>
              </div>
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                <span>Attendees: {meeting.attendances?.length || 0}</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                <span>Present: {meeting.attendances?.filter(a => a.present).length || 0}</span>
              </div>
            </div>

            {/* Meeting Notes */}
            {meeting.notes && (
              <div className="bg-gray-50 p-3 rounded-md">
                <Label className="text-xs font-medium text-gray-700">Meeting Notes</Label>
                <p className="text-sm text-gray-600 mt-1">{meeting.notes}</p>
              </div>
            )}

            {/* Action Button */}
            <Button
              onClick={() => setIsModalOpen(true)}
              className="w-full"
              variant={isTeamLeader ? "default" : "outline"}
              disabled={!isUpcoming}
            >
              {isTeamLeader ? (
                <>
                  <Play className="mr-2 h-4 w-4" />
                  Start Meeting
                </>
              ) : (
                <>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Attend Meeting
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Attendance Modal */}
      <Dialog open={isModalOpen} onOpenChange={handleCloseModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {isTeamLeader ? (
                <>
                  <Play className="h-5 w-5" />
                  Start Meeting
                </>
              ) : (
                <>
                  <CheckCircle className="h-5 w-5" />
                  Meeting Attendance
                </>
              )}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Meeting Info */}
            <div className="bg-blue-50 p-3 rounded-md">
              <p className="text-sm font-medium text-blue-900">
                {meeting.audit.auditNo} - {meeting.audit.auditProgram.title}
              </p>
              <p className="text-xs text-blue-700">
                {meetingDate.toLocaleDateString()} at {meetingDate.toLocaleTimeString()}
              </p>
            </div>

            {!isTeamLeader && (
              <>
                {/* Attendance Status */}
                <div>
                  <Label className="flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    Can you attend this meeting?
                  </Label>
                  <div className="flex gap-2 mt-2">
                    <Button
                      variant={attendanceForm.present ? "default" : "outline"}
                      size="sm"
                      onClick={() => setAttendanceForm(prev => ({ ...prev, present: true }))}
                    >
                      Yes, I'll attend
                    </Button>
                    <Button
                      variant={!attendanceForm.present ? "default" : "outline"}
                      size="sm"
                      onClick={() => setAttendanceForm(prev => ({ ...prev, present: false }))}
                    >
                      No, I cannot attend
                    </Button>
                  </div>
                </div>

                {/* Remarks */}
                <div>
                  <Label htmlFor="remarks" className="flex items-center gap-2">
                    <Building2 className="h-4 w-4" />
                    Remarks {!attendanceForm.present && "(Required)"}
                  </Label>
                  <Textarea
                    id="remarks"
                    placeholder={attendanceForm.present 
                      ? "Any additional notes or agenda items you'd like to discuss..."
                      : "Please provide a reason for not attending..."
                    }
                    value={attendanceForm.remarks}
                    onChange={(e) => setAttendanceForm(prev => ({ ...prev, remarks: e.target.value }))}
                    className="min-h-[80px]"
                  />
                </div>
              </>
            )}

            {isTeamLeader && (
              <div className="text-center py-4">
                <p className="text-sm text-gray-600">
                  Are you ready to start the planning meeting? This will mark the meeting as active.
                </p>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={handleCloseModal}>
              Cancel
            </Button>
            <Button 
              onClick={isTeamLeader ? handleStartMeeting : handleAttendMeeting}
              disabled={isLoading || (!attendanceForm.present && !attendanceForm.remarks.trim())}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {isTeamLeader ? "Starting..." : "Recording..."}
                </>
              ) : (
                <>
                  {isTeamLeader ? (
                    <>
                      <Play className="mr-2 h-4 w-4" />
                      Start Meeting
                    </>
                  ) : (
                    <>
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Record Attendance
                    </>
                  )}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
} 