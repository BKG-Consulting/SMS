"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  Target, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  FileText,
  TrendingUp,
  Calendar,
  ClipboardList,
  Bell
} from "lucide-react";

interface DashboardOverviewProps {
  overviewData: {
    totalAssignments: { value: number; growthRate: number };
    activeAssignments: { value: number; growthRate: number };
    totalFindings: { value: number; growthRate: number };
    openFindings: { value: number; growthRate: number };
    criticalFindings: { value: number; growthRate: number };
    totalCorrectiveActions: { value: number; growthRate: number };
    openActions: { value: number; growthRate: number };
    overdueActions: { value: number; growthRate: number };
    totalChecklists: { value: number; growthRate: number };
    completedChecklists: { value: number; growthRate: number };
    upcomingMeetings: { value: number; growthRate: number };
    unreadNotifications: { value: number; growthRate: number };
  };
}

export default function DashboardOverview({ overviewData }: DashboardOverviewProps) {
  const cards = [
    {
      title: "Active Audit Assignments",
      value: overviewData.activeAssignments.value,
      description: "Current audit assignments",
      icon: Users,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200",
      growthRate: overviewData.activeAssignments.growthRate,
      badge: overviewData.totalAssignments.value > 0 ? `${Math.round((overviewData.activeAssignments.value / overviewData.totalAssignments.value) * 100)}% Active` : "No Assignments"
    },
    {
      title: "Open Findings",
      value: overviewData.openFindings.value,
      description: "Findings requiring attention",
      icon: AlertTriangle,
      color: "text-orange-600",
      bgColor: "bg-orange-50",
      borderColor: "border-orange-200",
      growthRate: overviewData.openFindings.growthRate,
      badge: overviewData.criticalFindings.value > 0 ? `${overviewData.criticalFindings.value} Critical` : "All Resolved"
    },
    {
      title: "Overdue Actions",
      value: overviewData.overdueActions.value,
      description: "Corrective actions past due",
      icon: Clock,
      color: "text-red-600",
      bgColor: "bg-red-50",
      borderColor: "border-red-200",
      growthRate: overviewData.overdueActions.growthRate,
      badge: overviewData.overdueActions.value > 0 ? "Requires Immediate Attention" : "All On Track"
    },
    {
      title: "Checklist Completion",
      value: overviewData.completedChecklists.value,
      description: "Completed audit checklists",
      icon: CheckCircle,
      color: "text-green-600",
      bgColor: "bg-green-50",
      borderColor: "border-green-200",
      growthRate: overviewData.completedChecklists.growthRate,
      badge: overviewData.totalChecklists.value > 0 ? `${Math.round((overviewData.completedChecklists.value / overviewData.totalChecklists.value) * 100)}% Complete` : "No Checklists"
    },
    {
      title: "Upcoming Meetings",
      value: overviewData.upcomingMeetings.value,
      description: "Scheduled planning meetings",
      icon: Calendar,
      color: "text-purple-600",
      bgColor: "bg-purple-50",
      borderColor: "border-purple-200",
      growthRate: overviewData.upcomingMeetings.growthRate,
      badge: overviewData.upcomingMeetings.value > 0 ? "Meetings Scheduled" : "No Upcoming Meetings"
    },
    {
      title: "Unread Notifications",
      value: overviewData.unreadNotifications.value,
      description: "Pending notifications",
      icon: Bell,
      color: "text-indigo-600",
      bgColor: "bg-indigo-50",
      borderColor: "border-indigo-200",
      growthRate: overviewData.unreadNotifications.growthRate,
      badge: overviewData.unreadNotifications.value > 0 ? "Requires Review" : "All Caught Up"
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <Card key={index} className={`${card.borderColor} ${card.bgColor}`}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                {card.title}
              </CardTitle>
              <Icon className={`h-4 w-4 ${card.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {card.value}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {card.description}
              </p>
              <div className="flex items-center justify-between mt-2">
                <Badge 
                  variant={card.value > 0 ? "default" : "secondary"}
                  className={`text-xs ${card.value > 0 ? card.color : "text-gray-500"}`}
                >
                  {card.badge}
                </Badge>
                {card.growthRate !== 0 && (
                  <div className="flex items-center text-xs">
                    <TrendingUp className={`h-3 w-3 mr-1 ${card.growthRate > 0 ? "text-green-500" : "text-red-500"}`} />
                    <span className={card.growthRate > 0 ? "text-green-500" : "text-red-500"}>
                      {Math.abs(card.growthRate)}%
                    </span>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
