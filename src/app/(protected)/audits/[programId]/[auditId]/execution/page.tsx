"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Plus, 
  FileText, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Users,
  Target,
  ArrowLeft,
  Loader2,
  Eye,
  Edit,
  Trash2
} from "lucide-react";
import { toast } from "sonner";
import { auditProgramService } from "@/api/auditProgramService";
import { 
  createAuditPlan, 
  getAuditPlansByAudit, 
  createAuditFinding, 
  createNonConformity, 
  createCorrectiveAction,
  updateCorrectiveAction 
} from "@/api/auditService";
import { useAuthStore } from "@/store/authStore";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function AuditExecutionPage() {
  const router = useRouter();
  const params = useParams();
  const { user, accessToken } = useAuthStore();
  const [program, setProgram] = useState<any>(null);
  const [audit, setAudit] = useState<any>(null);
  const [auditPlans, setAuditPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Check if user is team leader
  const isTeamLeader = audit?.teamMembers?.find((m: any) => 
    m.role === "TEAM_LEADER" && m.user.id === user?.id
  );

  // Fetch data
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [programRes, auditRes, plansRes] = await Promise.all([
          auditProgramService.getAuditProgramById(params.programId as string),
          auditProgramService.getAuditById(params.auditId as string),
          accessToken ? getAuditPlansByAudit(params.auditId as string, accessToken) : Promise.resolve({ auditPlans: [] })
        ]);

        setProgram(programRes.auditProgram);
        setAudit(auditRes.audit);
        setAuditPlans(plansRes.auditPlans || []);
      } catch (error) {
        console.error('Error fetching data:', error);
        toast.error('Failed to load audit data');
      } finally {
        setLoading(false);
      }
    };

    if (params.programId && params.auditId && accessToken) {
      fetchData();
    }
  }, [params.programId, params.auditId, accessToken]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-200px)]">
        <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
        <span className="ml-4 text-lg text-gray-600">Loading Audit Execution...</span>
      </div>
    );
  }

  if (!program || !audit) {
    return (
      <div className="container mx-auto py-6">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center justify-center text-red-800 text-center">
              <AlertTriangle className="h-10 w-10 mb-2" />
              <h2 className="text-xl font-bold mb-1">Error Loading Audit</h2>
              <p className="mb-4">Could not load the necessary audit information.</p>
              <Button onClick={() => router.back()}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Go Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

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
            Back to Audit
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Audit Execution - #{String(audit.auditNo || '')}
            </h1>
            <div className="flex items-center gap-2 mt-1">
              <Badge>{audit.type.replace(/_/g, ' ')}</Badge>
              <span className="text-sm text-gray-500">
                Program: {program.title}
              </span>
            </div>
          </div>
        </div>
        
        {isTeamLeader && (
          <Button className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Create Audit Plan
          </Button>
        )}
      </div>

      {/* Main Content */}
      <Tabs defaultValue="plans" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="plans">
            <FileText className="mr-2 h-4 w-4"/>
            Audit Plans
          </TabsTrigger>
          <TabsTrigger value="findings">
            <AlertTriangle className="mr-2 h-4 w-4"/>
            Findings
          </TabsTrigger>
          <TabsTrigger value="non-conformities">
            <AlertTriangle className="mr-2 h-4 w-4"/>
            Non-Conformities
          </TabsTrigger>
          <TabsTrigger value="actions">
            <CheckCircle className="mr-2 h-4 w-4"/>
            Corrective Actions
          </TabsTrigger>
        </TabsList>

        {/* Audit Plans Tab */}
        <TabsContent value="plans" className="mt-6">
          <div className="space-y-4">
            {auditPlans.length === 0 ? (
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center py-8">
                    <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No Audit Plans Yet</h3>
                    <p className="text-gray-500 mb-4">
                      Create an audit plan to begin the execution phase of this audit.
                    </p>
                    {isTeamLeader && (
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Create First Plan
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ) : (
              auditPlans.map((plan) => (
                <Card key={plan.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          {plan.title}
                          <Badge>{plan.status}</Badge>
                        </CardTitle>
                        <CardDescription>
                          Created by {plan.createdBy?.firstName} {plan.createdBy?.lastName}
                        </CardDescription>
                      </div>
                      <Button variant="outline" size="sm">
                        View Details
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {plan.description && (
                      <p className="text-sm text-gray-600 mb-3">{plan.description}</p>
                    )}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="font-medium">Findings:</span> {plan.findings?.length || 0}
                      </div>
                      <div>
                        <span className="font-medium">Non-Conformities:</span> {plan.nonConformities?.length || 0}
                      </div>
                      <div>
                        <span className="font-medium">Actions:</span> {plan.correctiveActions?.length || 0}
                      </div>
                      <div>
                        <span className="font-medium">Created:</span> {new Date(plan.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Findings Tab */}
        <TabsContent value="findings" className="mt-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Findings Management</h3>
                <p className="text-gray-500 mb-4">
                  Create audit plans first, then add findings during the audit execution.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Non-Conformities Tab */}
        <TabsContent value="non-conformities" className="mt-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Non-Conformities</h3>
                <p className="text-gray-500 mb-4">
                  Non-conformities will appear here once they are created from findings.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Corrective Actions Tab */}
        <TabsContent value="actions" className="mt-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center py-8">
                <CheckCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Corrective Actions</h3>
                <p className="text-gray-500 mb-4">
                  Corrective actions will appear here once they are created from non-conformities.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
} 