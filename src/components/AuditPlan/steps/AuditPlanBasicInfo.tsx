import React from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  FileText, 
  Info, 
  Calendar,
  AlertCircle
} from 'lucide-react';
import { useAuditPlanStore } from '@/store/auditPlanStore';

export const AuditPlanBasicInfo: React.FC = () => {
  const { formData, updateFormData, context } = useAuditPlanStore();

  const handleChange = (field: keyof typeof formData, value: any) => {
    updateFormData({ [field]: value });
  };

  const handleTextareaChange = (field: keyof typeof formData, value: string) => {
    // Convert textarea content to array for objectives, scope, criteria, methods
    if (['objectives', 'scope', 'criteria', 'methods'].includes(field)) {
      const items = value.split('\n').map(item => item.trim()).filter(Boolean);
      updateFormData({ [field]: items });
    } else {
      updateFormData({ [field]: value });
    }
  };

  const getTextareaValue = (field: keyof typeof formData) => {
    const value = formData[field];
    if (Array.isArray(value)) {
      return value.join('\n');
    }
    return value || '';
  };

  return (
    <div className="space-y-6">
      {/* Description */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-600" />
            Audit Plan Description
          </CardTitle>
          <p className="text-sm text-gray-600">
            Provide a clear and concise description of this audit plan
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <Label htmlFor="description" className="text-sm font-medium">
                Description <span className="text-red-500">*</span>
              </Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Enter a comprehensive description of the audit plan..."
                rows={4}
                className="mt-1"
              />
              <p className="text-xs text-gray-500 mt-1">
                {formData.description.length}/1000 characters
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Pre-filled Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Info className="h-5 w-5 text-green-600" />
            Pre-filled Information
          </CardTitle>
          <p className="text-sm text-gray-600">
            Information automatically populated from the audit program
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium text-gray-700">Program Title</Label>
              <Input
                value={context?.program?.title || ''}
                readOnly
                className="mt-1 bg-gray-50 cursor-not-allowed"
              />
            </div>
            <div>
              <Label className="text-sm font-medium text-gray-700">Audit Type</Label>
              <Input
                value={context?.audit?.type?.replace(/_/g, ' ') || ''}
                readOnly
                className="mt-1 bg-gray-50 cursor-not-allowed"
              />
            </div>
            <div>
              <Label className="text-sm font-medium text-gray-700">Audit Number</Label>
              <Input
                value={context?.audit?.auditNo?.toString() || ''}
                readOnly
                className="mt-1 bg-gray-50 cursor-not-allowed"
              />
            </div>
            <div>
              <Label className="text-sm font-medium text-gray-700">Program Status</Label>
              <div className="mt-1">
                <Badge variant="outline" className="bg-gray-50">
                  {context?.program?.status?.replace(/_/g, ' ') || ''}
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Schedule Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <Calendar className="h-5 w-5 text-purple-600" />
            Schedule Information
          </CardTitle>
          <p className="text-sm text-gray-600">
            Review and adjust the planned schedule for this audit
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {/* Current Audit Dates */}
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-3">Current Audit Dates</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-600">Audit Start Date</Label>
                  <Input
                    value={context?.audit?.auditDateFrom ? new Date(context.audit.auditDateFrom).toLocaleDateString() : 'Not set'}
                    readOnly
                    className="mt-1 bg-gray-50 cursor-not-allowed"
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-600">Audit End Date</Label>
                  <Input
                    value={context?.audit?.auditDateTo ? new Date(context.audit.auditDateTo).toLocaleDateString() : 'Not set'}
                    readOnly
                    className="mt-1 bg-gray-50 cursor-not-allowed"
                  />
                </div>
              </div>
            </div>

            {/* Team Appointment Dates */}
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-3">Team Appointment Dates</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-600">Team Leader Appointment</Label>
                  <Input
                    value={context?.audit?.teamLeaderAppointmentDate ? new Date(context.audit.teamLeaderAppointmentDate).toLocaleDateString() : 'Not set'}
                    readOnly
                    className="mt-1 bg-gray-50 cursor-not-allowed"
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-600">Team Member Appointment</Label>
                  <Input
                    value={context?.audit?.teamMemberAppointmentDate ? new Date(context.audit.teamMemberAppointmentDate).toLocaleDateString() : 'Not set'}
                    readOnly
                    className="mt-1 bg-gray-50 cursor-not-allowed"
                  />
                </div>
              </div>
            </div>

            {/* Follow-up Dates */}
            {(context?.audit?.followUpDateFrom || context?.audit?.followUpDateTo) && (
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-3">Follow-up Dates</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Follow-up Start</Label>
                    <Input
                      value={context?.audit?.followUpDateFrom ? new Date(context.audit.followUpDateFrom).toLocaleDateString() : 'Not set'}
                      readOnly
                      className="mt-1 bg-gray-50 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Follow-up End</Label>
                    <Input
                      value={context?.audit?.followUpDateTo ? new Date(context.audit.followUpDateTo).toLocaleDateString() : 'Not set'}
                      readOnly
                      className="mt-1 bg-gray-50 cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Management Review Dates */}
            {(context?.audit?.managementReviewDateFrom || context?.audit?.managementReviewDateTo) && (
              <div>
                <h4 className="text-sm font-medium text-gray-700 mb-3">Management Review Dates</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Review Start</Label>
                    <Input
                      value={context?.audit?.managementReviewDateFrom ? new Date(context.audit.managementReviewDateFrom).toLocaleDateString() : 'Not set'}
                      readOnly
                      className="mt-1 bg-gray-50 cursor-not-allowed"
                    />
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-600">Review End</Label>
                    <Input
                      value={context?.audit?.managementReviewDateTo ? new Date(context.audit.managementReviewDateTo).toLocaleDateString() : 'Not set'}
                      readOnly
                      className="mt-1 bg-gray-50 cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Plan-Specific Dates */}
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-3">Plan-Specific Dates</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="plannedStartDate" className="text-sm font-medium">
                    Planned Start Date
                  </Label>
                  <Input
                    id="plannedStartDate"
                    type="date"
                    value={formData.plannedStartDate || ''}
                    onChange={(e) => handleChange('plannedStartDate', e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="plannedEndDate" className="text-sm font-medium">
                    Planned End Date
                  </Label>
                  <Input
                    id="plannedEndDate"
                    type="date"
                    value={formData.plannedEndDate || ''}
                    onChange={(e) => handleChange('plannedEndDate', e.target.value)}
                    className="mt-1"
                  />
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

    
    </div>
  );
}; 