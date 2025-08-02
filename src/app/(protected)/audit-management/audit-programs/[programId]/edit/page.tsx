'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

interface AuditProgram {
  id: string;
  title: string;
  objectives: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  createdBy?: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

export default function EditAuditProgramPage() {
  const router = useRouter();
  const params = useParams();
  const { token, user } = useAuth();
  const programId = params?.programId as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [program, setProgram] = useState<AuditProgram | null>(null);
  
  const [formData, setFormData] = useState({
    title: '',
    objectives: ''
  });

  const [errors, setErrors] = useState({
    title: '',
    objectives: ''
  });

  // Fetch program details
  useEffect(() => {
    if (!token || !programId) return;

    // Validate programId format (should be a UUID)
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(programId)) {
      setError('Invalid program ID format');
      setLoading(false);
      return;
    }

    const fetchProgram = async () => {
      try {
        setLoading(true);
        console.log('Fetching program details for:', programId);
        
        const response = await fetch(`https://dualdauth.onrender.com/api/audit-programs/${programId}`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        console.log('Response status:', response.status);
        console.log('Response headers:', Object.fromEntries(response.headers.entries()));

        if (!response.ok) {
          const errorText = await response.text();
          console.error('API Error Response:', errorText);
          throw new Error(`Failed to fetch program details: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        console.log('API Response data:', data);
        
        if (!data.auditProgram) {
          throw new Error('Program data not found in response');
        }

        setProgram(data.auditProgram);
        setFormData({
          title: data.auditProgram.title,
          objectives: data.auditProgram.objectives
        });
      } catch (err: any) {
        console.error('Error fetching program:', err);
        setError(err.message || 'Failed to load program details');
        toast.error(err.message || 'Failed to load program details');
      } finally {
        setLoading(false);
      }
    };

    fetchProgram();
  }, [token, programId]);

  // Validate form
  const validateForm = () => {
    const newErrors = {
      title: '',
      objectives: ''
    };

    if (!formData.title.trim()) {
      newErrors.title = 'Program title is required';
    } else if (formData.title.trim().length < 5) {
      newErrors.title = 'Title must be at least 5 characters long';
    } else if (formData.title.trim().length > 100) {
      newErrors.title = 'Title must be less than 100 characters';
    }

    if (!formData.objectives.trim()) {
      newErrors.objectives = 'Program objectives are required';
    } else if (formData.objectives.trim().length < 20) {
      newErrors.objectives = 'Objectives must be at least 20 characters long';
    } else if (formData.objectives.trim().length > 1000) {
      newErrors.objectives = 'Objectives must be less than 1000 characters';
    }

    setErrors(newErrors);
    return !newErrors.title && !newErrors.objectives;
  };

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      toast.error('Please fix the errors before saving');
      return;
    }

    try {
      setSaving(true);
      const response = await fetch(`https://dualdauth.onrender.com/api/audit-programs/${programId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: formData.title.trim(),
          objectives: formData.objectives.trim(),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to update program');
      }

      toast.success('Audit program updated successfully!');
      router.push(`/audit-management/audit-programs/${programId}`);
    } catch (err: any) {
      console.error('Error updating program:', err);
      toast.error(err.message || 'Failed to update program');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: 'title' | 'objectives', value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            <span className="ml-2 text-gray-600">Loading program details...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error || !program) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="text-center py-12">
            <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Program Not Found
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              {error || "The audit program you're looking for doesn't exist or you don't have permission to edit it."}
            </p>
            <Button onClick={() => router.push('/audit-management/audit-programs')} variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Programs
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Check if user can edit (only MR can edit DRAFT programs)
  const canEdit = user && (
    // Check various ways the MR role might be stored
    user.roles?.includes('MR') || 
    user.primaryRole?.name === 'MR' ||
    user.defaultRole?.name === 'MR' ||
    user.userRoles?.some((role: any) => role.name === 'MR') ||
    user.userRoles?.some((role: any) => role.name === 'MR' && role.isDefault === true)
  ) && program.status === 'DRAFT';

  // Debug logging
  console.log('User role check:', {
    user: user ? {
      roles: user.roles,
      primaryRole: user.primaryRole,
      defaultRole: user.defaultRole,
      userRoles: user.userRoles
    } : null,
    programStatus: program?.status,
    canEdit
  });

  if (!canEdit) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="text-center py-12">
            <AlertCircle className="h-12 w-12 text-yellow-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Cannot Edit Program
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              Only Management Representatives can edit programs in DRAFT status.
            </p>
            <Button onClick={() => router.push(`/audit-management/audit-programs/${programId}`)} variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              View Program
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Back Button */}
        <div className="mb-8">
          <Button 
            onClick={() => router.push(`/audit-management/audit-programs/${programId}`)} 
            variant="ghost" 
            className="text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Program
          </Button>
        </div>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Edit Audit Program
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Update the program title and objectives. Only programs in DRAFT status can be edited.
          </p>
        </div>

        {/* Program Status */}
        <div className="mb-6">
          <Badge variant="outline" className="text-sm">
            Status: {program.status.replace('_', ' ')}
          </Badge>
        </div>

        {/* Edit Form */}
        <Card>
          <CardHeader>
            <CardTitle>Program Details</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Title */}
              <div>
                <Label htmlFor="title" className="text-sm font-medium">
                  Program Title *
                </Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  placeholder="Enter program title"
                  className={`mt-1 ${errors.title ? 'border-red-500' : ''}`}
                />
                {errors.title && (
                  <p className="mt-1 text-sm text-red-600">{errors.title}</p>
                )}
                <p className="mt-1 text-xs text-gray-500">
                  {formData.title.length}/100 characters
                </p>
              </div>

              {/* Objectives */}
              <div>
                <Label htmlFor="objectives" className="text-sm font-medium">
                  Program Objectives *
                </Label>
                <Textarea
                  id="objectives"
                  value={formData.objectives}
                  onChange={(e) => handleInputChange('objectives', e.target.value)}
                  placeholder="Describe the main objectives and scope of this audit program..."
                  rows={6}
                  className={`mt-1 ${errors.objectives ? 'border-red-500' : ''}`}
                />
                {errors.objectives && (
                  <p className="mt-1 text-sm text-red-600">{errors.objectives}</p>
                )}
                <p className="mt-1 text-xs text-gray-500">
                  {formData.objectives.length}/1000 characters
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-4 pt-4">
                <Button
                  type="submit"
                  disabled={saving}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save Changes
                    </>
                  )}
                </Button>
                
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push(`/audit-management/audit-programs/${programId}`)}
                  disabled={saving}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 