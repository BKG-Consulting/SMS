"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  ArrowLeft,
  Calendar,
  Users,
  FileText,
  CheckCircle,
  Plus,
  Clock
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/auth-context";
import Link from "next/link";

interface Audit {
  id: string;
  auditNo: number;
  type: string;
  auditDateFrom: string;
  auditDateTo: string;
  auditProgram: {
    id: string;
    title: string;
    status: string;
  };
}

interface MeetingType {
  value: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  color: string;
}

const meetingTypes: MeetingType[] = [
  {
    value: 'PLANNING',
    label: 'Planning Meeting',
    description: 'Initial meeting to plan audit scope, objectives, and methodology',
    icon: <Calendar className="h-6 w-6" />,
    color: 'bg-blue-100 text-blue-800 border-blue-200'
  },
  {
    value: 'OPENING',
    label: 'Opening Meeting',
    description: 'Meeting to officially start the audit and introduce the team',
    icon: <Users className="h-6 w-6" />,
    color: 'bg-green-100 text-green-800 border-green-200'
  },
  {
    value: 'CLOSING',
    label: 'Closing Meeting',
    description: 'Final meeting to present findings and discuss next steps',
    icon: <CheckCircle className="h-6 w-6" />,
    color: 'bg-purple-100 text-purple-800 border-purple-200'
  },
  {
    value: 'MANAGEMENT_REVIEW',
    label: 'Management Review',
    description: 'Meeting with management to review audit results and recommendations',
    icon: <FileText className="h-6 w-6" />,
    color: 'bg-orange-100 text-orange-800 border-orange-200'
  }
];

export default function CreateMeetingPage() {
  const router = useRouter();
  const { user, token: accessToken } = useAuth();
  const [step, setStep] = useState<'type' | 'audit' | 'details'>('type');
  const [selectedType, setSelectedType] = useState<string>('');
  const [selectedAudit, setSelectedAudit] = useState<string>('');
  const [availableAudits, setAvailableAudits] = useState<Audit[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  // Meeting details form
  const [meetingDetails, setMeetingDetails] = useState({
    venue: '',
    notes: '',
    scheduledAt: '',
    scheduledTime: '',
    attendance: {} as Record<string, boolean>,
    agendas: [] as string[]
  });

  const [auditDetails, setAuditDetails] = useState<any>(null);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);

  useEffect(() => {
    if (selectedType && step === 'audit') {
      fetchAvailableAudits();
    }
  }, [selectedType, step]);

  const fetchAvailableAudits = async () => {
    if (!accessToken || !selectedType) return;

    try {
      setLoading(true);
      const response = await fetch(`/api/meetings/create/${selectedType}/available-audits`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch available audits');
      }

      const data = await response.json();
      setAvailableAudits(data.data || []);
    } catch (error) {
      console.error('Error fetching available audits:', error);
      toast.error('Failed to load available audits');
    } finally {
      setLoading(false);
    }
  };

  const fetchAuditDetails = async (auditId: string) => {
    if (!accessToken) return;

    try {
      const response = await fetch(`/api/audits/${auditId}`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch audit details');
      }

      const data = await response.json();
      setAuditDetails(data.data);
      setTeamMembers(data.data.teamMembers || []);
      
      // Initialize attendance for all team members
      const initialAttendance: Record<string, boolean> = {};
      data.data.teamMembers?.forEach((member: any) => {
        initialAttendance[member.user.id] = true; // Default to present
      });
      setMeetingDetails(prev => ({
        ...prev,
        attendance: initialAttendance
      }));
    } catch (error) {
      console.error('Error fetching audit details:', error);
      toast.error('Failed to load audit details');
    }
  };

  const handleTypeSelection = (type: string) => {
    setSelectedType(type);
    setStep('audit');
  };

  const handleAuditSelection = (auditId: string) => {
    setSelectedAudit(auditId);
    fetchAuditDetails(auditId);
    setStep('details');
  };

  const handleCreateMeeting = async () => {
    if (!accessToken || !selectedType || !selectedAudit) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      setCreating(true);

      // Check eligibility first
      const eligibilityResponse = await fetch(`/api/meetings/create/${selectedType}/${selectedAudit}/eligibility`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      });

      if (!eligibilityResponse.ok) {
        const errorData = await eligibilityResponse.json();
        throw new Error(errorData.message || 'Failed to check eligibility');
      }

      const eligibilityData = await eligibilityResponse.json();
      if (!eligibilityData.data.canCreate) {
        toast.error(eligibilityData.data.reason);
        return;
      }

      // Prepare meeting data with attendance
      const meetingData = {
        venue: meetingDetails.venue,
        notes: meetingDetails.notes,
        scheduledAt: `${meetingDetails.scheduledAt}T${meetingDetails.scheduledTime}`,
        timeZone: 'Africa/Nairobi',
        attendance: teamMembers.map((member: any) => ({
          userId: member.user.id,
          present: !!meetingDetails.attendance[member.user.id],
          remarks: meetingDetails.attendance[member.user.id] ? 'Marked as present' : 'Marked as absent'
        })),
        customAgendas: meetingDetails.agendas
      };

      // Create the meeting
      const createResponse = await fetch(`/api/meetings/create/${selectedType}/${selectedAudit}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(meetingData),
      });

      if (!createResponse.ok) {
        const errorData = await createResponse.json();
        throw new Error(errorData.message || 'Failed to create meeting');
      }

      const result = await createResponse.json();
      toast.success(`${selectedType} meeting created successfully`);
      
      // Redirect to the meetings management page
      router.push('/audit-management/meetings');
    } catch (error) {
      console.error('Error creating meeting:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create meeting');
    } finally {
      setCreating(false);
    }
  };

  const selectedMeetingType = meetingTypes.find(type => type.value === selectedType);
  const selectedAuditData = availableAudits.find(audit => audit.id === selectedAudit);

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link href="/audit-management/meetings">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Meetings
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Create Meeting</h1>
            <p className="text-gray-600 mt-2">
              Set up a new audit meeting
            </p>
          </div>
        </div>

        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center space-x-4">
            <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
              step === 'type' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
            }`}>
              1
            </div>
            <div className={`h-1 w-8 ${
              step === 'audit' || step === 'details' ? 'bg-blue-600' : 'bg-gray-200'
            }`}></div>
            <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
              step === 'audit' ? 'bg-blue-600 text-white' : step === 'details' ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-600'
            }`}>
              2
            </div>
            <div className={`h-1 w-8 ${
              step === 'details' ? 'bg-blue-600' : 'bg-gray-200'
            }`}></div>
            <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
              step === 'details' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
            }`}>
              3
            </div>
          </div>
        </div>

        {/* Step 1: Select Meeting Type */}
        {step === 'type' && (
          <Card>
            <CardHeader>
              <CardTitle>Select Meeting Type</CardTitle>
              <CardDescription>
                Choose the type of meeting you want to create
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {meetingTypes.map((type) => (
                  <Card
                    key={type.value}
                    className="cursor-pointer hover:shadow-md transition-shadow border-2 border-transparent hover:border-blue-200"
                    onClick={() => handleTypeSelection(type.value)}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className={`p-3 rounded-lg ${type.color}`}>
                          {type.icon}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg mb-2">{type.label}</h3>
                          <p className="text-gray-600 text-sm">{type.description}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Select Audit */}
        {step === 'audit' && (
          <Card>
            <CardHeader>
              <CardTitle>Select Audit</CardTitle>
              <CardDescription>
                Choose the audit for your {selectedMeetingType?.label.toLowerCase()}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : availableAudits.length === 0 ? (
                <div className="text-center py-8">
                  <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No available audits</h3>
                  <p className="text-gray-600 mb-4">
                    You don't have any audits available for creating a {selectedMeetingType?.label.toLowerCase()}.
                  </p>
                  <div className="space-y-4">
                    <div className="text-sm text-gray-500 space-y-1">
                      <p>To create a meeting, you need:</p>
                      <ul className="list-disc list-inside space-y-1 ml-4">
                        <li>An approved audit program</li>
                        <li>To be assigned as a team leader for an audit</li>
                        <li>No existing {selectedMeetingType?.label.toLowerCase()} for that audit</li>
                      </ul>
                    </div>
                    <div className="space-x-2">
                      <Button onClick={() => setStep('type')}>
                        Back to Meeting Types
                      </Button>
                      <Link href="/audit-management/audit-programs">
                        <Button variant="outline">
                          View Audit Programs
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {availableAudits.map((audit) => (
                    <Card
                      key={audit.id}
                      className="cursor-pointer hover:shadow-md transition-shadow border-2 border-transparent hover:border-blue-200"
                      onClick={() => handleAuditSelection(audit.id)}
                    >
                      <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <h3 className="font-semibold text-lg mb-2">
                              Audit #{audit.auditNo} - {audit.type.replace('_', ' ')}
                            </h3>
                            <p className="text-gray-600 mb-2">{audit.auditProgram.title}</p>
                            <div className="flex items-center gap-4 text-sm text-gray-500">
                              <span>From: {new Date(audit.auditDateFrom).toLocaleDateString()}</span>
                              <span>To: {new Date(audit.auditDateTo).toLocaleDateString()}</span>
                            </div>
                          </div>
                          <Badge variant="outline" className="text-green-600 border-green-200">
                            Available
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
              <div className="mt-6">
                <Button variant="outline" onClick={() => setStep('type')}>
                  Back to Meeting Types
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Meeting Details */}
        {step === 'details' && (
          <Card>
            <CardHeader>
              <CardTitle>Meeting Details</CardTitle>
              <CardDescription>
                Configure the details for your {selectedMeetingType?.label.toLowerCase()}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {/* Meeting Type and Audit Summary */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-medium mb-2">Meeting Summary</h3>
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <Badge className={selectedMeetingType?.color}>
                      {selectedMeetingType?.label}
                    </Badge>
                    <span>•</span>
                    <span>Audit #{selectedAuditData?.auditNo} - {selectedAuditData?.auditProgram.title}</span>
                  </div>
                </div>

                {/* Meeting Details Form */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="scheduledAt">Meeting Date</Label>
                    <Input
                      id="scheduledAt"
                      type="date"
                      value={meetingDetails.scheduledAt}
                      onChange={(e) => setMeetingDetails(prev => ({
                        ...prev,
                        scheduledAt: e.target.value
                      }))}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="scheduledTime">Meeting Time</Label>
                    <Input
                      id="scheduledTime"
                      type="time"
                      value={meetingDetails.scheduledTime}
                      onChange={(e) => setMeetingDetails(prev => ({
                        ...prev,
                        scheduledTime: e.target.value
                      }))}
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="venue">Venue</Label>
                    <Input
                      id="venue"
                      placeholder="Meeting room, location, etc."
                      value={meetingDetails.venue}
                      onChange={(e) => setMeetingDetails(prev => ({
                        ...prev,
                        venue: e.target.value
                      }))}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    placeholder="Additional notes or agenda items..."
                    value={meetingDetails.notes}
                    onChange={(e) => setMeetingDetails(prev => ({
                      ...prev,
                      notes: e.target.value
                    }))}
                    rows={4}
                  />
                </div>

                {/* Attendance Section */}
                {teamMembers.length > 0 && (
                  <div>
                    <Label>Attendance</Label>
                    <div className="mt-2 space-y-3">
                      <p className="text-sm text-gray-600 mb-3">
                        Mark attendance for all team members. All members are marked as present by default.
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {teamMembers.map((member: any) => (
                          <div
                            key={member.user.id}
                            className="flex items-center gap-3 p-3 rounded-lg border bg-gray-50"
                          >
                            <div className="flex-1">
                              <div className="font-medium">
                                {member.user.firstName} {member.user.lastName}
                              </div>
                              <div className="text-xs text-gray-500">
                                {member.role.replace('_', ' ')}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={!!meetingDetails.attendance[member.user.id]}
                                onChange={(e) => setMeetingDetails(prev => ({
                                  ...prev,
                                  attendance: {
                                    ...prev.attendance,
                                    [member.user.id]: e.target.checked
                                  }
                                }))}
                                className="h-4 w-4"
                              />
                              <span className="text-sm text-gray-600">
                                {meetingDetails.attendance[member.user.id] ? 'Present' : 'Absent'}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="flex gap-2 mt-3">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const allPresent: Record<string, boolean> = {};
                            teamMembers.forEach((member: any) => {
                              allPresent[member.user.id] = true;
                            });
                            setMeetingDetails(prev => ({
                              ...prev,
                              attendance: allPresent
                            }));
                          }}
                        >
                          Mark All Present
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const allAbsent: Record<string, boolean> = {};
                            teamMembers.forEach((member: any) => {
                              allAbsent[member.user.id] = false;
                            });
                            setMeetingDetails(prev => ({
                              ...prev,
                              attendance: allAbsent
                            }));
                          }}
                        >
                          Mark All Absent
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <Label htmlFor="agendas">Agendas</Label>
                  <Textarea
                    id="agendas"
                    placeholder="List specific agenda items for the meeting (e.g., introduction, review of findings, next steps)"
                    value={meetingDetails.agendas.join('\n')}
                    onChange={(e) => setMeetingDetails(prev => ({
                      ...prev,
                      agendas: e.target.value.split('\n').map(item => item.trim()).filter(item => item)
                    }))}
                    rows={4}
                  />
                </div>

                <div className="flex gap-4">
                  <Button variant="outline" onClick={() => setStep('audit')}>
                    Back to Audit Selection
                  </Button>
                  <Button 
                    onClick={handleCreateMeeting}
                    disabled={creating || !meetingDetails.scheduledAt}
                    className="flex items-center gap-2"
                  >
                    {creating ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        Creating...
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" />
                        Create Meeting
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
} 