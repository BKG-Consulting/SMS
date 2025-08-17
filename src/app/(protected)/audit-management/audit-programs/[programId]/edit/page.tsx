'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { usePermissionCheck } from '@/hooks/usePermissionCheck';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RichTextEditor } from '@/components/ui/RichTextEditor';
import { ArrowLeft, Save, Loader2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';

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
  const { hasPermission } = usePermissionCheck();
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
  const [permissionsLoading, setPermissionsLoading] = useState(true);
  const [canEdit, setCanEdit] = useState(false);

  // Check permissions on mount
  useEffect(() => {
    const checkPermissions = async () => {
      if (!program) {
        setPermissionsLoading(false);
        return;
      }

      try {
        const updatePermission = await hasPermission('auditProgram:update');
        setCanEdit(updatePermission && program.status === 'DRAFT');
      } catch (error) {
        console.error('Error checking permissions:', error);
        setCanEdit(false);
      } finally {
        setPermissionsLoading(false);
      }
    };

    checkPermissions();
  }, [hasPermission, program]);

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
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-3xl mx-auto">
          <div className="text-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
            <p className="text-gray-600">Loading program details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !program) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-3xl mx-auto">
          <div className="text-center py-8">
            <AlertCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Program Not Found
            </h3>
            <p className="text-gray-500 mb-4">
              {error || "The audit program you're looking for doesn't exist or you don't have permission to edit it."}
            </p>
            <Link href="/audit-management/audit-programs">
              <Button variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Programs
            </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!permissionsLoading && !canEdit) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-3xl mx-auto">
          <div className="text-center py-8">
            <AlertCircle className="h-12 w-12 text-yellow-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Cannot Edit Program
            </h3>
            <p className="text-gray-500 mb-4">
              You need audit program update permission to edit programs in DRAFT status.
            </p>
            <Link href={`/audit-management/audit-programs/${programId}`}>
              <Button variant="outline">
              <ArrowLeft className="mr-2 h-4 w-4" />
              View Program
            </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white p-6">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <Link href={`/audit-management/audit-programs/${programId}`} className="inline-flex items-center text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back
          </Link>
          <div className="text-sm text-gray-500">Edit Program</div>
        </div>

            <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title">Program Title *</Label>
                <Input
                  id="title"
              placeholder="Enter program title"
                  value={formData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
              required
                />
                {errors.title && (
              <p className="text-sm text-red-600">{errors.title}</p>
                )}
              </div>

          <div className="space-y-2">
            <RichTextEditor
                  value={formData.objectives}
              onChange={(value) => handleInputChange('objectives', value)}
              label="Program Objectives *"
              placeholder="Describe the objectives and scope"
                />
                {errors.objectives && (
              <p className="text-sm text-red-600">{errors.objectives}</p>
                )}
              </div>

          <div className="flex items-center gap-3 pt-2">
            <Button type="submit" disabled={saving} className="flex items-center gap-2">
                  {saving ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  ) : (
                <Save className="h-4 w-4" />
                  )}
              {saving ? "Saving..." : "Save Changes"}
                </Button>
            <Link href={`/audit-management/audit-programs/${programId}`}>
              <Button type="button" variant="outline">Cancel</Button>
            </Link>
              </div>
            </form>
      </div>
    </div>
  );
} 