'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { useAuditPrograms } from '@/hooks/useAuditPrograms';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { 
  Search, 
  Calendar, 
  Eye, 
  Play, 
  CheckCircle, 
  Clock, 
  AlertCircle,
  Plus,
  Users,
  AlertTriangle,
  FileText,
  Settings,
  ArrowRight,
  Filter,
  RefreshCw,
  Mail
} from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';

interface Meeting {
  id: string;
  type: 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW';
  status: 'UPCOMING' | 'ACTIVE' | 'COMPLETED';
  scheduledAt: string;
  notes?: string;
  venue?: string;
  audit: {
    id: string;
    auditNo: number;
    type: string;
    auditProgram: {
      id: string;
      title: string;
    };
  };
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
  };
  attendances: Array<{
    id: string;
    userId: string;
    present: boolean;
    user: {
      firstName: string;
      lastName: string;
    };
  }>;
  userRole: string;
  isTeamLeader: boolean;
  isTeamMember: boolean;
}

interface MeetingStats {
  total: number;
  byType: {
    PLANNING: number;
    OPENING: number;
    CLOSING: number;
    MANAGEMENT_REVIEW: number;
  };
  byStatus: {
    UPCOMING: number;
    ACTIVE: number;
    COMPLETED: number;
  };
  upcoming: number;
  today: number;
  thisWeek: number;
}

type MeetingType = 'PLANNING' | 'OPENING' | 'CLOSING' | 'MANAGEMENT_REVIEW';

export default function MeetingsManagementPage() {
  const router = useRouter();
  const { user, accessToken } = useAuthStore();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [stats, setStats] = useState<MeetingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedProgramId, setSelectedProgramId] = useState<string>('');
  const [selectedAuditId, setSelectedAuditId] = useState<string>('');
  const [selectedMeetingType, setSelectedMeetingType] = useState<MeetingType>('PLANNING');
  const [availableAudits, setAvailableAudits] = useState<any[]>([]);
  const [eligibilityCheck, setEligibilityCheck] = useState<any>(null);
  const [creatingMeeting, setCreatingMeeting] = useState(false);
  const [loadingAvailableAudits, setLoadingAvailableAudits] = useState(false);
  
  // Management Review meeting details
  const [meetingStartTime, setMeetingStartTime] = useState('');
  const [meetingEndTime, setMeetingEndTime] = useState('');
  const [meetingVenue, setMeetingVenue] = useState('');
  
  // Track existing meetings for each audit
  const [existingMeetings, setExistingMeetings] = useState<Record<string, MeetingType[]>>({});

  // Check for URL parameters to pre-populate meeting creation
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const createType = urlParams.get('create');
    const programId = urlParams.get('programId');
    const auditId = urlParams.get('auditId');
    
    if (createType && programId && auditId) {
      setSelectedMeetingType(createType as MeetingType);
      setSelectedProgramId(programId);
      setSelectedAuditId(auditId);
      setShowCreateModal(true);
      
      // Clean up URL parameters
      const newUrl = new URL(window.location.href);
      newUrl.searchParams.delete('create');
      newUrl.searchParams.delete('programId');
      newUrl.searchParams.delete('auditId');
      window.history.replaceState({}, '', newUrl.toString());
    }
  }, []);



  const { 
    programs, 
    loading: programsLoading, 
    error: programsError, 
    refresh 
  } = useAuditPrograms();

  const safePrograms = Array.isArray(programs) ? programs : [];
  
  // Get audits for selected program (same pattern as audits page)
  const selectedProgram = safePrograms.find((p: any) => p.id === selectedProgramId);
  const audits = selectedProgram?.audits || [];
  const auditsLoading = programsLoading || (selectedProgramId && !selectedProgram);
  
  // Helper function to check if current user is team leader for a specific audit (same as audits page)
  const isTeamLeaderForAudit = (auditId: string) => {
    if (!user?.id || !auditId) return false;
    const selectedAudit = audits.find((a: any) => a.id === auditId);
    if (!selectedAudit) {
      console.warn('[isTeamLeaderForAudit] Audit not found for auditId:', auditId, 'in audits:', audits.map((a: any) => a.id));
      return false;
    }
    if (!selectedAudit?.teamMembers) {
      console.warn('[isTeamLeaderForAudit] No teamMembers for audit:', selectedAudit);
      return false;
    }
    const isLeader = selectedAudit.teamMembers.some((member: any) => 
      member.user?.id === user.id && member.role === 'TEAM_LEADER'
    );
    console.log('[isTeamLeaderForAudit] user:', user.id, 'audit:', auditId, 'isLeader:', isLeader);
    return isLeader;
  };

  // Check if user can create meetings based on role
  const canCreateMeetings = user?.roles?.some((role: any) => 
    ['MR', 'AUDITOR', 'HOD AUDITOR'].includes(role.name || role)
  ) || user?.defaultRole?.name === 'MR' || user?.defaultRole?.name === 'AUDITOR' || user?.defaultRole?.name === 'HOD AUDITOR';
  
  // Only MR can create Management Review meetings
  const canCreateManagementReview = user?.defaultRole?.name === 'MR' || 
    user?.roles?.some((role: any) => role.name === 'MR');
  
  // Check if current user can create meeting for selected audit
  const canCreateMeetingForSelectedAudit = selectedAuditId ? 
    (selectedMeetingType === 'MANAGEMENT_REVIEW' ? 
      (isTeamLeaderForAudit(selectedAuditId) || canCreateManagementReview) : 
      isTeamLeaderForAudit(selectedAuditId)
    ) : false;
  
  const hasAssignments = meetings.length > 0 || (stats?.total ?? 0) > 0;

  // Build existing meetings map
  const buildExistingMeetingsMap = () => {
    const existingMap: Record<string, MeetingType[]> = {};
    meetings.forEach(meeting => {
      if (!existingMap[meeting.audit.id]) {
        existingMap[meeting.audit.id] = [];
      }
      existingMap[meeting.audit.id].push(meeting.type);
    });
    setExistingMeetings(existingMap);
  };

  // Check if a meeting type already exists for an audit
  const meetingTypeExists = (auditId: string, meetingType: MeetingType) => {
    return existingMeetings[auditId]?.includes(meetingType) || false;
  };

  useEffect(() => {
    if (accessToken) {
      fetchMeetings();
      fetchStats();
    } else {
      setLoading(false);
    }
  }, [accessToken]);

  const fetchMeetings = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/meetings', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch meetings');
      }

      const data = await response.json();
      setMeetings(data.data?.meetings || []);
      
      // Build existing meetings map after fetching meetings
      setTimeout(() => buildExistingMeetingsMap(), 100);
    } catch (error) {
      console.error('Error fetching meetings:', error);
      setMeetings([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/meetings/stats', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to fetch meeting stats');
      }

      const data = await response.json();
      setStats(data.data);
    } catch (error) {
      console.error('Error fetching meeting stats:', error);
      setStats({
        total: 0,
        byType: { PLANNING: 0, OPENING: 0, CLOSING: 0, MANAGEMENT_REVIEW: 0 },
        byStatus: { UPCOMING: 0, ACTIVE: 0, COMPLETED: 0 },
        upcoming: 0,
        today: 0,
        thisWeek: 0
      });
    }
  };

  const handleProgramChange = (programId: string) => {
    setSelectedProgramId(programId);
    setSelectedAuditId('');
    setAvailableAudits([]);
    setEligibilityCheck(null);
    setLoadingAvailableAudits(false);
  };

  const handleMeetingTypeChange = (meetingType: MeetingType) => {
    setSelectedMeetingType(meetingType);
    setSelectedAuditId('');
    setAvailableAudits([]);
    setEligibilityCheck(null);
  };



  const handleAuditSelection = (auditId: string) => {
    setSelectedAuditId(auditId);
    
    if (auditId) {
      // Check if user is team leader for this audit (same pattern as audits page)
      const isTeamLeader = isTeamLeaderForAudit(auditId);
      if (isTeamLeader) {
        setEligibilityCheck({
          canCreate: true,
          reason: 'User is team leader for this audit',
          code: 'ELIGIBLE'
        });
      } else {
        setEligibilityCheck({
          canCreate: false,
          reason: 'Only team leaders can create meetings for this audit',
          code: 'NOT_TEAM_LEADER'
        });
      }
    } else {
      setEligibilityCheck(null);
    }
  };

  const handleCreateMeeting = async () => {
    if (!selectedAuditId || !canCreateMeetingForSelectedAudit) return;
    
    // Get selected audit data
    const selectedAudit = audits.find((a: any) => a.id === selectedAuditId);
    
    // Validate Management Review meeting details
    if (selectedMeetingType === 'MANAGEMENT_REVIEW') {
      if (!meetingStartTime || !meetingEndTime || !meetingVenue) {
        toast.error('Please fill in all Management Review meeting details (start time, end time, venue)');
        return;
      }
    }
    
    setCreatingMeeting(true);
    try {
      const meetingData = {
        venue: selectedMeetingType === 'MANAGEMENT_REVIEW' ? meetingVenue : '',
        notes: '',
        scheduledAt: selectedMeetingType === 'MANAGEMENT_REVIEW' ? 
          new Date(`${audits.find((a: any) => a.id === selectedAuditId)?.managementReviewDate || new Date().toISOString().split('T')[0]}T${meetingStartTime}`).toISOString() : 
          new Date().toISOString(),
        attendance: [],
        customAgendas: [],
        // Management Review specific details
        ...(selectedMeetingType === 'MANAGEMENT_REVIEW' && {
          meetingDate: audits.find((a: any) => a.id === selectedAuditId)?.managementReviewDate || new Date().toISOString().split('T')[0],
          startTime: meetingStartTime,
          endTime: meetingEndTime,
          venue: meetingVenue
        })
      };

      const response = await fetch(`/api/meetings/create/${selectedMeetingType}/${selectedAuditId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(meetingData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create meeting');
      }

      const data = await response.json();
      toast.success(`${selectedMeetingType} meeting created successfully!`);
      
      setShowCreateModal(false);
      setSelectedProgramId('');
      setSelectedAuditId('');
      setSelectedMeetingType('PLANNING');
      setAvailableAudits([]);
      setEligibilityCheck(null);
      setMeetingStartTime('');
      setMeetingEndTime('');
      setMeetingVenue('');
      
      await fetchMeetings();
      await fetchStats();
      
      router.push(`/audit-management/meetings/${data.data.id}`);
      
    } catch (error: any) {
      console.error('Error creating meeting:', error);
      toast.error(error.message || 'Failed to create meeting');
    } finally {
      setCreatingMeeting(false);
    }
  };

  const openCreateModal = () => {
    setShowCreateModal(true);
    setSelectedProgramId('');
    setSelectedAuditId('');
    setSelectedMeetingType('PLANNING');
    setAvailableAudits([]);
    setEligibilityCheck(null);
  };

  const getMeetingTypeIcon = (type: string) => {
    switch (type) {
      case 'PLANNING':
        return <Calendar className="h-5 w-5 text-blue-600" />;
      case 'OPENING':
        return <Play className="h-5 w-5 text-green-600" />;
      case 'CLOSING':
        return <CheckCircle className="h-5 w-5 text-purple-600" />;
      case 'MANAGEMENT_REVIEW':
        return <AlertCircle className="h-5 w-5 text-orange-600" />;
      default:
        return <Calendar className="h-5 w-5 text-gray-600" />;
    }
  };

  const getMeetingTypeBadge = (type: string) => {
    const colors = {
      PLANNING: 'bg-blue-100 text-blue-800 border-blue-200',
      OPENING: 'bg-green-100 text-green-800 border-green-200',
      CLOSING: 'bg-purple-100 text-purple-800 border-purple-200',
      MANAGEMENT_REVIEW: 'bg-orange-100 text-orange-800 border-orange-200'
    };

    return (
      <Badge className={colors[type as keyof typeof colors] || 'bg-gray-100 text-gray-800 border-gray-200'}>
        {type.replace('_', ' ')}
      </Badge>
    );
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      UPCOMING: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      ACTIVE: 'bg-blue-100 text-blue-800 border-blue-200',
      COMPLETED: 'bg-green-100 text-green-800 border-green-200'
    };

    return (
      <Badge className={colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800 border-gray-200'}>
        {status}
      </Badge>
    );
  };

  const formatMeetingDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const filteredMeetings = meetings.filter(meeting => {
    const matchesSearch = meeting.audit.auditProgram.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         meeting.type.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === "all" || meeting.type === typeFilter;
    const matchesStatus = statusFilter === "all" || meeting.status === statusFilter;
    
    return matchesSearch && matchesType && matchesStatus;
  });

  const meetingTypeOptions = [
    { value: 'PLANNING', label: 'Planning Meeting', description: 'Initial audit planning and scope definition' },
    { value: 'OPENING', label: 'Opening Meeting', description: 'Kick-off meeting with auditee' },
    { value: 'CLOSING', label: 'Closing Meeting', description: 'Final meeting to present findings' },
    ...(canCreateManagementReview ? [
      { value: 'MANAGEMENT_REVIEW', label: 'Management Review', description: 'Management review of audit results (MR Only)' }
    ] : [])
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-24 bg-gray-200 rounded"></div>
              ))}
            </div>
            <div className="h-96 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              Meetings Management
            </h1>
            <p className="text-gray-600">
              Manage and participate in all types of audit meetings
            </p>
          </div>
          <div className="flex gap-2">
            {canCreateMeetings && (
              <Button onClick={openCreateModal} className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Create Meeting
              </Button>
            )}
            <Button 
              variant="outline" 
              onClick={() => {
                fetchMeetings();
                fetchStats();
              }}
              className="flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Calendar className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Total Meetings</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-yellow-100 rounded-lg">
                    <Clock className="h-5 w-5 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Upcoming</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.upcoming}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Play className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Active</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.byStatus.ACTIVE}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Completed</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.byStatus.COMPLETED}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Search meetings..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Types</option>
                <option value="PLANNING">Planning</option>
                <option value="OPENING">Opening</option>
                <option value="CLOSING">Closing</option>
                <option value="MANAGEMENT_REVIEW">Management Review</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Status</option>
                <option value="UPCOMING">Upcoming</option>
                <option value="ACTIVE">Active</option>
                <option value="COMPLETED">Completed</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Meetings List */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredMeetings.map((meeting) => (
            <Card key={meeting.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {getMeetingTypeIcon(meeting.type)}
                      <CardTitle className="text-lg">
                        {meeting.type.replace('_', ' ')} Meeting
                      </CardTitle>
                    </div>
                    <div className="flex items-center gap-2">
                      {getMeetingTypeBadge(meeting.type)}
                      {getStatusBadge(meeting.status)}
                      {meeting.isTeamLeader && (
                        <Badge variant="outline" className="text-blue-600 border-blue-200">
                          Team Leader
                        </Badge>
                      )}
                    </div>
                  </div>
                          <div className="flex items-center gap-2">
          {meeting.isTeamLeader && meeting.status === 'UPCOMING' && meeting.attendances.length === 0 && (
            <Badge variant="outline" className="text-orange-600 border-orange-200 bg-orange-50">
              Needs Setup
            </Badge>
          )}
          
          {/* Send Invitations Button - Only for Management Review */}
          {meeting.isTeamLeader && meeting.type === 'MANAGEMENT_REVIEW' && (
            <Button
              onClick={async () => {
                try {
                  const response = await fetch(`/api/meetings/${meeting.id}/send-invitations`, {
                    method: 'POST',
                    headers: {
                      'Authorization': `Bearer ${accessToken}`,
                      'Content-Type': 'application/json',
                    },
                  });

                  if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.message || 'Failed to send invitations');
                  }

                  const data = await response.json();
                  toast.success(data.message || 'Invitations sent successfully!');
                } catch (error: any) {
                  console.error('Error sending invitations:', error);
                  toast.error(error.message || 'Failed to send invitations');
                }
              }}
              variant="outline"
              size="sm"
              className="bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
            >
              <Mail className="h-4 w-4 mr-1" />
              Send Invites
            </Button>
          )}
          
          <Link href={`/audit-management/meetings/${meeting.id}`}>
            <Button 
              variant={meeting.isTeamLeader ? "default" : "ghost"} 
              size="sm"
              className={meeting.isTeamLeader ? "bg-blue-600 hover:bg-blue-700 text-white" : ""}
            >
              <Eye className="h-4 w-4 mr-1" />
              {meeting.isTeamLeader ? "Manage" : "View"}
            </Button>
          </Link>
        </div>
                </div>
              </CardHeader>
              
              <CardContent>
                <CardDescription className="mb-4">
                  <div className="font-medium text-gray-900">
                    Audit #{meeting.audit.auditNo} - {meeting.audit.auditProgram.title}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    {meeting.audit.type.replace('_', ' ')}
                  </div>
                  {/* Show existing meetings for this audit */}
                  {existingMeetings[meeting.audit.id] && existingMeetings[meeting.audit.id].length > 1 && (
                    <div className="flex gap-1 mt-2">
                      <span className="text-xs text-gray-500">Other meetings:</span>
                      {existingMeetings[meeting.audit.id]
                        .filter(type => type !== meeting.type)
                        .map((type) => (
                          <Badge 
                            key={type} 
                            variant="outline" 
                            className="text-xs bg-gray-100 text-gray-600 border-gray-200"
                          >
                            {type.replace('_', ' ')}
                          </Badge>
                        ))}
                    </div>
                  )}
                </CardDescription>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Scheduled:</span>
                    <span className="font-medium">{formatMeetingDate(meeting.scheduledAt)}</span>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Created by:</span>
                    <span className="font-medium">
                      {meeting.createdBy.firstName} {meeting.createdBy.lastName}
                    </span>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Attendees:</span>
                    <span className="font-medium">{meeting.attendances.length}</span>
                  </div>
                  
                  {meeting.isTeamLeader && meeting.status === 'UPCOMING' && meeting.attendances.length === 0 && (
                    <div className="mt-3 p-2 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-xs text-blue-700">
                        📝 Click "Manage" to record attendance and add agenda items
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Empty State */}
        {filteredMeetings.length === 0 && !loading && (
          <div className="text-center py-12">
            <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No meetings found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || typeFilter !== "all" || statusFilter !== "all"
                ? "Try adjusting your search or filter criteria."
                : hasAssignments
                  ? "You don't have any meetings scheduled yet."
                  : "You don't have any audit assignments yet."
              }
            </p>
            {!hasAssignments && (
              <div className="space-y-2">
                <p className="text-sm text-gray-500">
                  To see meetings, you need to be assigned to audit teams.
                </p>
                <Link href="/auditors">
                  <Button variant="outline">
                    View Audit Assignments
                  </Button>
                </Link>
              </div>
            )}
          </div>
        )}

        {/* Create Meeting Modal */}
        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Create New Meeting
              </DialogTitle>
              <DialogDescription>
                Select the meeting type, audit program, and audit to create a new meeting
              </DialogDescription>
            </DialogHeader>
            
            {programsLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin" />
                  <span className="text-slate-600">Loading programs...</span>
                </div>
              </div>
            ) : programsError ? (
              <div className="text-red-500 py-8 text-center">{programsError}</div>
            ) : (
              <div className="space-y-6">
                {/* Meeting Type Selection */}
                <div>
                  <Label htmlFor="meetingType">Meeting Type *</Label>
                  <Select value={selectedMeetingType} onValueChange={(value) => handleMeetingTypeChange(value as MeetingType)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select meeting type" />
                    </SelectTrigger>
                    <SelectContent>
                      {meetingTypeOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          <div>
                            <div className="font-medium">{option.label}</div>
                            <div className="text-xs text-gray-500">{option.description}</div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Audit Program Selection */}
                <div>
                  <Label htmlFor="auditProgram">Audit Program *</Label>
                  <Select value={selectedProgramId} onValueChange={handleProgramChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select an audit program" />
                    </SelectTrigger>
                    <SelectContent>
                      {safePrograms.map((program: any) => (
                        <SelectItem key={program.id} value={program.id}>
                          {program.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Audit Selection */}
                {selectedProgramId && (
                  <div>
                    <Label htmlFor="audit">Audit *</Label>
                    <Select value={selectedAuditId} onValueChange={handleAuditSelection}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select an audit" />
                      </SelectTrigger>
                      <SelectContent>
                        {audits.map((audit: any) => {
                          const isTeamLeader = isTeamLeaderForAudit(audit.id);
                          const existingTypes = existingMeetings[audit.id] || [];
                          const hasExistingMeeting = existingTypes.includes(selectedMeetingType);
                          
                          return (
                            <SelectItem 
                              key={audit.id} 
                              value={audit.id}
                              disabled={hasExistingMeeting}
                            >
                              #{audit.auditNo} - {audit.type?.replace(/_/g, ' ') || 'Unknown Type'}
                              {isTeamLeader ? ' (You are Team Leader)' : ''}
                              {hasExistingMeeting && ` - ${selectedMeetingType} meeting exists`}
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                    {auditsLoading && (
                      <div className="text-xs text-blue-600 mt-2">Loading audits for selected program...</div>
                    )}
                  </div>
                )}

                {/* Team Leader Requirement Message */}
                {selectedAuditId && !canCreateMeetingForSelectedAudit && (
                  <div className="p-4 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                      <p className="text-sm text-amber-700 dark:text-amber-300">
                        {selectedMeetingType === 'MANAGEMENT_REVIEW' 
                          ? 'Only team leaders or MR can create Management Review meetings for this audit.'
                          : 'Only team leaders can create meetings for this audit. Please contact your team leader.'
                        }
                      </p>
                    </div>
                  </div>
                )}

                {/* Management Review Special Note */}
                {selectedMeetingType === 'MANAGEMENT_REVIEW' && (
                  <div className="p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                      <div>
                        <p className="text-sm font-medium text-blue-700 dark:text-blue-300">
                          Management Review Meeting
                        </p>
                        <p className="text-xs text-blue-600 dark:text-blue-400">
                          Invitations will be automatically sent to HODs, PRINCIPAL, HOD AUDITOR, and MR roles.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Management Review Meeting Details Form */}
                {selectedMeetingType === 'MANAGEMENT_REVIEW' && (
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="meetingDate">Meeting Date</Label>
                      <input
                        type="date"
                        id="meetingDate"
                        value={audits.find((a: any) => a.id === selectedAuditId)?.managementReviewDate || ''}
                        disabled
                        className="w-full border border-gray-300 rounded-lg p-3 mt-1 bg-gray-50 text-gray-600"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Date is automatically set from the audit's Management Review date
                      </p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="startTime">Start Time *</Label>
                        <input
                          type="time"
                          id="startTime"
                          value={meetingStartTime}
                          onChange={(e) => setMeetingStartTime(e.target.value)}
                          className="w-full border border-gray-300 rounded-lg p-3 mt-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          required
                        />
                      </div>
                      <div>
                        <Label htmlFor="endTime">End Time *</Label>
                        <input
                          type="time"
                          id="endTime"
                          value={meetingEndTime}
                          onChange={(e) => setMeetingEndTime(e.target.value)}
                          className="w-full border border-gray-300 rounded-lg p-3 mt-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          required
                        />
                      </div>
                    </div>
                    
                    <div>
                      <Label htmlFor="venue">Meeting Venue *</Label>
                      <input
                        type="text"
                        id="venue"
                        value={meetingVenue}
                        onChange={(e) => setMeetingVenue(e.target.value)}
                        placeholder="e.g., Conference Room A, Board Room"
                        className="w-full border border-gray-300 rounded-lg p-3 mt-1 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        required
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
            
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCreateModal(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleCreateMeeting} 
                disabled={!selectedProgramId || !selectedAuditId || !canCreateMeetingForSelectedAudit || creatingMeeting}
              >
                {creatingMeeting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Creating...
                  </>
                ) : !selectedAuditId || !audits.find((a: any) => a.id === selectedAuditId) ? (
                  <>
                    <Calendar className="h-4 w-4 mr-2" />
                    Select a valid audit
                  </>
                ) : !canCreateMeetingForSelectedAudit ? (
                  <>
                    <Calendar className="h-4 w-4 mr-2" />
                    Team Leader Only
                  </>
                ) : (
                  <>
                    Create {selectedMeetingType} Meeting
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
} 