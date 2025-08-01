'use client';

import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Calendar, 
  Users, 
  ClipboardList, 
  Play, 
  FileText, 
  BarChart3, 
  CheckCircle,
  Clock,
  AlertCircle,
  Target,
  CheckSquare
} from 'lucide-react';

interface AuditPhase {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<any>;
  path: string;
  status: 'completed' | 'active' | 'pending' | 'locked';
  progress?: number;
  badge?: string;
}

interface AuditPhaseNavigationProps {
  auditId: string;
  currentPhase?: string;
  auditStatus?: string;
  teamStatus?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETE';
  planningStatus?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETE';
  executionStatus?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETE';
  findingsStatus?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETE';
  analysisStatus?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETE';
  reportsStatus?: 'PENDING' | 'IN_PROGRESS' | 'COMPLETE';
}

export function AuditPhaseNavigation({ 
  auditId, 
  currentPhase, 
  auditStatus,
  teamStatus = 'PENDING',
  planningStatus = 'PENDING',
  executionStatus = 'PENDING',
  findingsStatus = 'PENDING',
  analysisStatus = 'PENDING',
  reportsStatus = 'PENDING'
}: AuditPhaseNavigationProps) {
  const router = useRouter();
  const pathname = usePathname();

  const phases: AuditPhase[] = [
    {
      id: 'overview',
      title: 'Overview',
      description: 'Audit details and summary',
      icon: Calendar,
      path: `/audits/${auditId}`,
      status: 'completed',
      progress: 100
    },
    {
      id: 'team',
      title: 'Team Management',
      description: 'Assign team members and leaders',
      icon: Users,
      path: `/audits/${auditId}/team`,
      status: teamStatus === 'COMPLETE' ? 'completed' : teamStatus === 'IN_PROGRESS' ? 'active' : 'pending',
      progress: teamStatus === 'COMPLETE' ? 100 : teamStatus === 'IN_PROGRESS' ? 60 : 0,
      badge: teamStatus === 'PENDING' ? 'Setup Required' : teamStatus === 'IN_PROGRESS' ? 'In Progress' : 'Complete'
    },
    {
      id: 'planning',
      title: 'Planning',
      description: 'Planning meetings and audit plan',
      icon: ClipboardList,
      path: `/audits/${auditId}/planning`,
      status: planningStatus === 'COMPLETE' ? 'completed' : planningStatus === 'IN_PROGRESS' ? 'active' : 'pending',
      progress: planningStatus === 'COMPLETE' ? 100 : planningStatus === 'IN_PROGRESS' ? 60 : 0,
      badge: planningStatus === 'PENDING' ? 'Pending' : planningStatus === 'IN_PROGRESS' ? 'In Progress' : 'Complete'
    },
    {
      id: 'execution',
      title: 'Execution',
      description: 'Checklists and fieldwork',
      icon: CheckSquare,
      path: `/audits/${auditId}/execution`,
      status: executionStatus === 'COMPLETE' ? 'completed' : executionStatus === 'IN_PROGRESS' ? 'active' : 'pending',
      progress: executionStatus === 'COMPLETE' ? 100 : executionStatus === 'IN_PROGRESS' ? 60 : 0,
      badge: executionStatus === 'PENDING' ? 'Pending' : executionStatus === 'IN_PROGRESS' ? 'In Progress' : 'Complete'
    },
    {
      id: 'findings',
      title: 'Findings',
      description: 'Record and categorize findings',
      icon: Target,
      path: `/audits/${auditId}/findings`,
      status: findingsStatus === 'COMPLETE' ? 'completed' : findingsStatus === 'IN_PROGRESS' ? 'active' : 'pending',
      progress: findingsStatus === 'COMPLETE' ? 100 : findingsStatus === 'IN_PROGRESS' ? 60 : 0,
      badge: findingsStatus === 'PENDING' ? 'Pending' : findingsStatus === 'IN_PROGRESS' ? 'In Progress' : 'Complete'
    },
    {
      id: 'analysis',
      title: 'Analysis',
      description: 'Department and audit level analysis',
      icon: BarChart3,
      path: `/audits/${auditId}/analysis`,
      status: analysisStatus === 'COMPLETE' ? 'completed' : analysisStatus === 'IN_PROGRESS' ? 'active' : 'pending',
      progress: analysisStatus === 'COMPLETE' ? 100 : analysisStatus === 'IN_PROGRESS' ? 60 : 0,
      badge: analysisStatus === 'PENDING' ? 'Pending' : analysisStatus === 'IN_PROGRESS' ? 'In Progress' : 'Complete'
    },
    {
      id: 'reports',
      title: 'Reports',
      description: 'Generate audit reports',
      icon: FileText,
      path: `/audits/${auditId}/reports`,
      status: reportsStatus === 'COMPLETE' ? 'completed' : reportsStatus === 'IN_PROGRESS' ? 'active' : 'pending',
      progress: reportsStatus === 'COMPLETE' ? 100 : reportsStatus === 'IN_PROGRESS' ? 60 : 0,
      badge: reportsStatus === 'PENDING' ? 'Pending' : reportsStatus === 'IN_PROGRESS' ? 'In Progress' : 'Complete'
    }
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'active':
        return <Play className="h-4 w-4 text-blue-600" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case 'locked':
        return <AlertCircle className="h-4 w-4 text-gray-400" />;
      default:
        return <Clock className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
      case 'active':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400';
      case 'locked':
        return 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400';
      default:
        return 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400';
    }
  };

  const handlePhaseClick = (phase: AuditPhase) => {
    if (phase.status !== 'locked') {
      router.push(phase.path);
    }
  };

  return (
    <Card className="mb-6">
      <CardContent className="p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          {phases.map((phase, index) => {
            const IconComponent = phase.icon;
            const isActive = pathname === phase.path;
            const isClickable = phase.status !== 'locked';
            
            return (
              <div key={phase.id} className="flex-1">
                <Button
                  variant={isActive ? "default" : "ghost"}
                  className={`w-full h-auto p-4 flex flex-col items-center gap-2 transition-all duration-200 ${
                    isClickable ? 'hover:bg-blue-50 dark:hover:bg-blue-900/20' : 'cursor-not-allowed opacity-60'
                  }`}
                  onClick={() => handlePhaseClick(phase)}
                  disabled={!isClickable}
                >
                  <div className="flex items-center gap-2">
                    <IconComponent className="h-5 w-5" />
                    {getStatusIcon(phase.status)}
                  </div>
                  
                  <div className="text-center">
                    <h3 className="font-medium text-sm">{phase.title}</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {phase.description}
                    </p>
                  </div>
                  
                  {phase.progress !== undefined && (
                    <div className="w-full mt-2">
                      <div className="flex justify-between text-xs text-gray-500 mb-1">
                        <span>Progress</span>
                        <span>{phase.progress}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-1.5 dark:bg-gray-700">
                        <div 
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            phase.status === 'completed' ? 'bg-green-500' :
                            phase.status === 'active' ? 'bg-blue-500' :
                            phase.status === 'pending' ? 'bg-yellow-500' : 'bg-gray-300'
                          }`}
                          style={{ width: `${phase.progress}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                  
                  <Badge className={`text-xs ${getStatusColor(phase.status)}`}>
                    {phase.badge || (phase.status.charAt(0).toUpperCase() + phase.status.slice(1))}
                  </Badge>
                </Button>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
} 