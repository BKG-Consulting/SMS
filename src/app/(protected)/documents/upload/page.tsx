'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { usePermissions } from '@/context/permission-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { PageHeader } from '@/components/ui/page-header';
import { Upload, FileText, AlertCircle, CheckCircle, User, Building } from 'lucide-react';
import { toast } from 'sonner';
import { uploadDocument } from '@/api/document';
import { userService, DepartmentHead } from '@/api/userService';
import { useDocumentsStore } from '@/store/documentsStore';
import { useAuthStore } from '@/store/authStore';

export default function DocumentUploadPage() {
  const router = useRouter();
  const { token, user } = useAuth();
  const { hasPermission } = usePermissions();
  const { addDocument } = useDocumentsStore();
  const { accessToken } = useAuthStore();
  
  // Use Zustand store token as fallback if context token is not available
  const authToken = (token || accessToken)?.trim();
  
  console.log('Upload Page Loading - User:', user);
  console.log('Upload Page Loading - Context Token:', token ? 'Present' : 'Missing');
  console.log('Upload Page Loading - Zustand Token:', accessToken ? 'Present' : 'Missing');
  console.log('Upload Page Loading - Final Token:', authToken ? 'Present' : 'Missing');
  console.log('Upload Page Loading - Token length:', authToken?.length || 0);
  
  const [uploading, setUploading] = useState(false);
  const [loadingDepartmentHeads, setLoadingDepartmentHeads] = useState(true);
  const [departmentHeads, setDepartmentHeads] = useState<DepartmentHead[]>([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    type: 'POLICY',
    file: null as File | null,
    ownerId: '', // New field for document owner
    autoPublish: false, // Default to false for approval workflow
    customType: '' // New field for custom document type
  });

  const documentTypes = [
    { value: 'POLICY', label: 'Policy Document' },
    { value: 'PROCEDURE', label: 'Procedure Document' },
    { value: 'FORM', label: 'Form Template' },
    { value: 'GUIDELINE', label: 'Guideline Document' },
    { value: 'MANUAL', label: 'Manual Document' },
    { value: 'OTHER', label: 'Other Document' }
  ];

  // Check user permissions using permission-based access control
  const canUpload = hasPermission('document:create');
  const canPublish = hasPermission('document:publish');

  // Load department heads on component mount
  useEffect(() => {
    if (canUpload) {
      loadDepartmentHeads();
    }
  }, [canUpload]);

  const loadDepartmentHeads = async () => {
    try {
      setLoadingDepartmentHeads(true);
      const response = await userService.getDepartmentHeads();
      setDepartmentHeads(response.departmentHeads);
      console.log('Loaded department heads:', response.departmentHeads);
    } catch (error) {
      console.error('Error loading department heads:', error);
      toast.error('Failed to load department heads. Please try again.');
    } finally {
      setLoadingDepartmentHeads(false);
    }
  };

  // Debug logging
  console.log('Upload Page Debug:', {
    user,
    canUpload,
    canPublish,
    departmentHeadsCount: departmentHeads.length,
    permissions: {
      'document:create': hasPermission('document:create'),
      'document:publish': hasPermission('document:publish')
    }
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      if (!file.type.includes('pdf')) {
        toast.error('Please upload a PDF file');
        return;
      }
      // Validate file size (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        toast.error('File size must be less than 10MB');
        return;
      }
      setForm(prev => ({ ...prev, file }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!form.file || !form.title || !form.ownerId) {
      toast.error('Please fill in all required fields and select a file');
      return;
    }

    // Validate document type
    if (!form.type) {
      toast.error('Please select a document type');
      return;
    }

    // If custom type is selected, validate that custom type text is provided
    if (form.type === 'CUSTOM' && !form.customType?.trim()) {
      toast.error('Please enter a custom document type');
      return;
    }

    if (!authToken) {
      toast.error('Authentication token not available. Please log in again.');
      return;
    }

    // Validate token format (should start with eyJ and be reasonably long)
    if (!authToken.startsWith('eyJ') || authToken.length < 100) {
      toast.error('Invalid authentication token format. Please log in again.');
      console.error('Invalid token format:', authToken.substring(0, 50) + '...');
      return;
    }

    // Check if token might be expired (basic check)
    try {
      const payload = JSON.parse(atob(authToken.split('.')[1]));
      const now = Math.floor(Date.now() / 1000);
      if (payload.exp && payload.exp < now) {
        toast.error('Authentication token has expired. Please log in again.');
        console.error('Token expired at:', new Date(payload.exp * 1000));
        return;
      }
    } catch (error) {
      console.warn('Could not decode token payload:', error);
    }

    setUploading(true);
    try {
      console.log('Uploading document with token length:', authToken.length);
      const document = await uploadDocument({
        title: form.title,
        description: form.description,
        file: form.file,
        ownerId: form.ownerId, // Include the selected owner
        autoPublish: form.autoPublish,
        type: form.type, // Include the selected type
        customType: form.customType // Include the custom type if applicable
      }, authToken);

      addDocument(document);
      toast.success('Document uploaded successfully!');
      
      // Reset form
      setForm({
        title: '',
        description: '',
        type: 'POLICY',
        file: null,
        ownerId: '',
        autoPublish: false,
        customType: ''
      });

      // Redirect to documents page
      router.push('/documents');
    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error(error.message || 'Failed to upload document');
    } finally {
      setUploading(false);
    }
  };

  if (!canUpload) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="text-center py-12">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
              Access Denied
            </h3>
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              You don't have permission to upload documents. Contact your administrator for access.
            </p>
            <Button onClick={() => router.push('/documents')} variant="outline">
              Back to Documents
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <PageHeader
          title="Upload Document"
          description="Upload a new document to the institution's document library"
          includeTenantName={false}
        >
          <Button 
            onClick={() => router.push('/documents')} 
            variant="outline"
          >
            Back to Documents
          </Button>
        </PageHeader>

        {/* Upload Form */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Document Information
            </CardTitle>
            <CardDescription>
              Fill in the document details and upload your PDF file
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Document Title */}
              <div className="space-y-2">
                <Label htmlFor="title">Document Title <span className="text-red-500">*</span></Label>
                <Input
                  id="title"
                  value={form.title}
                  onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="Enter document title"
                  required
                />
              </div>

              {/* Document Type */}
              <div className="space-y-2">
                <Label htmlFor="type">Document Type <span className="text-red-500">*</span></Label>
                <div className="flex gap-2">
                  <Select 
                    value={form.type} 
                    onValueChange={(value) => setForm(prev => ({ ...prev, type: value }))}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Select document type" />
                    </SelectTrigger>
                    <SelectContent>
                      {documentTypes.map(type => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                      <SelectItem value="CUSTOM">
                        Custom Type...
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  {form.type === 'CUSTOM' && (
                    <Input
                      placeholder="Enter custom document type"
                      value={form.customType || ''}
                      onChange={(e) => setForm(prev => ({ ...prev, customType: e.target.value }))}
                      className="flex-1"
                    />
                  )}
                </div>
                {form.type === 'CUSTOM' && (
                  <p className="text-xs text-gray-500">
                    Enter a custom document type that best describes your document
                  </p>
                )}
              </div>

              {/* Document Owner Selection */}
              <div className="space-y-2">
                <Label htmlFor="ownerId">Document Owner <span className="text-red-500">*</span></Label>
                <Select 
                  value={form.ownerId} 
                  onValueChange={(value) => setForm(prev => ({ ...prev, ownerId: value }))}
                  disabled={loadingDepartmentHeads}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={loadingDepartmentHeads ? "Loading department heads..." : "Select document owner"} />
                  </SelectTrigger>
                  <SelectContent>
                    {departmentHeads.map(head => (
                      <SelectItem key={head.id} value={head.id}>
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4" />
                          <div className="flex flex-col">
                            <span className="font-medium">{head.displayName}</span>
                            <span className="text-xs text-gray-500">
                              {head.roleNames} - {head.departmentNames}
                            </span>
                          </div>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-gray-500">
                  Select a department head (HOD or HOD AUDITOR) who will be responsible for this document
                </p>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={form.description}
                  onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Optional description of the document"
                  rows={3}
                />
              </div>

              {/* File Upload */}
              <div className="space-y-2">
                <Label htmlFor="file">PDF File <span className="text-red-500">*</span></Label>
                <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center">
                  <input
                    id="file"
                    type="file"
                    accept="application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                    required
                  />
                  <label htmlFor="file" className="cursor-pointer">
                    <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {form.file ? (
                        <div>
                          <p className="font-medium text-green-600">{form.file.name}</p>
                          <p className="text-xs">{(form.file.size / 1024 / 1024).toFixed(2)} MB</p>
                        </div>
                      ) : (
                        <div>
                          <p className="font-medium">Click to select PDF file</p>
                          <p className="text-xs">Maximum size: 10MB</p>
                        </div>
                      )}
                    </div>
                  </label>
                </div>
              </div>

              {/* Auto Publish Option - Only show if user has publish permission */}
              {canPublish && (
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="autoPublish"
                    checked={form.autoPublish}
                    onChange={(e) => setForm(prev => ({ ...prev, autoPublish: e.target.checked }))}
                  />
                  <Label htmlFor="autoPublish" className="text-sm">
                    Publish immediately (skip approval workflow)
                  </Label>
                </div>
              )}

              {/* Upload Button */}
              <div className="flex gap-4">
                <Button
                  type="submit"
                  disabled={
                    uploading || 
                    !form.file || 
                    !form.title || 
                    !form.ownerId || 
                    !form.type ||
                    (form.type === 'CUSTOM' && !form.customType?.trim()) ||
                    loadingDepartmentHeads
                  }
                  className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
                >
                  {uploading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" />
                      Upload Document
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push('/documents')}
                  disabled={uploading}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Information Card */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Upload Guidelines
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm text-gray-600 dark:text-gray-400">
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                <p>Only PDF files are accepted (maximum 10MB)</p>
              </div>
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                <p>Document owners must be department heads (HODs or HOD AUDITORs)</p>
              </div>
              {canPublish ? (
                <div className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                  <p>Documents will be automatically published if "Publish immediately" is checked</p>
                </div>
              ) : (
                <div className="flex items-start gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0"></div>
                  <p>Documents will go through the approval workflow before publication</p>
                </div>
              )}
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full mt-2 flex-shrink-0"></div>
                <p>You can track the status of your uploaded documents in the Documents library</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 