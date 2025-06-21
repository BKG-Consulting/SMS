"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Calendar, 
  Users, 
  Target, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  FileText,
  ArrowLeft,
  Edit,
  Trash2,
  Eye,
  Send
} from "lucide-react";
import { toast } from "sonner";
import { auditProgramService } from "@/api/auditProgramService";
import { useAuthStore } from "@/store/authStore";
import { AddAuditModal } from "./_components/AddAuditModal";

interface AuditProgramDetailsClientProps {
  program: any;
}

export default function AuditProgramDetailsClient({ program }: AuditProgramDetailsClientProps) {
  const router = useRouter();
  const { user } = useAuthStore();
  const [isAddAuditModalOpen, setIsAddAuditModalOpen] = useState(false);
  const [isCommitting, setIsCommitting] = useState(false);
  const [programData, setProgramData] = useState(program);
  const [audits, setAudits] = useState(program.audits || []);

  // Refresh program data
  const refreshProgramData = async () => {
    try {
      const response = await auditProgramService.getAuditProgramById(program.id);
      setProgramData(response.auditProgram);
      setAudits(response.auditProgram.audits || []);
    } catch (error) {
      console.error('Error refreshing program data:', error);
    }
  };

  // Handle audit addition
  const handleAddAudit = async (auditData: any) => {
    try {
      // TODO: Implement audit creation API call
      toast.success("Audit added successfully!");
      setIsAddAuditModalOpen(false);
      await refreshProgramData();
    } catch (error: any) {
      toast.error(error.message || "Failed to add audit");
    }
  };

  // Handle program commit
  const handleCommitProgram = async () => {
    if (audits.length === 0) {
      toast.error("Cannot commit program without audits");
      return;
    }

    try {
      setIsCommitting(true);
      await auditProgramService.commitAuditProgram(program.id);
      toast.success("Audit program committed for approval!");
      await refreshProgramData();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to commit program");
    } finally {
      setIsCommitting(false);
    }
  };

  // Get status badge variant
  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'secondary';
      case 'UNDER_REVIEW': return 'default';
      case 'APPROVED': return 'default';
      case 'REJECTED': return 'destructive';
      default: return 'secondary';
    }
  };

  // Get status color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'bg-gray-100 text-gray-800';
      case 'UNDER_REVIEW': return 'bg-blue-100 text-blue-800';
      case 'APPROVED': return 'bg-green-100 text-green-800';
      case 'REJECTED': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {programData.title}
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant={getStatusBadgeVariant(programData.status)}>
                {programData.status.replace('_', ' ')}
              </Badge>
              <span className="text-sm text-gray-500">
                Created by {programData.createdBy?.firstName} {programData.createdBy?.lastName}
              </span>
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {programData.status === 'DRAFT' && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsAddAuditModalOpen(true)}
                className="flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Add Audit
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <Edit className="h-4 w-4" />
                Edit Program
              </Button>
            </>
          )}
          {programData.status === 'DRAFT' && audits.length > 0 && (
            <Button
              onClick={handleCommitProgram}
              disabled={isCommitting}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
            >
              <Send className="h-4 w-4" />
              {isCommitting ? "Committing..." : "Commit for Approval"}
            </Button>
          )}
        </div>
      </div>

      <div className="border-t border-gray-200 my-6"></div>

      {/* Program Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Program Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Objectives Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Program Objectives
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none">
                <div dangerouslySetInnerHTML={{ __html: programData.objectives }} />
              </div>
            </CardContent>
          </Card>

          {/* Audits Table */}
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
                    onClick={() => setIsAddAuditModalOpen(true)}
                    className="flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Add First Audit
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {audits.map((audit: any, index: number) => (
                    <div key={audit.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium">Audit #{audit.auditNo} - {audit.type.replace('_', ' ')}</h4>
                        <Badge variant="outline">{audit.status}</Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-2">{audit.objectiveScopeCriteriaMethods}</p>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span>From: {audit.auditDateFrom ? new Date(audit.auditDateFrom).toLocaleDateString() : 'Not set'}</span>
                        <span>To: {audit.auditDateTo ? new Date(audit.auditDateTo).toLocaleDateString() : 'Not set'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Program Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Program Statistics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-blue-600">{audits.length}</div>
                  <div className="text-sm text-gray-600">Total Audits</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-green-600">
                    {audits.filter((a: any) => a.status === 'COMPLETED').length}
                  </div>
                  <div className="text-sm text-gray-600">Completed</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Program Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Program Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-600">Status</label>
                <div className="mt-1">
                  <Badge className={getStatusColor(programData.status)}>
                    {programData.status.replace('_', ' ')}
                  </Badge>
                </div>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-600">Created</label>
                <p className="text-sm text-gray-900 mt-1">
                  {new Date(programData.createdAt).toLocaleDateString()}
                </p>
              </div>

              {programData.committedAt && (
                <div>
                  <label className="text-sm font-medium text-gray-600">Committed</label>
                  <p className="text-sm text-gray-900 mt-1">
                    {new Date(programData.committedAt).toLocaleDateString()}
                  </p>
                </div>
              )}

              {programData.approvedAt && (
                <div>
                  <label className="text-sm font-medium text-gray-600">Approved</label>
                  <p className="text-sm text-gray-900 mt-1">
                    {new Date(programData.approvedAt).toLocaleDateString()}
                  </p>
                </div>
              )}

              {programData.approvalComment && (
                <div>
                  <label className="text-sm font-medium text-gray-600">Approval Comment</label>
                  <p className="text-sm text-gray-900 mt-1">
                    {programData.approvalComment}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                onClick={() => setIsAddAuditModalOpen(true)}
                disabled={programData.status !== 'DRAFT'}
              >
                <Plus className="h-4 w-4 mr-2" />
                Add New Audit
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
                disabled={programData.status !== 'DRAFT'}
              >
                <Edit className="h-4 w-4 mr-2" />
                Edit Program
              </Button>
              
              <Button
                variant="outline"
                size="sm"
                className="w-full justify-start"
              >
                <Eye className="h-4 w-4 mr-2" />
                View History
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Audit Modal */}
      <AddAuditModal
        isOpen={isAddAuditModalOpen}
        onClose={() => setIsAddAuditModalOpen(false)}
        onSubmit={handleAddAudit}
        programId={programData.id}
        existingAudits={audits}
      />
    </div>
  );
} 