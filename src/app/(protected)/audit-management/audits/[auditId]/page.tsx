'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { auditProgramService } from '@/api/auditProgramService';
import { usePermissions } from '@/context/permission-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { 
  ArrowLeft, 
  Calendar, 
  Users, 
  Target, 
  FileText, 
  CheckCircle, 
  Clock,
  MapPin,
  Settings,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { Audit } from '@/types/audit';

export default function AuditDetailsPage() {
  const { auditId } = useParams();
  const router = useRouter();
  const { accessToken } = useAuthStore();
  const [audit, setAudit] = useState<Audit | null>(null);
  const [program, setProgram] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const { hasPermission } = usePermissions();
  const canEditAudits = hasPermission('audit:update');
  const canManageTeams = hasPermission('audit:assign');

  useEffect(() => {
    if (auditId && accessToken) {
      fetchAuditDetails();
    }
  }, [auditId, accessToken]);

  const fetchAuditDetails = async () => {
    try {
      setLoading(true);
      console.log('🔍 Fetching audit details for auditId:', auditId);
      
      // Use the direct audit endpoint instead of searching through all programs
      const auditResponse = await auditProgramService.getAuditById(auditId as string);
      console.log('📋 Audit response:', auditResponse);
      
      const foundAudit = auditResponse.audit;
      console.log('🎯 Found audit:', foundAudit);
      
      if (!foundAudit) {
        console.log('❌ Audit not found');
        toast.error('Audit not found');
        router.push('/audit-management/audit-programs');
        return;
      }
      
      // Fetch the program details for context
      console.log('📚 Fetching program details for programId:', foundAudit.auditProgramId);
      const programResponse = await auditProgramService.getAuditProgramById(foundAudit.auditProgramId);
      console.log('📖 Program response:', programResponse);
      
      const foundProgram = programResponse.auditProgram;
      console.log('📋 Found program:', foundProgram);
      
      setAudit(foundAudit);
      setProgram(foundProgram);
      
    } catch (error) {
      console.error('❌ Error fetching audit details:', error);
      toast.error('Failed to fetch audit details');
      router.push('/audit-management/audit-programs');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'Not set';
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) {
        return 'Invalid date';
      }
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return 'Invalid date';
    }
  };

  const getAuditTypeColor = (type: string) => {
    const colors: { [key: string]: string } = {
      'FIRST_INTERNAL': 'bg-blue-100 text-blue-800',
      'FIRST_SURVEILLANCE': 'bg-green-100 text-green-800',
      'SECOND_INTERNAL': 'bg-purple-100 text-purple-800',
      'SECOND_SURVEILLANCE': 'bg-orange-100 text-orange-800',
      'THIRD_INTERNAL': 'bg-red-100 text-red-800',
      'RECERTIFICATION': 'bg-indigo-100 text-indigo-800'
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      'OPEN': 'bg-yellow-100 text-yellow-800',
      'COMPLETED': 'bg-green-100 text-green-800',
      'CANCELLED': 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-gray-600">Loading audit details...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!audit) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-12">
          <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Audit Not Found</h2>
          <p className="text-gray-600 mb-4">The audit you're looking for doesn't exist or has been removed.</p>
          <Button onClick={() => router.push('/audit-management/audit-programs')}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Audit Programs
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        {/* Breadcrumbs */}
        <nav className="flex items-center space-x-2 text-sm text-gray-500 mb-4">
          <button 
            onClick={() => router.push('/audit-management')}
            className="hover:text-gray-700 hover:underline"
          >
            Audit Management
          </button>
          <span>/</span>
          <button 
            onClick={() => router.push('/audit-management/audit-programs')}
            className="hover:text-gray-700 hover:underline"
          >
            Audit Programs
          </button>
          <span>/</span>
          <button 
            onClick={() => router.push(`/audit-management/audit-programs/${program?.id}`)}
            className="hover:text-gray-700 hover:underline"
          >
            {program?.title || 'Program'}
          </button>
          <span>/</span>
          <span className="text-gray-900 font-medium">Audit #{audit.auditNo}</span>
        </nav>

        <div className="flex items-center gap-4 mb-4">
          <Button 
            variant="outline" 
            onClick={() => router.push(`/audit-management/audit-programs/${program?.id}`)}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Program
          </Button>
          <div className="h-6 w-px bg-gray-300" />
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Audit #{audit.auditNo}
            </h1>
            <p className="text-gray-600">
              {program?.title} • {audit.type}
            </p>
          </div>
        </div>

        {/* Status and Type Badges */}
        <div className="flex items-center gap-3">
          <Badge className={getAuditTypeColor(audit.type)}>
            {audit.type.replace(/_/g, ' ')}
          </Badge>
          <Badge className={getStatusColor(audit.status)}>
            {audit.status}
          </Badge>
          {canEditAudits && audit.status === 'OPEN' && (
            <Button size="sm" variant="outline">
              <Settings className="h-4 w-4 mr-2" />
              Edit Audit
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content - 2/3 width */}
        <div className="lg:col-span-2 space-y-6">
          {/* Objectives */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-blue-600" />
                Objectives
              </CardTitle>
              <CardDescription>
                What this audit aims to achieve
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="prose max-w-none">
                {Array.isArray(audit.objectives) ? (
                  <div className="space-y-4">
                    {audit.objectives.map((objective, index) => (
                      <div 
                        key={index}
                        className="rich-text-content p-4 bg-gray-50 rounded-lg border"
                        dangerouslySetInnerHTML={{ __html: objective }}
                      />
                    ))}
                  </div>
                ) : (
                  <div 
                    className="rich-text-content p-4 bg-gray-50 rounded-lg border"
                    dangerouslySetInnerHTML={{ __html: audit.objectives || 'No objectives defined' }}
                  />
                )}
              </div>
            </CardContent>
          </Card>

          {/* Criteria */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                Criteria
              </CardTitle>
              <CardDescription>
                Standards and requirements for this audit
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="prose max-w-none">
                {Array.isArray(audit.criteria) ? (
                  <div className="space-y-4">
                    {audit.criteria.map((criterion, index) => (
                      <div 
                        key={index}
                        className="rich-text-content p-4 bg-gray-50 rounded-lg border"
                        dangerouslySetInnerHTML={{ __html: criterion }}
                      />
                    ))}
                  </div>
                ) : (
                  <div 
                    className="rich-text-content p-4 bg-gray-50 rounded-lg border"
                    dangerouslySetInnerHTML={{ __html: audit.criteria || 'No criteria defined' }}
                  />
                )}
              </div>
            </CardContent>
          </Card>

          {/* Methods */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-purple-600" />
                Methods
              </CardTitle>
              <CardDescription>
                How this audit will be conducted
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="prose max-w-none">
                {Array.isArray(audit.methods) ? (
                  <div className="space-y-4">
                    {audit.methods.map((method, index) => (
                      <div 
                        key={index}
                        className="rich-text-content p-4 bg-gray-50 rounded-lg border"
                        dangerouslySetInnerHTML={{ __html: method }}
                      />
                    ))}
                  </div>
                ) : (
                  <div 
                    className="rich-text-content p-4 bg-gray-50 rounded-lg border"
                    dangerouslySetInnerHTML={{ __html: audit.methods || 'No methods defined' }}
                  />
                )}
              </div>
            </CardContent>
          </Card>

          {/* Scope */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-orange-600" />
                Scope
              </CardTitle>
              <CardDescription>
                Departments and areas covered by this audit
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {audit.scope && audit.scope.length > 0 ? (
                  audit.scope.map((dept, index) => (
                    <Badge key={index} variant="secondary" className="text-sm">
                      {dept}
                    </Badge>
                  ))
                ) : (
                  <p className="text-gray-500 italic">No scope defined</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar - 1/3 width */}
        <div className="space-y-6">
          {/* Audit Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Audit Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Audit Number</label>
                <p className="text-lg font-semibold">{audit.auditNo}</p>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-700">Type</label>
                <Badge className={`mt-1 ${getAuditTypeColor(audit.type)}`}>
                  {audit.type.replace(/_/g, ' ')}
                </Badge>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-700">Status</label>
                <Badge className={`mt-1 ${getStatusColor(audit.status)}`}>
                  {audit.status}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Audit Dates */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Audit Dates
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Audit Period</label>
                <div className="mt-1 space-y-1">
                  <p className="text-sm">
                    <span className="font-medium">From:</span> {formatDate(audit.auditDateFrom || '')}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">To:</span> {formatDate(audit.auditDateTo || '')}
                  </p>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <label className="text-sm font-medium text-gray-700">Follow-up Period</label>
                <div className="mt-1 space-y-1">
                  <p className="text-sm">
                    <span className="font-medium">From:</span> {formatDate(audit.followUpDateFrom || '')}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">To:</span> {formatDate(audit.followUpDateTo || '')}
                  </p>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <label className="text-sm font-medium text-gray-700">Management Review</label>
                <div className="mt-1 space-y-1">
                  <p className="text-sm">
                    <span className="font-medium">From:</span> {formatDate(audit.managementReviewDateFrom || '')}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">To:</span> {formatDate(audit.managementReviewDateTo || '')}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Team Appointment Dates */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Team Appointments
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Team Leader</label>
                <p className="text-sm mt-1">
                  {formatDate(audit.teamLeaderAppointmentDate || '')}
                </p>
              </div>
              
              <div>
                <label className="text-sm font-medium text-gray-700">Team Members</label>
                <p className="text-sm mt-1">
                  {formatDate(audit.teamMemberAppointmentDate || '')}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          {canManageTeams && audit.status === 'OPEN' && (
            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button className="w-full" variant="outline">
                  <Users className="h-4 w-4 mr-2" />
                  Manage Team
                </Button>
                <Button className="w-full" variant="outline">
                  <Clock className="h-4 w-4 mr-2" />
                  Schedule Meeting
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
} 