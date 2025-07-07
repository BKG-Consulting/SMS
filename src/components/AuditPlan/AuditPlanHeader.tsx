import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Target, 
  Calendar, 
  FileText, 
  Building,
  User,
  Clock
} from 'lucide-react';
import { AuditPlanContext } from '@/store/auditPlanStore';

interface AuditPlanHeaderProps {
  context: AuditPlanContext;
}

export const AuditPlanHeader: React.FC<AuditPlanHeaderProps> = ({ context }) => {
  const { audit, program, notificationDate } = context;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getAuditTypeDisplay = (type: string) => {
    return type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'bg-gray-100 text-gray-700';
      case 'UNDER_REVIEW': return 'bg-yellow-100 text-yellow-700';
      case 'APPROVED': return 'bg-green-100 text-green-700';
      case 'REJECTED': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Audit Info */}
          <div className="lg:col-span-2">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                  <Target className="h-8 w-8 text-white" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-2xl font-bold text-gray-900 mb-2">
                  Create Audit Plan
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    <span className="font-medium">{program?.title}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="font-semibold">
                      Audit #{audit?.auditNo}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={getStatusColor(program?.status)}>
                      {program?.status?.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  {getAuditTypeDisplay(audit?.type)} • {audit?.teamMembers?.length || 0} team members
                </p>
              </div>
            </div>
          </div>

          {/* Key Dates */}
          <div className="lg:col-span-1">
            <Card className="bg-gradient-to-br from-slate-50 to-slate-100 border-0">
              <CardContent className="p-4">
                <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Key Dates
                </h3>
                <div className="space-y-3">
                  {notificationDate && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Notification:</span>
                      <span className="font-medium">{notificationDate}</span>
                    </div>
                  )}
                  {audit?.auditDateFrom && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Audit Start:</span>
                      <span className="font-medium">{formatDate(audit.auditDateFrom)}</span>
                    </div>
                  )}
                  {audit?.auditDateTo && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Audit End:</span>
                      <span className="font-medium">{formatDate(audit.auditDateTo)}</span>
                    </div>
                  )}
                  {audit?.teamLeaderAppointmentDate && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Team Leader:</span>
                      <span className="font-medium">{formatDate(audit.teamLeaderAppointmentDate)}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <User className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {audit?.teamMembers?.length || 0}
                </p>
                <p className="text-xs text-gray-500">Team Members</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <Target className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {audit?.objectives?.length || 0}
                </p>
                <p className="text-xs text-gray-500">Objectives</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <FileText className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {audit?.scope?.length || 0}
                </p>
                <p className="text-xs text-gray-500">Scope Items</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <Clock className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {audit?.auditDateFrom && audit?.auditDateTo 
                    ? Math.ceil((new Date(audit.auditDateTo).getTime() - new Date(audit.auditDateFrom).getTime()) / (1000 * 60 * 60 * 24))
                    : 0
                  }
                </p>
                <p className="text-xs text-gray-500">Days</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}; 