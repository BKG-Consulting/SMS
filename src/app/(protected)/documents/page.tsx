'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/auth-context';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePermissionAction } from '@/hooks/usePermissionAction';
import { 
  FileText, 
  Eye, 
  Clock, 
  User, 
  Calendar,
  CheckCircle,
  AlertTriangle,
  Archive,
  Search,
  Table,
  Plus,
  RefreshCw,
  Loader2,
  Upload,
  Edit
} from 'lucide-react';
import { useDocumentsStore } from '@/store/documentsStore';
import { RequireNotSuperAdmin } from '@/components/RequireNotSuperAdmin';
import { toast } from 'sonner';

export default function DocumentsPage() {
  const router = useRouter();
  const { user, token } = useAuth();
  const { executeWithPermission, createPermissionHandler } = usePermissionAction();
  const { documents, loading, fetchDocuments } = useDocumentsStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  // Filter documents based on search and filters
  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         doc.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || doc.status === statusFilter;
    const matchesType = typeFilter === 'all' || doc.type === typeFilter;
    
    return matchesSearch && matchesStatus && matchesType;
  });

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: any; text: string; icon: any }> = {
      'DRAFT': { variant: 'secondary', text: 'Draft', icon: FileText },
      'UNDER_REVIEW': { variant: 'outline', text: 'Under Review', icon: Clock },
      'APPROVED': { variant: 'default', text: 'Approved', icon: CheckCircle },
      'PUBLISHED': { variant: 'default', text: 'Published', icon: CheckCircle },
      'REJECTED': { variant: 'destructive', text: 'Rejected', icon: AlertTriangle },
      'OBSOLETE': { variant: 'secondary', text: 'Obsolete', icon: Archive }
    };
    
    const config_ = config[status] || { variant: 'secondary', text: status, icon: FileText };
    const Icon = config_.icon;
    return (
      <Badge variant={config_.variant} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        {config_.text}
      </Badge>
    );
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchDocuments(token || '', true);
      toast.success('Documents refreshed');
    } catch (error) {
      toast.error('Failed to refresh documents');
    } finally {
      setRefreshing(false);
    }
  };

  const handleViewDocument = (documentId: string) => {
    // Navigate directly to the secure PDF viewer
    router.push(`/documents/${documentId}/view`);
  };

  // Permission-aware handlers
  const handlePublishDocument = (documentId: string) => {
    return executeWithPermission(
      'document:publish',
      async () => {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "https://dualdauth.onrender.com"}/api/documents/${documentId}/publish`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to publish document');
      }

      await fetchDocuments(token || '', true);
      },
      {
        successMessage: 'Document published successfully!',
        permissionDeniedMessage: 'You don\'t have permission to publish documents.'
      }
    );
  };

  const handleUploadClick = async () => {
    const result = await executeWithPermission(
      'document:create',
      async () => {
        router.push('/documents/upload');
      },
      {
        permissionDeniedMessage: 'You don\'t have permission to upload documents.'
      }
    );
  };

  const handleRequestChanges = (documentId: string) => {
    return executeWithPermission(
      'document:request-changes',
      async () => {
        router.push(`/change-request?documentId=${documentId}`);
      },
      {
        permissionDeniedMessage: 'You don\'t have permission to request document changes.'
      }
    );
  };

  const documentTypes = [
    { value: 'all', label: 'All Types' },
    { value: 'POLICY', label: 'Policy' },
    { value: 'PROCEDURE', label: 'Procedure' },
    { value: 'FORM', label: 'Form' },
    { value: 'GUIDELINE', label: 'Guideline' },
    { value: 'MANUAL', label: 'Manual' },
    { value: 'AUDIT_REPORT', label: 'Audit Report' },
    { value: 'OTHER', label: 'Other' }
  ];

  const statusOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'DRAFT', label: 'Draft' },
    { value: 'UNDER_REVIEW', label: 'Under Review' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'PUBLISHED', label: 'Published' },
    { value: 'REJECTED', label: 'Rejected' },
    { value: 'OBSOLETE', label: 'Obsolete' }
  ];

  return (
    <RequireNotSuperAdmin>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <PageHeader
            title="Document Library"
            description="Browse and access all documents in your institution"
            includeTenantName={false}
          >
            <div className="flex gap-3">
                <Button 
                onClick={handleUploadClick}
                  className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Upload Document
                </Button>
              <Button 
                onClick={handleRefresh}
                variant="outline"
                disabled={refreshing}
              >
                <RefreshCw className={`mr-2 h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </PageHeader>

          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <Card className="bg-gradient-to-r from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Total Documents</p>
                    <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">{documents.length}</p>
                  </div>
                  <FileText className="h-8 w-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-r from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-green-600 dark:text-green-400">Published</p>
                    <p className="text-2xl font-bold text-green-900 dark:text-green-100">
                      {documents.filter(d => d.status === 'PUBLISHED').length}
                    </p>
                  </div>
                  <CheckCircle className="h-8 w-8 text-green-600" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-r from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-yellow-600 dark:text-yellow-400">Under Review</p>
                    <p className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">
                      {documents.filter(d => d.status === 'UNDER_REVIEW').length}
                    </p>
                  </div>
                  <Clock className="h-8 w-8 text-yellow-600" />
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-gradient-to-r from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-purple-600 dark:text-purple-400">Audit Reports</p>
                    <p className="text-2xl font-bold text-purple-900 dark:text-purple-100">
                      {documents.filter(d => d.type === 'AUDIT_REPORT').length}
                    </p>
                  </div>
                  <FileText className="h-8 w-8 text-purple-600" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search documents..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map(option => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by type" />
              </SelectTrigger>
              <SelectContent>
                {documentTypes.map(type => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Documents Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Table className="h-5 w-5 text-blue-600" />
                Documents ({filteredDocuments.length})
              </CardTitle>
              <CardDescription>
                Browse and access your institution's document library
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
                  <p className="text-gray-500">Loading documents...</p>
                </div>
              ) : filteredDocuments.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">No documents found</h3>
                  <p className="text-gray-500">
                    {searchTerm || statusFilter !== 'all' || typeFilter !== 'all' 
                      ? 'Try adjusting your search or filters'
                      : 'No documents are available in the library yet'
                    }
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b dark:border-gray-700">
                        <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">Document</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">Type</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">Status</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">Owner</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">Updated</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-white">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDocuments.map((doc) => (
                        <tr key={doc.id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                          <td className="py-4 px-4">
                            <div>
                              <div className="font-medium text-gray-900 dark:text-white">
                                {doc.title}
                              </div>
                              {doc.description && (
                                <div className="text-sm text-gray-500 dark:text-gray-400 truncate max-w-xs">
                                  {doc.description}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <Badge variant="outline">{doc.type}</Badge>
                          </td>
                          <td className="py-4 px-4">
                            {getStatusBadge(doc.status)}
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-gray-400" />
                              <span className="text-sm text-gray-600 dark:text-gray-400">
                                {doc.owner?.firstName} {doc.owner?.lastName}
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-gray-400" />
                              <span className="text-sm text-gray-600 dark:text-gray-400">
                                {new Date(doc.updatedAt).toLocaleDateString()}
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex gap-2">
                              <Button
                                onClick={() => handleViewDocument(doc.id)}
                                size="sm"
                                className="bg-[#00A79D] hover:bg-[#00A79D]/90 text-white"
                              >
                                <Eye className="mr-2 h-4 w-4" />
                                View Document
                              </Button>
                              <Button
                                onClick={() => router.push(`/documents/${doc.id}`)}
                                variant="outline"
                                size="sm"
                              >
                                <FileText className="mr-2 h-4 w-4" />
                                Details
                              </Button>
                              {doc.type !== 'AUDIT_REPORT' && doc.status === 'DRAFT' && (
                                  <Button
                                    onClick={() => handlePublishDocument(doc.id)}
                                    size="sm"
                                    className="bg-green-600 hover:bg-green-700 text-white"
                                  >
                                    <Upload className="mr-2 h-4 w-4" />
                                    Publish
                                  </Button>
                              )}
                              {doc.status === 'PUBLISHED' && (
                                  <Button
                                    onClick={() => handleRequestChanges(doc.id)}
                                    size="sm"
                                    variant="outline"
                                    className="border-blue-200 text-blue-700 hover:bg-blue-50"
                                  >
                                    <Edit className="mr-2 h-4 w-4" />
                                    Request Changes
                                  </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </RequireNotSuperAdmin>
  );
}
