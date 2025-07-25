"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Bell, 
  CheckCircle, 
  Clock,
  AlertTriangle,
  Shield,
  FileText,
  Building,
  User,
  Calendar,
  ExternalLink
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { toast } from "sonner";

interface MockNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  metadata: {
    auditId: string;
    department: string;
    auditTitle: string;
    findingsCount: number;
  };
  createdAt: string;
  isRead: boolean;
}

export default function HODDashboard() {
  const router = useRouter();
  const { user } = useAuthStore();
  const [notifications, setNotifications] = useState<MockNotification[]>([]);

  // Simulate receiving notifications
  useEffect(() => {
    // Sample notification for demonstration
    const sampleNotification: MockNotification = {
      id: 'hod-findings-audit-123-IT-12345',
      type: 'FINDINGS_COMMITTED_FOR_REVIEW',
      title: 'Findings Review Required',
      message: '3 findings from Quality Management System Audit require your review and approval for the IT Department.',
      metadata: {
        auditId: 'audit-123',
        department: 'IT Department',
        auditTitle: 'Quality Management System Audit',
        findingsCount: 3
      },
      createdAt: new Date().toISOString(),
      isRead: false
    };

    setNotifications([sampleNotification]);
  }, []);

  const handleNotificationClick = (notification: MockNotification) => {
    // Mark as read
    setNotifications(prev => 
      prev.map(n => n.id === notification.id ? { ...n, isRead: true } : n)
    );

    // Route to findings review page
    const { auditId, department } = notification.metadata;
    const params = new URLSearchParams();
    params.set('auditId', auditId);
    params.set('department', department);
    
    router.push(`/hod/findings-review?${params.toString()}`);
  };

  const simulateNewNotification = () => {
    const newNotification: MockNotification = {
      id: `hod-findings-audit-456-HR-${Date.now()}`,
      type: 'FINDINGS_COMMITTED_FOR_REVIEW',
      title: 'New Findings Review Required',
      message: '2 findings from Environmental Management Audit require your review and approval for the HR Department.',
      metadata: {
        auditId: 'audit-456',
        department: 'HR Department',
        auditTitle: 'Environmental Management Audit',
        findingsCount: 2
      },
      createdAt: new Date().toISOString(),
      isRead: false
    };

    setNotifications(prev => [newNotification, ...prev]);
    toast.success("New findings review notification received!");
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-lg bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
          <CardHeader className="bg-gradient-to-r from-[#00A79D]/10 to-[#EF8201]/10 border-b border-slate-200/60 dark:border-slate-800/60">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="bg-[#00A79D]/10 p-3 rounded-xl">
                  <Shield className="h-8 w-8 text-[#00A79D]" />
                </div>
                <div>
                  <CardTitle className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                    HOD Dashboard
                  </CardTitle>
                  <p className="text-slate-600 dark:text-slate-400 mt-1">
                    Welcome back, {user?.firstName || 'Head of Department'}
                  </p>
                </div>
              </div>
              
              <div className="text-right">
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  Pending Reviews
                </div>
                <div className="text-2xl font-bold text-[#00A79D]">
                  {unreadCount}
                </div>
              </div>
            </div>
          </CardHeader>
        </Card>

        {/* Demo Button */}
        <Card className="border-blue-200/60 dark:border-blue-800/60 bg-blue-50/50 dark:bg-blue-900/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium text-blue-900 dark:text-blue-100 mb-1">
                  Demo Workflow
                </h3>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  Simulate receiving a new findings review notification
                </p>
              </div>
              <Button 
                onClick={simulateNewNotification}
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                Simulate Notification
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card className="border-slate-200/60 dark:border-slate-800/60 shadow-lg">
          <CardHeader className="border-b border-slate-200/60 dark:border-slate-800/60">
            <div className="flex items-center gap-3">
              <div className="bg-amber-100 dark:bg-amber-900/30 p-2 rounded-lg">
                <Bell className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <CardTitle className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Findings Review Notifications
                </CardTitle>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Click on any notification to review and approve/reject findings
                </p>
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="p-0">
            {notifications.length === 0 ? (
              <div className="p-8 text-center">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-2">
                  All Caught Up!
                </h3>
                <p className="text-slate-600 dark:text-slate-400">
                  No findings are pending your review at this time.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`p-6 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer transition-all duration-200 ${
                      !notification.isRead ? 'bg-blue-50/50 dark:bg-blue-900/20' : ''
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <div className="bg-amber-100 dark:bg-amber-900/30 p-2 rounded-lg flex-shrink-0">
                        <FileText className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className={`font-semibold text-slate-900 dark:text-slate-100 ${
                            !notification.isRead ? 'font-bold' : ''
                          }`}>
                            {notification.title}
                          </h4>
                          {!notification.isRead && (
                            <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
                          )}
                          <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">
                            Review Required
                          </Badge>
                        </div>
                        
                        <p className="text-slate-600 dark:text-slate-400 mb-3 leading-relaxed">
                          {notification.message}
                        </p>
                        
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-slate-600 dark:text-slate-400 mb-3">
                          <div className="flex items-center gap-2">
                            <Building className="h-4 w-4" />
                            <span>{notification.metadata.department}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4" />
                            <span>{notification.metadata.findingsCount} findings</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            <span>{new Date(notification.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                            <Clock className="h-4 w-4" />
                            <span>Requires immediate attention</span>
                          </div>
                          
                          <div className="flex items-center gap-2 text-sm text-[#00A79D] font-medium">
                            <ExternalLink className="h-4 w-4" />
                            <span>Click to review</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Workflow Info */}
        <Card className="border-green-200/60 dark:border-green-800/60 bg-green-50/50 dark:bg-green-900/20">
          <CardContent className="p-6">
            <div className="flex items-start gap-4">
              <div className="bg-green-100 dark:bg-green-900/30 p-3 rounded-lg">
                <CheckCircle className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <h3 className="font-semibold text-green-900 dark:text-green-100 mb-2">
                  Workflow Process
                </h3>
                <div className="space-y-2 text-sm text-green-800 dark:text-green-200">
                  <p>1. <strong>Notification Received:</strong> When audit findings are committed for review, you receive a notification</p>
                  <p>2. <strong>Click to Review:</strong> Click on the notification to be routed to the findings review page</p>
                  <p>3. <strong>Review & Decision:</strong> Review each finding and either accept or reject with optional feedback</p>
                  <p>4. <strong>Audit Team Notified:</strong> Your decisions are automatically communicated back to the audit team</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
