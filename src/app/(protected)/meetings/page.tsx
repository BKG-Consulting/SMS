"use client";

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, FileText } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/auth-context";
import { usePermissionCheck } from "@/hooks/usePermissionCheck";
import { auditProgramService } from "@/api/auditProgramService";
import { getMeetings, getMeetingStats, type Meeting, type MeetingStats } from "@/api/meetingsService";

import MeetingsFilters from "@/components/meetings/MeetingsFilters";
import MeetingsList from "@/components/meetings/MeetingsList";
import MeetingsPageSkeleton from "@/components/meetings/MeetingsPageSkeleton";

interface AuditProgram {
  id: string;
  title: string;
  status: string;
  audits: Array<{
    id: string;
    auditNo: number;
    title: any;
    status: string;
  }>;
}

export default function MeetingsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, token } = useAuth();
  const { hasPermission, getCachedPermission, isLoadingPermission } = usePermissionCheck();
  
  // State
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [auditPrograms, setAuditPrograms] = useState<AuditProgram[]>([]);
  const [stats, setStats] = useState<MeetingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState(searchParams.get('type') || 'all');
  const [auditFilter, setAuditFilter] = useState(searchParams.get('auditId') || 'all');

  // Permission states for conditional rendering
  const [canCreateMeetings, setCanCreateMeetings] = useState<boolean | null>(null);
  const [canViewMeetings, setCanViewMeetings] = useState<boolean | null>(null);
  const [canUpdateMeetings, setCanUpdateMeetings] = useState<boolean | null>(null);

  useEffect(() => {
    if (token) {
      checkPermissions();
      fetchAuditPrograms();
    }
  }, [token]);

  useEffect(() => {
    if (token && canViewMeetings) {
      fetchMeetings();
      fetchStats();
    }
  }, [token, canViewMeetings]);

  // Check permissions on mount
  const checkPermissions = async () => {
    try {
      const [createPermission, viewPermission, updatePermission] = await Promise.all([
        hasPermission('meeting:create'),
        hasPermission('meeting:read'),
        hasPermission('meeting:update')
      ]);
      
      setCanCreateMeetings(createPermission);
      setCanViewMeetings(viewPermission);
      setCanUpdateMeetings(updatePermission);
    } catch (error) {
      console.error('Error checking permissions:', error);
      // Default to false on error
      setCanCreateMeetings(false);
      setCanViewMeetings(false);
      setCanUpdateMeetings(false);
    }
  };

  const fetchAuditPrograms = async () => {
    if (!token) return;
    
    try {
      const response = await auditProgramService.getAuditPrograms({
        includeAudits: true,
        includeCreator: false
      });
      // Transform the data to match our interface
      const transformedPrograms: AuditProgram[] = response.data.map(program => ({
        id: program.id,
        title: program.title,
        status: program.status,
        audits: program.audits?.map(audit => ({
          id: audit.id,
          auditNo: audit.auditNo,
          title: audit.auditNo?.toString() || 'Unknown',
          status: audit.status
        })) || []
      }));
      setAuditPrograms(transformedPrograms);
    } catch (error) {
      console.error('Failed to fetch audit programs:', error);
      toast.error('Failed to load audit programs');
    }
  };

  const fetchMeetings = async () => {
    if (!token) return;
    
    setLoading(true);
    try {
      const response = await getMeetings({
        type: typeFilter !== 'all' ? typeFilter.toUpperCase() : undefined,
        status: statusFilter !== 'all' ? statusFilter.toUpperCase() : undefined
      }, token);
      
      setMeetings(response.data);
    } catch (error) {
      console.error('Error fetching meetings:', error);
      toast.error('Failed to fetch meetings');
      setMeetings([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    if (!token) return;
    
    try {
      const stats = await getMeetingStats(token);
      setStats(stats);
    } catch (error) {
      console.error('Error fetching meeting stats:', error);
      toast.error('Failed to fetch meeting statistics');
    }
  };

  const handleCreateMeeting = () => {
    router.push('/meetings/create');
  };

  const handleViewMeeting = (meeting: Meeting) => {
    if (!meeting.audit?.id) return;
    
    // Route to appropriate meeting page based on type
    const basePath = `/audits/${meeting.audit.auditProgram?.id}/${meeting.audit.id}`;
    
    switch (meeting.type) {
      case 'OPENING':
        router.push(`${basePath}/opening-meeting`);
        break;
      case 'CLOSING':
        router.push(`${basePath}/closing-meeting`);
        break;
      case 'PLANNING':
        router.push(`${basePath}/planning-meeting`);
        break;
      case 'MANAGEMENT_REVIEW':
        router.push(`${basePath}/management-review`);
        break;
      default:
        router.push(`${basePath}/meetings`);
    }
  };

  // Filter meetings based on search and filters
  const filteredMeetings = meetings.filter(meeting => {
    const matchesSearch = searchTerm === '' || 
      meeting.audit?.auditNo?.toString().toLowerCase().includes(searchTerm.toLowerCase()) ||
      meeting.audit?.auditProgram?.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      meeting.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      meeting.notes?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || meeting.status === statusFilter.toUpperCase();
    const matchesType = typeFilter === 'all' || meeting.type === typeFilter.toUpperCase();
    const matchesAudit = auditFilter === 'all' || meeting.audit?.id === auditFilter;
    
    return matchesSearch && matchesStatus && matchesType && matchesAudit;
  });

  // Show skeleton while checking permissions
  if (canViewMeetings === null || isLoadingPermission('meeting:read')) {
    return <MeetingsPageSkeleton />;
  }

  // Show access denied if user doesn't have view permission
  if (!canViewMeetings) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Access Denied</h3>
          <p className="text-gray-600">You don't have permission to view meetings.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Meetings</h1>
          <p className="text-gray-600">
            {auditFilter !== 'all' 
              ? `Showing meetings for Audit #${auditFilter}`
              : 'Manage and track all audit meetings'
            }
          </p>
          {auditFilter !== 'all' && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setAuditFilter('all')}
              className="mt-2"
            >
              Clear Audit Filter
            </Button>
          )}
        </div>
        {canCreateMeetings === null ? (
          // Loading state - show skeleton button
          <Skeleton className="h-10 w-32" />
        ) : canCreateMeetings ? (
          // Show button if user has permission
          <Button onClick={handleCreateMeeting} className="bg-green-600 hover:bg-green-700">
            <Plus className="h-4 w-4 mr-2" />
            Create Meeting
          </Button>
        ) : null}
      </div>


      {/* Filters */}
      <MeetingsFilters
        searchTerm={searchTerm}
        statusFilter={statusFilter}
        typeFilter={typeFilter}
        auditFilter={auditFilter}
        auditPrograms={auditPrograms}
        onSearchChange={setSearchTerm}
        onStatusChange={setStatusFilter}
        onTypeChange={setTypeFilter}
        onAuditChange={setAuditFilter}
      />

      {/* Meetings List */}
      <MeetingsList
        meetings={filteredMeetings}
        loading={loading}
        canUpdateMeetings={canUpdateMeetings || false}
        onViewMeeting={handleViewMeeting}
      />
    </div>
  );
} 