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
import { 
  FileText, 
  Eye, 
  Clock, 
  User, 
  Calendar,
  CheckCircle,
  AlertCircle,
  Archive,
  Search,
  Table
} from 'lucide-react';
import { useDocumentsStore } from '@/store/documentsStore';
import { RequireNotSuperAdmin } from '@/components/RequireNotSuperAdmin';
import { fetchSecurePdfUrl } from '@/api/document';

export default function DocumentsPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { documents, loading } = useDocumentsStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [viewingDocument, setViewingDocument] = useState<string | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  // Filter documents based on search and filters
  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         doc.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || doc.status === statusFilter;
    const matchesType = typeFilter === 'all' || doc.type === typeFilter;
    
    return matchesSearch && matchesStatus && matchesType;
  });

  const getStatusBadge = (status: string) => {
    const variants = {
      'DRAFT': 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
      'SUBMITTED': 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
      'UNDER_REVIEW': 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
      'APPROVED': 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
      'PUBLISHED': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-400',
      'REJECTED': 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
      'OBSOLETE': 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
    };
    return variants[status as keyof typeof variants] || variants['DRAFT'];
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PUBLISHED':
        return <CheckCircle className="h-4 w-4 text-emerald-600" />;
      case 'UNDER_REVIEW':
      case 'SUBMITTED':
        return <Clock className="h-4 w-4 text-blue-600" />;
      case 'REJECTED':
        return <AlertCircle className="h-4 w-4 text-red-600" />;
      case 'OBSOLETE':
        return <Archive className="h-4 w-4 text-gray-600" />;
      default:
        return <FileText className="h-4 w-4 text-gray-600" />;
    }
  };

  const handleViewDocument = async (documentId: string) => {
    try {
      setViewingDocument(documentId);
      const url = await fetchSecurePdfUrl(documentId, user?.token || '');
      setPdfUrl(url);
    } catch (error) {
      console.error('Failed to load document:', error);
      // Fallback to document details page
      router.push(`/documents/${documentId}`);
    }
  };

  const closeDocumentView = () => {
    setViewingDocument(null);
    setPdfUrl(null);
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
    { value: 'SUBMITTED', label: 'Submitted' },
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
          />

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
                    <p className="text-sm font-medium text-yellow-600 dark:text-yellow-400">Pending Review</p>
                    <p className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">
                      {documents.filter(d => d.status === 'UNDER_REVIEW' || d.status === 'SUBMITTED').length}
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
                    <p className="text-sm font-medium text-purple-600 dark:text-purple-400">Draft</p>
                    <p className="text-2xl font-bold text-purple-900 dark:text-purple-100">
                      {documents.filter(d => d.status === 'DRAFT').length}
                    </p>
                  </div>
                  <FileText className="h-8 w-8 text-purple-600" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card className="mb-6">
            <CardContent className="p-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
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
                    {statusOptions.map((option) => (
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
                    {documentTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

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
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                  <p className="mt-2 text-gray-500">Loading documents...</p>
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
                      <tr className="border-b border-gray-200 dark:border-gray-700">
                        <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-gray-100">Title</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-gray-100">Version</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-gray-100">Status</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-gray-100">Process Owner</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-gray-100">Uploaded By</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-gray-100">Date</th>
                        <th className="text-left py-3 px-4 font-medium text-gray-900 dark:text-gray-100">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredDocuments.map((doc) => (
                        <tr key={doc.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2">
                              <FileText className="h-4 w-4 text-gray-400" />
                              <div>
                                <div className="font-medium text-gray-900 dark:text-gray-100">{doc.title}</div>
                                {doc.description && (
                                  <div className="text-sm text-gray-500 dark:text-gray-400 truncate max-w-xs">
                                    {doc.description}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <span className="text-sm text-gray-600 dark:text-gray-400">
                              v{doc.currentVersion?.version || 'N/A'}
                            </span>
                          </td>
                          <td className="py-4 px-4">
                            <Badge className={getStatusBadge(doc.status)}>
                              {doc.status}
                            </Badge>
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-gray-400" />
                              <span className="text-sm text-gray-600 dark:text-gray-400">
                                {doc.owner ? `${doc.owner.firstName} ${doc.owner.lastName}` : 'N/A'}
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-gray-400" />
                              <span className="text-sm text-gray-600 dark:text-gray-400">
                                {doc.currentVersion?.createdBy ? 
                                  `${doc.currentVersion.createdBy.firstName} ${doc.currentVersion.createdBy.lastName}` : 
                                  'N/A'
                                }
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-gray-400" />
                              <span className="text-sm text-gray-600 dark:text-gray-400">
                                {new Date(doc.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleViewDocument(doc.id)}
                              className="flex items-center gap-1"
                            >
                              <Eye className="h-4 w-4" />
                              View
                            </Button>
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

        {/* Document Viewer Modal */}
        {viewingDocument && pdfUrl && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-900 rounded-lg w-full max-w-6xl h-full max-h-[90vh] flex flex-col">
              <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                  Document Viewer
                </h3>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={closeDocumentView}
                >
                  Close
                </Button>
              </div>
              <div className="flex-1 p-4">
                <iframe
                  src={pdfUrl}
                  className="w-full h-full border-0 rounded"
                  title="Document Viewer"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </RequireNotSuperAdmin>
  );
}
