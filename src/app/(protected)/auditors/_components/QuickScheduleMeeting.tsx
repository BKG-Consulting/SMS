"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  Calendar, 
  Clock, 
  Target, 
  Building2, 
  Loader2,
  Plus
} from "lucide-react";
import { toast } from "sonner";
import { useAuditPlanningMeeting } from "@/hooks/useAuditPlanningMeeting";

interface AuditAssignment {
  id: string;
  auditNo: string;
  type: string;
  programTitle: string;
  status: string;
  role: 'TEAM_LEADER' | 'TEAM_MEMBER';
  startDate: string;
  endDate: string;
  progress: number;
  auditId: string;
  programId: string;
  tenantId: string;
}

interface QuickScheduleMeetingProps {
  auditAssignment: AuditAssignment;
  accessToken: string;
  onMeetingCreated?: () => void;
  autoOpen?: boolean;
}

export default function QuickScheduleMeeting({ 
  auditAssignment, 
  accessToken, 
  onMeetingCreated,
  autoOpen = false
}: QuickScheduleMeetingProps) {
  console.log('🔍 QuickScheduleMeeting: Component rendered with auditAssignment:', auditAssignment);
  console.log('🔍 QuickScheduleMeeting: Component rendered with autoOpen:', autoOpen);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [meetingForm, setMeetingForm] = useState({
    scheduledAt: "",
    notes: ""
  });

  const { createMeeting } = useAuditPlanningMeeting(accessToken);

  useEffect(() => {
    if (autoOpen) {
      console.log('🔍 QuickScheduleMeeting: Auto-opening modal');
      setIsModalOpen(true);
    }
  }, [autoOpen]);

  const handleCreateMeeting = async () => {
    if (!meetingForm.scheduledAt) {
      toast.error("Please select a meeting date");
      return;
    }
    
    setIsLoading(true);
    try {
      await createMeeting(auditAssignment.auditId, {
        scheduledAtLocal: meetingForm.scheduledAt,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        notes: meetingForm.notes
      });
      
      // Call the parent callback first to close the parent modal
      onMeetingCreated?.();
      
      // Then close the internal modal
      setIsModalOpen(false);
      setMeetingForm({ scheduledAt: "", notes: "" });
      
      // Don't show success toast here since parent will handle it
    } catch (error: any) {
      toast.error(error.message || "Failed to schedule meeting");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    onMeetingCreated?.(); // This will close the parent modal too
  };

  // Only show for team leaders
  if (auditAssignment.role !== 'TEAM_LEADER') {
    return null;
  }

  return (
    <>
      <Dialog open={isModalOpen} onOpenChange={handleCloseModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Schedule Planning Meeting
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Pre-filled Audit Information */}
            <Card className="bg-blue-50 border-blue-200">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Target className="h-5 w-5 text-blue-600" />
                  Audit Information
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <Label className="text-xs font-medium text-blue-700">Audit Number</Label>
                    <p className="font-semibold text-blue-900">{String(auditAssignment.auditNo || '')}</p>
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-blue-700">Audit Type</Label>
                    <p className="text-blue-900">{String(auditAssignment.type || '').replace(/_/g, ' ')}</p>
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs font-medium text-blue-700">Program</Label>
                    <p className="text-blue-900">{String(auditAssignment.programTitle || '')}</p>
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-blue-700">Your Role</Label>
                    <Badge variant="outline" className="text-blue-700 border-blue-300">
                      {String(auditAssignment.role || '').replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-blue-700">Status</Label>
                    <Badge className="text-blue-700 bg-blue-100">
                      {String(auditAssignment.status || '')}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Meeting Details */}
            <div>
              <Label htmlFor="scheduledAt" className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Meeting Date *
              </Label>
              <Input
                id="scheduledAt"
                type="date"
                value={meetingForm.scheduledAt}
                onChange={(e) => setMeetingForm(prev => ({ ...prev, scheduledAt: e.target.value }))}
                min={new Date().toISOString().slice(0, 10)} // Prevent past dates
                required
              />
            </div>
            
            <div>
              <Label htmlFor="notes" className="flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                Meeting Notes & Agenda
              </Label>
              <Textarea
                id="notes"
                placeholder="Add meeting notes, agenda items, or any important information for the team..."
                value={meetingForm.notes}
                onChange={(e) => setMeetingForm(prev => ({ ...prev, notes: e.target.value }))}
                className="min-h-[120px]"
              />
              <p className="text-xs text-gray-500 mt-1">
                You can add detailed agenda items after creating the meeting.
              </p>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={handleCloseModal}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreateMeeting} 
              disabled={isLoading || !meetingForm.scheduledAt}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Scheduling...
                </>
              ) : (
                <>
                  <Plus className="mr-2 h-4 w-4" />
                  Schedule Meeting
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
} 