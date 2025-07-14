"use client";

import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { auditProgramService, UpdateAuditData } from "@/api/auditProgramService";
import { Calendar, Save, Loader2, Clock, AlertCircle } from "lucide-react";
import { format, addDays, isAfter, isBefore } from "date-fns";
import { useAuditStore } from "@/store/auditStore";
import { Badge } from "@/components/ui/badge";

interface TeamAppointmentSchedulerProps {
  audit: any;
  canEdit: boolean;
}

export default function TeamAppointmentScheduler({ audit, canEdit }: TeamAppointmentSchedulerProps) {
  const [teamLeaderDate, setTeamLeaderDate] = useState("");
  const [teamMemberDate, setTeamMemberDate] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const { setCurrentAudit } = useAuditStore();

  useEffect(() => {
    setTeamLeaderDate(audit.teamLeaderAppointmentDate ? audit.teamLeaderAppointmentDate.split('T')[0] : "");
    setTeamMemberDate(audit.teamMemberAppointmentDate ? audit.teamMemberAppointmentDate.split('T')[0] : "");
  }, [audit]);

  const handleSave = async () => {
    try {
      setIsSaving(true);
      const updateData: UpdateAuditData = {
        teamLeaderAppointmentDate: teamLeaderDate || undefined,
        teamMemberAppointmentDate: teamMemberDate || undefined,
      };
      const response = await auditProgramService.updateAudit(audit.id, updateData);
      toast.success("Team appointment dates updated successfully!");
      setCurrentAudit(response.audit as any);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to save appointment dates.");
    } finally {
      setIsSaving(false);
    }
  };

  const getQuickDateOptions = () => {
    const today = new Date();
    return [
      { label: "Today", value: format(today, "yyyy-MM-dd") },
      { label: "Tomorrow", value: format(addDays(today, 1), "yyyy-MM-dd") },
      { label: "Next Week", value: format(addDays(today, 7), "yyyy-MM-dd") },
      { label: "In 2 Weeks", value: format(addDays(today, 14), "yyyy-MM-dd") },
    ];
  };

  const isLeaderDateEnabled = () => {
    if (!teamLeaderDate) return false;
    const date = new Date(teamLeaderDate);
    return isAfter(date, new Date()) || format(date, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");
  };

  const isMemberDateEnabled = () => {
    if (!teamMemberDate) return false;
    const date = new Date(teamMemberDate);
    return isAfter(date, new Date()) || format(date, "yyyy-MM-dd") === format(new Date(), "yyyy-MM-dd");
  };

  const getStatusBadge = (date: string, isEnabled: boolean) => {
    if (!date) return <Badge variant="secondary">Not Set</Badge>;
    if (isEnabled) return <Badge variant="default">Available</Badge>;
    return <Badge variant="outline">Future</Badge>;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Team Appointment Scheduling
        </CardTitle>
        <CardDescription>
          Set when team leaders and members can be assigned to this audit
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Team Leader Appointment */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Team Leader Appointment Date
              </h4>
              <p className="text-sm text-gray-500">
                When the team leader can be assigned
              </p>
            </div>
            {getStatusBadge(teamLeaderDate, isLeaderDateEnabled())}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="teamLeaderDate">Appointment Date</Label>
              <Input
                id="teamLeaderDate"
                type="date"
                value={teamLeaderDate}
                onChange={(e) => setTeamLeaderDate(e.target.value)}
                disabled={!canEdit}
                min={format(new Date(), "yyyy-MM-dd")}
              />
            </div>
            
            <div className="space-y-2">
              <Label>Quick Options</Label>
              <div className="flex flex-wrap gap-2">
                {getQuickDateOptions().map((option) => (
                  <Button
                    key={option.value}
                    size="sm"
                    variant="outline"
                    onClick={() => setTeamLeaderDate(option.value)}
                    disabled={!canEdit}
                    className="text-xs"
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {teamLeaderDate && (
            <div className="p-3 bg-blue-50 rounded-lg">
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-blue-600" />
                <span className="font-medium">
                  Team leader can be assigned on {format(new Date(teamLeaderDate), "PPP")}
                </span>
              </div>
              {isLeaderDateEnabled() && (
                <div className="flex items-center gap-2 text-sm text-green-600 mt-1">
                  <AlertCircle className="h-4 w-4" />
                  <span>Team leader assignment is now available!</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Team Members Appointment */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Team Members Appointment Date
              </h4>
              <p className="text-sm text-gray-500">
                When team members can be assigned
              </p>
            </div>
            {getStatusBadge(teamMemberDate, isMemberDateEnabled())}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="teamMemberDate">Appointment Date</Label>
              <Input
                id="teamMemberDate"
                type="date"
                value={teamMemberDate}
                onChange={(e) => setTeamMemberDate(e.target.value)}
                disabled={!canEdit}
                min={format(new Date(), "yyyy-MM-dd")}
              />
            </div>
            
            <div className="space-y-2">
              <Label>Quick Options</Label>
              <div className="flex flex-wrap gap-2">
                {getQuickDateOptions().map((option) => (
                  <Button
                    key={option.value}
                    size="sm"
                    variant="outline"
                    onClick={() => setTeamMemberDate(option.value)}
                    disabled={!canEdit}
                    className="text-xs"
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {teamMemberDate && (
            <div className="p-3 bg-blue-50 rounded-lg">
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-blue-600" />
                <span className="font-medium">
                  Team members can be assigned on {format(new Date(teamMemberDate), "PPP")}
                </span>
              </div>
              {isMemberDateEnabled() && (
                <div className="flex items-center gap-2 text-sm text-green-600 mt-1">
                  <AlertCircle className="h-4 w-4" />
                  <span>Team member assignment is now available!</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Save Button */}
        {canEdit && (
          <div className="flex justify-end pt-4 border-t">
            <Button onClick={handleSave} disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving Dates...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Save Appointment Dates
                </>
              )}
            </Button>
          </div>
        )}

        {/* Information Panel */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h4 className="font-medium text-gray-900 mb-2">📅 Appointment Scheduling Guidelines</h4>
          <ul className="text-sm text-gray-700 space-y-1">
            <li>• Set appointment dates to control when team assignments become available</li>
            <li>• Team leaders and members can only be assigned on or after their respective dates</li>
            <li>• Use quick options for common scheduling patterns</li>
            <li>• Dates can be updated at any time before team assignment</li>
            <li>• Once assigned, team members will receive notification emails</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
} 