"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  ArrowLeft, 
  FileText, 
  Calendar, 
  User, 
  Building, 
  Target,
  Edit,
  Save,
  X,
  CheckCircle2,
  AlertTriangle,
  Clock,
  MessageSquare
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

import { useAuditStore } from "@/store/auditStore";
import { useAuthStore } from "@/store/authStore";
import { getFindingById, updateFinding, hodReviewFinding } from "@/api/findingService";

export default function FindingDetailPage() {
  const router = useRouter();
  const params = useParams();
  const { currentAudit, currentProgram } = useAuditStore();
  const { user, accessToken } = useAuthStore();
  
  const [finding, setFinding] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState<any>({});
  const [hodReviewing, setHodReviewing] = useState(false);
  const [hodFeedback, setHodFeedback] = useState("");

  // Extract params
  const findingId = Array.isArray(params.findingId) ? params.findingId[0] : params.findingId;
  const auditId = Array.isArray(params.auditId) ? params.auditId[0] : params.auditId;
  const programId = Array.isArray(params.programId) ? params.programId[0] : params.programId;

  // Check permissions
  const canEdit = finding && (
    user?.id === finding.createdById || 
    currentAudit?.teamMembers?.find((tm: any) => tm.userId === user?.id && tm.role === 'TEAM_LEADER')
  ) && finding.status === "PENDING";

  const canHodReview = finding && finding.status === "UNDER_REVIEW" && 
    currentAudit?.scope?.includes(finding.department) &&
    user?.userDepartmentRoles?.some((role: any) => 
      role.department?.name?.trim() === finding.department?.trim() && 
      role.role?.name === "HOD"
    );

  // Load finding
  const loadFinding = async () => {
    if (!findingId || !accessToken) return;
    
    setLoading(true);
    try {
      const response = await getFindingById(findingId, accessToken);
      setFinding(response.finding);
      setEditData(response.finding);
    } catch (error) {
      console.error("Failed to load finding:", error);
      toast.error("Failed to load finding");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (findingId && accessToken) {
      loadFinding();
    }
  }, [findingId, accessToken]);

  // Handle save edit
  const handleSaveEdit = async () => {
    if (!accessToken || !finding) return;
    
    try {
      const response = await updateFinding(finding.id, editData, accessToken);
      setFinding(response.finding);
      setEditing(false);
      toast.success("Finding updated successfully");
    } catch (error) {
      toast.error("Failed to update finding");
    }
  };

  // Handle HOD review
  const handleHodReview = async (status: 'ACCEPTED' | 'REFUSED') => {
    if (!accessToken || !finding) return;
    
    setHodReviewing(true);
    try {
      const response = await hodReviewFinding(
        finding.id, 
        status, 
        hodFeedback || undefined, 
        accessToken
      );
      setFinding(response.finding);
      setHodFeedback("");
      toast.success(`Finding ${status.toLowerCase()} successfully`);
    } catch (error) {
      toast.error("Failed to review finding");
    } finally {
      setHodReviewing(false);
    }
  };

  // Status color mapping
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400';
      case 'UNDER_REVIEW':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case 'ACCEPTED':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'REFUSED':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800/30 dark:text-slate-400';
    }
  };

  // Category color mapping
  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'COMPLIANCE':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400';
      case 'IMPROVEMENT':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400';
      case 'NON_CONFORMITY':
        return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800/30 dark:text-slate-400';
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-8 px-4">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded w-1/3"></div>
          <div className="h-64 bg-slate-200 dark:bg-slate-700 rounded"></div>
        </div>
      </div>
    );
  }

  if (!finding) {
    return (
      <div className="max-w-4xl mx-auto py-8 px-4">
        <Card>
          <CardContent className="text-center py-12">
            <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">
              Finding Not Found
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              The finding you're looking for doesn't exist or you don't have permission to view it.
            </p>
            <Button onClick={() => router.back()}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Findings
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Finding Details
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {currentProgram?.title} - Audit #{currentAudit?.auditNo}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {canEdit && !editing && (
            <Button
              onClick={() => setEditing(true)}
              className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
            >
              <Edit className="h-4 w-4 mr-2" />
              Edit Finding
            </Button>
          )}
        </div>
      </div>

      {/* Finding Details Card */}
      <Card className="border-slate-200/60 dark:border-slate-800/60">
        <CardHeader className="border-b border-slate-200/60 dark:border-slate-800/60">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <CardTitle className="text-xl">
                  {editing ? (
                    <input
                      type="text"
                      value={editData.title}
                      onChange={(e) => setEditData({...editData, title: e.target.value})}
                      className="w-full p-2 border border-slate-300 rounded-md"
                    />
                  ) : (
                    finding.title
                  )}
                </CardTitle>
              </div>
              
              <div className="flex items-center gap-4 text-sm text-slate-600 dark:text-slate-400">
                <div className="flex items-center gap-1">
                  <Building className="h-4 w-4" />
                  <span>{finding.department}</span>
                </div>
                <div className="flex items-center gap-1">
                  <User className="h-4 w-4" />
                  <span>{finding.createdBy?.firstName} {finding.createdBy?.lastName}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  <span>{format(new Date(finding.createdAt), 'MMM dd, yyyy HH:mm')}</span>
                </div>
              </div>
            </div>
            
            <div className="flex flex-col items-end gap-2">
              <Badge className={getStatusColor(finding.status)}>
                {finding.status.replace('_', ' ')}
              </Badge>
              {finding.category && (
                <Badge className={getCategoryColor(finding.category)}>
                  {finding.category === 'NON_CONFORMITY' ? 'Non-Conformity' : 
                   finding.category === 'COMPLIANCE' ? 'Positive Finding' : 'Observation'}
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-6 space-y-6">
          {/* Description */}
          <div>
            <h3 className="font-medium text-slate-900 dark:text-slate-100 mb-2">Description</h3>
            {editing ? (
              <Textarea
                value={editData.description}
                onChange={(e) => setEditData({...editData, description: e.target.value})}
                rows={4}
                className="w-full"
              />
            ) : (
              <p className="text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                {finding.description}
              </p>
            )}
          </div>

          {/* Criteria */}
          <div>
            <h3 className="font-medium text-slate-900 dark:text-slate-100 mb-2">Audit Criteria</h3>
            {editing ? (
              <Textarea
                value={editData.criteria}
                onChange={(e) => setEditData({...editData, criteria: e.target.value})}
                rows={3}
                className="w-full"
              />
            ) : (
              <p className="text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                {finding.criteria}
              </p>
            )}
          </div>

          {/* Category (for editing) */}
          {editing && (
            <div>
              <h3 className="font-medium text-slate-900 dark:text-slate-100 mb-2">Category</h3>
              <Select
                value={editData.category || ""}
                onValueChange={(value) => setEditData({...editData, category: value})}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="COMPLIANCE">Positive Finding</SelectItem>
                  <SelectItem value="IMPROVEMENT">Observation</SelectItem>
                  <SelectItem value="NON_CONFORMITY">Non-Conformity</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* HOD Feedback */}
          {finding.hodFeedback && (
            <div className="bg-blue-50/50 dark:bg-blue-900/10 p-4 rounded-lg border border-blue-200/60 dark:border-blue-800/60">
              <div className="flex items-center gap-2 mb-2">
                <MessageSquare className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <h3 className="font-medium text-blue-900 dark:text-blue-100">HOD Feedback</h3>
              </div>
              <p className="text-blue-800 dark:text-blue-200 text-sm">
                {finding.hodFeedback}
              </p>
            </div>
          )}

          {/* Edit Actions */}
          {editing && (
            <div className="flex items-center gap-2 pt-4 border-t border-slate-200/60 dark:border-slate-800/60">
              <Button
                onClick={handleSaveEdit}
                className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
              >
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setEditing(false);
                  setEditData(finding);
                }}
              >
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
            </div>
          )}

          {/* HOD Review Section */}
          {canHodReview && (
            <div className="bg-amber-50/50 dark:bg-amber-900/10 p-4 rounded-lg border border-amber-200/60 dark:border-amber-800/60">
              <div className="flex items-center gap-2 mb-3">
                <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <h3 className="font-medium text-amber-900 dark:text-amber-100">
                  Pending Your Review
                </h3>
              </div>
              
              <div className="space-y-3">
                <Textarea
                  placeholder="Add feedback (optional)..."
                  value={hodFeedback}
                  onChange={(e) => setHodFeedback(e.target.value)}
                  rows={3}
                />
                
                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => handleHodReview('ACCEPTED')}
                    disabled={hodReviewing}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Accept Finding
                  </Button>
                  <Button
                    onClick={() => handleHodReview('REFUSED')}
                    disabled={hodReviewing}
                    variant="outline"
                    className="text-red-600 border-red-200 hover:bg-red-50"
                  >
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    Refuse Finding
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Timestamps */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-200/60 dark:border-slate-800/60 text-xs text-slate-500 dark:text-slate-400">
            <div>
              <span className="font-medium">Created:</span> {format(new Date(finding.createdAt), 'PPpp')}
            </div>
            <div>
              <span className="font-medium">Last Updated:</span> {format(new Date(finding.updatedAt), 'PPpp')}
            </div>
            {finding.reviewedAt && (
              <div>
                <span className="font-medium">Reviewed:</span> {format(new Date(finding.reviewedAt), 'PPpp')}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Related Records (placeholder for future implementation) */}
      {finding.category && (
        <Card className="border-slate-200/60 dark:border-slate-800/60">
          <CardHeader>
            <CardTitle className="text-lg">Related Records</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {finding.category === 'NON_CONFORMITY' && "Non-conformity and corrective action records will appear here."}
              {finding.category === 'COMPLIANCE' && "Compliance evidence and records will appear here."}
              {finding.category === 'IMPROVEMENT' && "Improvement opportunity details will appear here."}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
