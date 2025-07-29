'use client';
import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  RefreshCw, 
  Archive, 
  CheckCircle, 
  AlertCircle, 
  FileText,
  Users,
  Clock,
  TrendingUp
} from "lucide-react";

export function ChangeRequestWorkflowSummary() {
  const workflowSteps = [
    {
      step: 1,
      title: "Submit Change Request",
      description: "User submits a change request with proposed modifications",
      icon: <FileText className="h-5 w-5 text-blue-600" />,
      status: "completed"
    },
    {
      step: 2,
      title: "HOD Review",
      description: "Head of Department reviews and approves the change request",
      icon: <Users className="h-5 w-5 text-yellow-600" />,
      status: "completed"
    },
    {
      step: 3,
      title: "MR Application",
      description: "Management Representative applies changes and uploads new version",
      icon: <RefreshCw className="h-5 w-5 text-green-600" />,
      status: "completed"
    },
    {
      step: 4,
      title: "Version Management",
      description: "Previous version archived, new version becomes active",
      icon: <Archive className="h-5 w-5 text-purple-600" />,
      status: "completed"
    },
    {
      step: 5,
      title: "User Notification",
      description: "All users notified about the updated document",
      icon: <TrendingUp className="h-5 w-5 text-indigo-600" />,
      status: "completed"
    }
  ];

  const improvements = [
    {
      title: "Automatic Version Archiving",
      description: "Previous versions are automatically archived when new versions are applied",
      icon: <Archive className="h-4 w-4 text-green-600" />,
      benefit: "Clean version history"
    },
    {
      title: "Visual Indicators",
      description: "Recently updated documents are highlighted with green indicators",
      icon: <CheckCircle className="h-4 w-4 text-green-600" />,
      benefit: "Easy identification"
    },
    {
      title: "Enhanced Notifications",
      description: "Specific notifications for change request updates with version numbers",
      icon: <AlertCircle className="h-4 w-4 text-blue-600" />,
      benefit: "Better user awareness"
    },
    {
      title: "Improved Filtering",
      description: "Filter to show only recently updated documents",
      icon: <RefreshCw className="h-4 w-4 text-purple-600" />,
      benefit: "Quick access to updates"
    }
  ];

  return (
    <div className="space-y-6">
      {/* Workflow Overview */}
      <Card className="border-0 shadow-sm bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <RefreshCw className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            Change Request Workflow
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-sm text-gray-700 dark:text-gray-300">
              The document change request workflow has been enhanced to provide better version management and user experience.
            </p>
            
            {/* Workflow Steps */}
            <div className="space-y-3">
              {workflowSteps.map((step, index) => (
                <div key={step.step} className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-100 dark:bg-green-900/20 flex items-center justify-center">
                    <span className="text-sm font-medium text-green-700 dark:text-green-400">
                      {step.step}
                    </span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {step.icon}
                      <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                        {step.title}
                      </h4>
                      <Badge className="bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400 text-xs">
                        {step.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                      {step.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Key Improvements */}
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
            Key Improvements
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {improvements.map((improvement, index) => (
              <div key={index} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0">
                    {improvement.icon}
                  </div>
                  <div className="flex-1">
                    <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                      {improvement.title}
                    </h4>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">
                      {improvement.description}
                    </p>
                    <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400 text-xs">
                      {improvement.benefit}
                    </Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* User Benefits */}
      <Card className="border-0 shadow-sm bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-900/20 dark:to-emerald-900/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Users className="h-5 w-5 text-green-600 dark:text-green-400" />
            User Benefits
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                Clear Version History
              </h4>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Easy to see which versions are current and which are archived
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <RefreshCw className="h-6 w-6 text-blue-600" />
              </div>
              <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                Quick Updates
              </h4>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Recently updated documents are highlighted for quick identification
              </p>
            </div>
            <div className="text-center">
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/20 rounded-full flex items-center justify-center mx-auto mb-3">
                <AlertCircle className="h-6 w-6 text-purple-600" />
              </div>
              <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                Better Notifications
              </h4>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Specific notifications about document updates with version information
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 