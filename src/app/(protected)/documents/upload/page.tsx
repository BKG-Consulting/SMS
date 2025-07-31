'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { PageHeader } from '@/components/ui/page-header';
import { BrandedButton } from '@/components/ui/branded-button';
import { Upload, FileText, AlertCircle, CheckCircle, User, Hash, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import { uploadDocument, fetchHODs } from '@/api/document';
import { useDocumentsStore } from '@/store/documentsStore';

interface HOD {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  department?: {
    name: string;
  };
}

export default function DocumentUploadPage() {
  const router = useRouter();
  const { token, user } = useAuth();
  const { addDocument } = useDocumentsStore();
  const [uploading, setUploading] = useState(false);
  const [loadingHODs, setLoadingHODs] = useState(true);
  const [hods, setHODs] = useState<HOD[]>([]);
  const [form, setForm] = useState({
    title: '',
    description: '',
    type: '',
    file: null as File | null,
    ownerId: '',
    version: '',
    revision: '',
    autoPublish: true // Default to true for immediate publishing
  });

  const documentTypes = [
    { value: 'POLICY', label: 'Policy Document' },
    { value: 'PROCEDURE', label: 'Procedure Document' },
    { value: 'FORM', label: 'Form Template' },
    { value: 'GUIDELINE', label: 'Guideline Document' },
    { value: 'MANUAL', label: 'Manual Document' },
    { value: 'OTHER', label: 'Other Document' }
  ];

  // Load HODs on component mount
  useEffect(() => {
    if (token) {
      loadHODs();
    }
  }, [token]);

  const loadHODs = async () => {
    try {
      setLoadingHODs(true);
      const hodsData = await fetchHODs(token);
      setHODs(hodsData);
    } catch (error: any) {
      toast.error('Failed to load HODs: ' + error.message);
    } finally {
      setLoadingHODs(false);
    }
  };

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
    
    if (!form.file || !form.title || !form.type) {
      toast.error('Please fill in all required fields and select a file');
      return;
    }

    setUploading(true);
    try {
      const document = await uploadDocument({
        title: form.title,
        description: form.description,
        file: form.file,
        ownerId: form.ownerId || undefined,
        version: form.version || undefined,
        revision: form.revision || undefined,
        autoPublish: form.autoPublish
      }, token);

      addDocument(document);
      
      if (form.autoPublish) {
        toast.success('Document uploaded and published successfully! All users have been notified.');
      } else {
        toast.success('Document uploaded successfully! You can publish it later from the documents list.');
      }
      
      router.push('/documents');
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload document');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <PageHeader
          title="Upload Document"
          description="Add a new document to your institution's library"
          includeTenantName={false}
        />

        <div className="mt-8">
          <Card className="shadow-lg border-0">
            <CardHeader className="text-center pb-8">
              <div className="mx-auto w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center mb-4">
                <Upload className="h-8 w-8 text-blue-600" />
              </div>
              <CardTitle className="text-2xl font-bold">Upload New Document</CardTitle>
              <CardDescription className="text-lg">
                Fill in the details below to upload your document
              </CardDescription>
            </CardHeader>
            
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Document Type Selection */}
                <div className="space-y-2">
                  <Label htmlFor="type" className="text-sm font-medium">
                    Document Type <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={form.type}
                    onValueChange={(value) => setForm(prev => ({ ...prev, type: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select document type" />
                    </SelectTrigger>
                    <SelectContent>
                      {documentTypes.map((type) => (
                        <SelectItem key={type.value} value={type.value}>
                          {type.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Document Title */}
                <div className="space-y-2">
                  <Label htmlFor="title" className="text-sm font-medium">
                    Document Title <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="title"
                    placeholder="Enter document title"
                    value={form.title}
                    onChange={(e) => setForm(prev => ({ ...prev, title: e.target.value }))}
                    required
                  />
                </div>

                {/* Document Description */}
                <div className="space-y-2">
                  <Label htmlFor="description" className="text-sm font-medium">
                    Description
                  </Label>
                  <Textarea
                    id="description"
                    placeholder="Brief description of the document (optional)"
                    value={form.description}
                    onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                  />
                </div>

                {/* Document Owner Selection */}
                <div className="space-y-2">
                  <Label htmlFor="owner" className="text-sm font-medium flex items-center gap-1">
                    <User className="h-4 w-4" />
                    Document Owner
                  </Label>
                  <Select
                    value={form.ownerId}
                    onValueChange={(value) => setForm(prev => ({ ...prev, ownerId: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={loadingHODs ? "Loading HODs..." : "Select document owner (HOD)"} />
                    </SelectTrigger>
                    <SelectContent>
                      {hods.map((hod) => (
                        <SelectItem key={hod.id} value={hod.id}>
                          <div className="flex flex-col">
                            <span>{hod.firstName} {hod.lastName}</span>
                            <span className="text-xs text-gray-500">
                              {hod.department?.name || 'No Department'} • {hod.email}
                            </span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-gray-500">
                    Select a Head of Department (HOD) as the document owner. If not selected, you will be the owner.
                  </p>
                </div>

                {/* Version and Revision */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="version" className="text-sm font-medium flex items-center gap-1">
                      <Hash className="h-4 w-4" />
                      Version (Optional)
                    </Label>
                    <Input
                      id="version"
                      placeholder="e.g., 1.0, 2.1"
                      value={form.version}
                      onChange={(e) => setForm(prev => ({ ...prev, version: e.target.value }))}
                    />
                    <p className="text-xs text-gray-500">
                      Leave empty to auto-assign version number
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="revision" className="text-sm font-medium flex items-center gap-1">
                      <Calendar className="h-4 w-4" />
                      Revision (Optional)
                    </Label>
                    <Input
                      id="revision"
                      placeholder="e.g., A, B, 2024-01"
                      value={form.revision}
                      onChange={(e) => setForm(prev => ({ ...prev, revision: e.target.value }))}
                    />
                    <p className="text-xs text-gray-500">
                      Leave empty to auto-assign revision
                    </p>
                  </div>
                </div>

                {/* Auto Publish Option */}
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="autoPublish"
                      checked={form.autoPublish}
                      onCheckedChange={(checked) => setForm(prev => ({ ...prev, autoPublish: checked as boolean }))}
                    />
                    <Label htmlFor="autoPublish" className="text-sm font-medium">
                      Publish immediately after upload
                    </Label>
                  </div>
                  <p className="text-xs text-gray-500">
                    When enabled, the document will be published immediately and all users will be notified. 
                    When disabled, the document will be saved as draft and you can publish it later.
                  </p>
                </div>

                {/* File Upload */}
                <div className="space-y-2">
                  <Label htmlFor="file" className="text-sm font-medium">
                    Document File <span className="text-red-500">*</span>
                  </Label>
                  <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-blue-400 dark:hover:border-blue-500 transition-colors">
                    <input
                      type="file"
                      id="file"
                      accept=".pdf"
                      onChange={handleFileChange}
                      className="hidden"
                      required
                    />
                    <label htmlFor="file" className="cursor-pointer">
                      <div className="space-y-4">
                        <div className="mx-auto w-12 h-12 bg-gray-100 dark:bg-gray-800 rounded-full flex items-center justify-center">
                          <FileText className="h-6 w-6 text-gray-400" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">
                            {form.file ? form.file.name : 'Click to upload PDF file'}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            PDF files only, max 10MB
                          </p>
                        </div>
                      </div>
                    </label>
                  </div>
                  {form.file && (
                    <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
                      <CheckCircle className="h-4 w-4" />
                      File selected: {form.file.name}
                    </div>
                  )}
                </div>

                {/* Upload Guidelines */}
                <Card className="bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-3">
                      <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                      <div className="space-y-2">
                        <h4 className="font-medium text-blue-900 dark:text-blue-100">
                          Upload Guidelines
                        </h4>
                        <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
                          <li>• Only PDF files are accepted</li>
                          <li>• Maximum file size: 10MB</li>
                          <li>• Version and revision are auto-assigned if not provided</li>
                          <li>• Document owner defaults to you if not selected</li>
                          <li>• Auto-publish will immediately notify all users</li>
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Submit Button */}
                <div className="flex gap-4 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.push('/documents')}
                    disabled={uploading}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <BrandedButton
                    type="submit"
                    disabled={uploading || !form.file || !form.title || !form.type}
                    className="flex-1"
                  >
                    {uploading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="mr-2 h-4 w-4" />
                        {form.autoPublish ? 'Upload & Publish' : 'Upload Document'}
                      </>
                    )}
                  </BrandedButton>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
} 