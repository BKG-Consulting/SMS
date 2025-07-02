import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar, Plus, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import React from "react";

interface AuditsTableProps {
  audits: any[];
  program: any;
  userRoles: string[];
  isMR: boolean;
  onAddAudit: () => void;
  onAuditClick: (audit: any) => void;
  onGeneralNotification: (audit: any) => void;
  notifyAuditId: string | null;
  setNotifyAuditId: (id: string | null) => void;
  isNotifying: boolean;
}

export const AuditsTable: React.FC<AuditsTableProps> = ({
  audits,
  program,
  userRoles,
  isMR,
  onAddAudit,
  onAuditClick,
  onGeneralNotification,
  notifyAuditId,
  setNotifyAuditId,
  isNotifying,
}) => (
  <Card>
    <CardHeader>
      <CardTitle className="flex items-center gap-2">
        <Calendar className="h-5 w-5" />
        Audits ({audits.length})
      </CardTitle>
      <CardDescription>
        Manage individual audits within this program
      </CardDescription>
    </CardHeader>
    <CardContent>
      {audits.length === 0 ? (
        <div className="text-center py-12">
          <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Audits Yet</h3>
          <p className="text-gray-500 mb-4">
            Start by adding audits to this program. Each audit will have its own schedule and team assignments.
          </p>
          <Button
            onClick={onAddAudit}
            className="flex items-center gap-2"
            disabled={!(isMR && (program.status === 'DRAFT' || program.status === 'APPROVED'))}
          >
            <Plus className="h-4 w-4" />
            Add First Audit
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {audits.map((audit: any) => (
            <div
              key={audit.id}
              className={`border rounded-lg p-4 ${
                (isMR && (program.status === 'DRAFT' || program.status === 'APPROVED') || userRoles.includes('AUDITOR'))
                  ? 'cursor-pointer hover:bg-gray-50 transition-colors'
                  : ''
              }`}
              onClick={() => {
                if (
                  (isMR && (program.status === 'DRAFT' || program.status === 'APPROVED')) ||
                  userRoles.includes('AUDITOR')
                ) {
                  onAuditClick(audit);
                }
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <h4 className="font-medium">Audit #{String(audit.auditNo || '')} - {audit.type.replace('_', ' ')}</h4>
                  <Badge variant="outline">{audit.status}</Badge>
                  {/* General Audit Notification Icon for MR, only if APPROVED */}
                  {isMR && program.status === 'APPROVED' && (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            className="ml-2 text-blue-600 hover:text-blue-800 focus:outline-none"
                            onClick={e => {
                              e.stopPropagation();
                              setNotifyAuditId(audit.id);
                            }}
                            aria-label="General Audit Notification"
                          >
                            <Bell className="h-5 w-5" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>General Audit Notification</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )}
                </div>
              </div>
              <p className="text-sm text-gray-600 mb-2">{audit.objectives}</p>
              <div className="flex items-center gap-4 text-sm text-gray-500">
                <span>From: {audit.auditDateFrom ? new Date(audit.auditDateFrom).toLocaleDateString() : 'Not set'}</span>
                <span>To: {audit.auditDateTo ? new Date(audit.auditDateTo).toLocaleDateString() : 'Not set'}</span>
              </div>
              {program.status === 'DRAFT' && (
                <div className="mt-2 text-xs text-blue-600">
                  Click to manage this audit
                </div>
              )}
            </div>
          ))}
          {/* Confirmation Dialog for General Audit Notification */}
          <Dialog open={!!notifyAuditId} onOpenChange={open => !open && setNotifyAuditId(null)}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Send General Audit Notification?</DialogTitle>
                <DialogDescription>
                  This will notify all stakeholders about the audit. Are you sure you want to proceed?
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setNotifyAuditId(null)} disabled={isNotifying}>
                  Cancel
                </Button>
                <Button onClick={() => onGeneralNotification(audits.find((a: any) => a.id === notifyAuditId))} disabled={isNotifying}>
                  {isNotifying ? "Sending..." : "Send Notification"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      )}
    </CardContent>
  </Card>
); 