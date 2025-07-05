"use client";

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Target, MapPin, Gavel, Settings, Users, Clock, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AuditDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  audit: any;
  program: any;
}

export function AuditDetailsModal({ isOpen, onClose, audit, program }: AuditDetailsModalProps) {
  if (!audit) return null;

  const formatArray = (arr: any) => {
    if (!arr) return 'Not specified';
    if (Array.isArray(arr)) {
      return arr.length > 0 ? arr.join(', ') : 'Not specified';
    }
    return arr || 'Not specified';
  };

  const formatDate = (date: string) => {
    if (!date) return 'Not set';
    return new Date(date).toLocaleDateString();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Audit #{audit.auditNo} - {audit.type.replace('_', ' ')}
          </DialogTitle>
          <DialogDescription>
            Review audit details for program: {program.title}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Audit Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-4 w-4" />
                Audit Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Audit Type</label>
                  <p className="text-sm">{audit.type.replace('_', ' ')}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Status</label>
                  <Badge variant="outline">{audit.status}</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Audit Planning */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-4 w-4" />
                Audit Planning
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Objectives</label>
                <p className="text-sm mt-1">{formatArray(audit.objectives)}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Scope</label>
                <p className="text-sm mt-1">{formatArray(audit.scope)}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Criteria</label>
                <p className="text-sm mt-1">{formatArray(audit.criteria)}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">Methods</label>
                <p className="text-sm mt-1">{formatArray(audit.methods)}</p>
              </div>
            </CardContent>
          </Card>

          {/* Audit Dates */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Audit Schedule
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Audit Period</label>
                  <p className="text-sm mt-1">
                    {formatDate(audit.auditDateFrom)} - {formatDate(audit.auditDateTo)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Team Leader Appointment</label>
                  <p className="text-sm mt-1">{formatDate(audit.teamLeaderAppointmentDate)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Team Member Appointment</label>
                  <p className="text-sm mt-1">{formatDate(audit.teamMemberAppointmentDate)}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Follow-up Period</label>
                  <p className="text-sm mt-1">
                    {formatDate(audit.followUpDateFrom)} - {formatDate(audit.followUpDateTo)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Management Review</label>
                  <p className="text-sm mt-1">
                    {formatDate(audit.managementReviewDateFrom)} - {formatDate(audit.managementReviewDateTo)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Team Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Team Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              {audit.teamMembers && audit.teamMembers.length > 0 ? (
                <div className="space-y-3">
                  {audit.teamMembers.map((member: any) => (
                    <div key={member.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">
                          {member.user?.firstName} {member.user?.lastName}
                        </p>
                        <p className="text-sm text-gray-500">{member.user?.email}</p>
                      </div>
                      <Badge variant={member.role === 'TEAM_LEADER' ? 'default' : 'secondary'}>
                        {member.role.replace('_', ' ')}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No team members assigned yet</p>
              )}
            </CardContent>
          </Card>

          {/* Validation Status */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4" />
                Validation Status
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle className={`h-4 w-4 ${audit.objectives ? 'text-green-500' : 'text-gray-300'}`} />
                  <span className="text-sm">Objectives defined</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className={`h-4 w-4 ${audit.scope ? 'text-green-500' : 'text-gray-300'}`} />
                  <span className="text-sm">Scope defined</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className={`h-4 w-4 ${audit.criteria ? 'text-green-500' : 'text-gray-300'}`} />
                  <span className="text-sm">Criteria defined</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className={`h-4 w-4 ${audit.methods ? 'text-green-500' : 'text-gray-300'}`} />
                  <span className="text-sm">Methods defined</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className={`h-4 w-4 ${audit.auditDateFrom && audit.auditDateTo ? 'text-green-500' : 'text-gray-300'}`} />
                  <span className="text-sm">Audit dates set</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
} 