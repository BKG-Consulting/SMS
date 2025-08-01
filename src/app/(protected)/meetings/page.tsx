'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/auth-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, Clock, Users, FileText, Plus, CalendarDays, CheckCircle, AlertCircle } from 'lucide-react';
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
  agendas: Array<{
    id: string;
    agendaText: string;
    discussed: boolean;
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

export default function MeetingsPage() {
  const { user, token: accessToken } = useAuth();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [stats, setStats] = useState<MeetingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    if (accessToken) {
      fetchMeetings();
      fetchStats();
    }
  }, [accessToken]);

  const fetchMeetings = async () => {
    try {
      const response = await fetch('/api/meetings', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch meetings');
      }

      const data = await response.json();
      setMeetings(data.data.meetings || []);
    } catch (error) {
      console.error('Error fetching meetings:', error);
      toast.error('Failed to load meetings');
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
        throw new Error('Failed to fetch meeting stats');
      }

      const data = await response.json();
      setStats(data.data);
    } catch (error) {
      console.error('Error fetching meeting stats:', error);
    }
  };

  const getMeetingTypeIcon = (type: string) => {
    switch (type) {
      case 'PLANNING':
        return <Calendar className="h-4 w-4" />;
      case 'OPENING':
        return <Users className="h-4 w-4" />;
      case 'CLOSING':
        return <CheckCircle className="h-4 w-4" />;
      case 'MANAGEMENT_REVIEW':
        return <FileText className="h-4 w-4" />;
      default:
        return <Calendar className="h-4 w-4" />;
    }
  };

  const getMeetingTypeColor = (type: string) => {
    switch (type) {
      case 'PLANNING':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'OPENING':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'CLOSING':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'MANAGEMENT_REVIEW':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'UPCOMING':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'ACTIVE':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'COMPLETED':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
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

  const getFilteredMeetings = () => {
    if (activeTab === 'all') return meetings;
    return meetings.filter(meeting => meeting.type === activeTab);
  };

  const filteredMeetings = getFilteredMeetings();

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-20 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Meetings</h1>
          <p className="text-gray-600 mt-2">
            Manage and participate in audit meetings
          </p>
        </div>
        <div className="mt-4 md:mt-0">
          <Link href="/meetings/create">
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Create Meeting
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Meetings</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.upcoming}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today</CardTitle>
              <CalendarDays className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.today}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">This Week</CardTitle>
              <AlertCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.thisWeek}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Meeting Type Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="PLANNING">Planning</TabsTrigger>
          <TabsTrigger value="OPENING">Opening</TabsTrigger>
          <TabsTrigger value="CLOSING">Closing</TabsTrigger>
          <TabsTrigger value="MANAGEMENT_REVIEW">Management Review</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-6">
          {filteredMeetings.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Calendar className="h-12 w-12 text-gray-400 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No meetings found</h3>
                <p className="text-gray-600 text-center mb-4">
                  {activeTab === 'all' 
                    ? 'You don\'t have any meetings yet.'
                    : `You don't have any ${activeTab.toLowerCase()} meetings yet.`
                  }
                </p>
                <Link href="/meetings/create">
                  <Button>Create Your First Meeting</Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredMeetings.map((meeting) => (
                <Card key={meeting.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      <div className="flex items-start gap-4">
                        <div className={`p-2 rounded-lg ${getMeetingTypeColor(meeting.type)}`}>
                          {getMeetingTypeIcon(meeting.type)}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="text-lg font-semibold text-gray-900">
                              {meeting.type.replace('_', ' ')} Meeting
                            </h3>
                            <Badge className={getStatusColor(meeting.status)}>
                              {meeting.status}
                            </Badge>
                            {meeting.isTeamLeader && (
                              <Badge variant="outline" className="text-blue-600 border-blue-200">
                                Team Leader
                              </Badge>
                            )}
                          </div>
                          <p className="text-gray-600 mb-2">
                            Audit #{meeting.audit.auditNo} - {meeting.audit.auditProgram.title}
                          </p>
                          <div className="flex items-center gap-4 text-sm text-gray-500">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {formatMeetingDate(meeting.scheduledAt)}
                            </span>
                            <span className="flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              {meeting.attendances.length} attendees
                            </span>
                            {meeting.venue && (
                              <span className="flex items-center gap-1">
                                <FileText className="h-3 w-3" />
                                {meeting.venue}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        <Link href={`/meetings/${meeting.id}`}>
                          <Button variant="outline" size="sm">
                            View Details
                          </Button>
                        </Link>
                        {meeting.isTeamLeader && meeting.status === 'UPCOMING' && (
                          <Link href={`/meetings/${meeting.id}/edit`}>
                            <Button size="sm">
                              Edit Meeting
                            </Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
} 