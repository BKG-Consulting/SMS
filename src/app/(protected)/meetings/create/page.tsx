'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Calendar, Users, FileText, CheckCircle, ArrowLeft, Plus } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';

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
    scheduledAt: '',
    scheduledAtLocal: '',
    timeZone: 'Africa/Nairobi',
    venue: '',
    notes: ''
  });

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

  const handleTypeSelection = (type: string) => {
    setSelectedType(type);
    setStep('audit');
  };

  const handleAuditSelection = (auditId: string) => {
    setSelectedAudit(auditId);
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

      // Create the meeting
      const createResponse = await fetch(`/api/meetings/create/${selectedType}/${selectedAudit}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(meetingDetails),
      });

      if (!createResponse.ok) {
        const errorData = await createResponse.json();
        throw new Error(errorData.message || 'Failed to create meeting');
      }

      const result = await createResponse.json();
      toast.success(`${selectedType} meeting created successfully`);
      
      // Redirect to the meeting details page
      router.push(`/meetings/${result.data.id}`);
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
    <div className="container mx-auto p-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/meetings">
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
                <Button onClick={() => setStep('type')}>
                  Back to Meeting Types
                </Button>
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
                  <Label htmlFor="scheduledAt">Meeting Date & Time</Label>
                  <Input
                    id="scheduledAt"
                    type="datetime-local"
                    value={meetingDetails.scheduledAt}
                    onChange={(e) => setMeetingDetails(prev => ({
                      ...prev,
                      scheduledAt: e.target.value,
                      scheduledAtLocal: e.target.value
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
  );
} 