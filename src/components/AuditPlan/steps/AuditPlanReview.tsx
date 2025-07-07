import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  CheckCircle, 
  AlertCircle,
  FileText,
  Target,
  Search,
  Calendar,
  Clock,
  User
} from 'lucide-react';
import { useAuditPlanStore } from '@/store/auditPlanStore';

export const AuditPlanReview: React.FC = () => {
  const { formData, context, isSubmitting, submitPlan } = useAuditPlanStore();

  const handleSubmit = async () => {
    if (context?.audit?.id) {
      // You'll need to pass the access token here - this should come from your auth context
      const accessToken = ''; // TODO: Get from auth context
      await submitPlan(context.audit.id, accessToken);
    }
  };

  const getCompletionStatus = () => {
    const requiredFields = [
      formData.description,
      formData.objectives.length > 0,
      formData.scope.length > 0,
      formData.criteria.length > 0,
      formData.methods.length > 0,
      (formData.timetable?.length || 0) > 0
    ];
    
    const completed = requiredFields.filter(Boolean).length;
    const total = requiredFields.length;
    const percentage = Math.round((completed / total) * 100);
    
    return { completed, total, percentage };
  };

  const completionStatus = getCompletionStatus();

  const getValidationErrors = () => {
    const errors: string[] = [];
    
    if (!formData.description) {
      errors.push('Audit plan description is required');
    }
    if (formData.objectives.length === 0) {
      errors.push('At least one audit objective is required');
    }
    if (formData.scope.length === 0) {
      errors.push('At least one scope item is required');
    }
    if (formData.criteria.length === 0) {
      errors.push('At least one audit criteria is required');
    }
    if (formData.methods.length === 0) {
      errors.push('At least one audit method is required');
    }
    if ((formData.timetable?.length || 0) === 0) {
      errors.push('At least one schedule item is required');
    }
    
    return errors;
  };

  const validationErrors = getValidationErrors();
  const isValid = validationErrors.length === 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-blue-600" />
            Review & Submit Audit Plan
          </CardTitle>
          <p className="text-sm text-gray-600">
            Review all the information before submitting your audit plan. 
            Ensure all required fields are completed and information is accurate.
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {/* Completion Status */}
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-gray-900">Completion Status</h4>
                <Badge variant={completionStatus.percentage === 100 ? "default" : "secondary"}>
                  {completionStatus.percentage}% Complete
                </Badge>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${completionStatus.percentage}%` }}
                ></div>
              </div>
              <p className="text-sm text-gray-600 mt-2">
                {completionStatus.completed} of {completionStatus.total} required sections completed
              </p>
            </div>

            {/* Validation Errors */}
            {validationErrors.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-red-800 mb-2">Please fix the following issues:</h4>
                    <ul className="space-y-1 text-red-700">
                      {validationErrors.map((error, index) => (
                        <li key={index} className="text-sm">• {error}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Plan Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <FileText className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="text-sm font-medium text-gray-700">Description</p>
                      <p className="text-sm text-gray-600">
                        {formData.description ? '✓ Provided' : '✗ Missing'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <Target className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="text-sm font-medium text-gray-700">Objectives</p>
                      <p className="text-sm text-gray-600">
                        {formData.objectives.length} defined
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <Search className="h-5 w-5 text-purple-600" />
                    <div>
                      <p className="text-sm font-medium text-gray-700">Scope</p>
                      <p className="text-sm text-gray-600">
                        {formData.scope.length} items
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <CheckCircle className="h-5 w-5 text-orange-600" />
                    <div>
                      <p className="text-sm font-medium text-gray-700">Criteria</p>
                      <p className="text-sm text-gray-600">
                        {formData.criteria.length} defined
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <Search className="h-5 w-5 text-indigo-600" />
                    <div>
                      <p className="text-sm font-medium text-gray-700">Methods</p>
                      <p className="text-sm text-gray-600">
                        {formData.methods.length} defined
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <Calendar className="h-5 w-5 text-pink-600" />
                    <div>
                      <p className="text-sm font-medium text-gray-700">Schedule</p>
                      <p className="text-sm text-gray-600">
                        {formData.timetable?.length || 0} activities
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Context Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Audit Context</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-700">Program</p>
                    <p className="text-sm text-gray-600">{context?.program?.title}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700">Audit Type</p>
                    <p className="text-sm text-gray-600">{context?.audit?.type?.replace(/_/g, ' ')}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700">Audit Number</p>
                    <p className="text-sm text-gray-600">{context?.audit?.auditNo}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-700">Status</p>
                    <Badge variant="outline">
                      {context?.program?.status?.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Submit Section */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Submit Audit Plan</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                      <div className="text-sm text-blue-800">
                        <h4 className="font-medium mb-1">Before submitting, please ensure:</h4>
                        <ul className="space-y-1 text-blue-700">
                          <li>• All required information is complete and accurate</li>
                          <li>• Objectives align with the audit scope</li>
                          <li>• Schedule is realistic and achievable</li>
                          <li>• All team members are aware of their responsibilities</li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    <Button
                      onClick={handleSubmit}
                      disabled={!isValid || isSubmitting}
                      className="flex items-center gap-2"
                      size="lg"
                    >
                      <CheckCircle className="h-4 w-4" />
                      {isSubmitting ? 'Submitting...' : 'Submit Audit Plan'}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}; 