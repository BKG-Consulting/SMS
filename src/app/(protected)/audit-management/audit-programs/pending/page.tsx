'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { auditProgramService } from '@/api/auditProgramService';
import { usePermissionCheck } from '@/hooks/usePermissionCheck';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Eye, Search, Clock, Users, Target, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { AuditProgram } from '@/types/audit';

export default function PendingApprovalPrograms() {
  const router = useRouter();
  const { user, accessToken } = useAuthStore();
  const { hasPermission } = usePermissionCheck();
  const [programs, setPrograms] = useState<AuditProgram[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [permissionsLoading, setPermissionsLoading] = useState(true);
  const [canApprovePrograms, setCanApprovePrograms] = useState(false);

  // Check permissions on mount
  useEffect(() => {
    const checkPermissions = async () => {
      try {
        const approvePermission = await hasPermission('auditProgram:approve');
        setCanApprovePrograms(approvePermission);
      } catch (error) {
        console.error('Error checking permissions:', error);
        setCanApprovePrograms(false);
      } finally {
        setPermissionsLoading(false);
      }
    };

    checkPermissions();
  }, [hasPermission]);

  useEffect(() => {
    if (!permissionsLoading && !canApprovePrograms) {
      router.push('/audit-management/audit-programs');
      return;
    }

    if (accessToken && !permissionsLoading && canApprovePrograms) {
      fetchPendingPrograms();
    }
  }, [accessToken, canApprovePrograms, permissionsLoading]);

  const fetchPendingPrograms = async () => {
    try {
      setLoading(true);
      const response = await auditProgramService.getAuditPrograms({ status: 'UNDER_REVIEW' });
      setPrograms(response.data);
    } catch (error) {
      console.error('Error fetching pending programs:', error);
      toast.error('Failed to fetch pending programs');
    } finally {
      setLoading(false);
    }
  };

  const filteredPrograms = programs.filter(program =>
    program.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    program.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };



  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <Button 
            variant="ghost" 
            onClick={() => router.push('/audit-management/audit-programs')}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to All Programs
          </Button>
          <h1 className="text-3xl font-bold text-gray-900">Programs Pending Approval</h1>
          <p className="text-gray-600 mt-2">
            Review and approve audit programs submitted by Management Representatives
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-orange-100 rounded-lg">
                <Clock className="h-6 w-6 text-orange-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Pending Review</p>
                <p className="text-2xl font-bold text-gray-900">{programs.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-blue-100 rounded-lg">
                <Target className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Total Programs</p>
                <p className="text-2xl font-bold text-gray-900">
                  {programs.reduce((total, program) => total + (program.audits?.length || 0), 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-green-100 rounded-lg">
                <Users className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Total Audits</p>
                <p className="text-2xl font-bold text-gray-900">
                  {programs.reduce((total, program) => total + (program.audits?.length || 0), 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search programs by title or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Programs Table */}
      <Card>
        <CardHeader>
          <CardTitle>Programs Requiring Your Review</CardTitle>
          <CardDescription>
            Click on any program to review its details and make a decision
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredPrograms.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Program Title</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Audits</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPrograms.map((program) => (
                    <TableRow key={program.id} className="hover:bg-gray-50">
                      <TableCell>
                        <div>
                          <div className="font-medium text-gray-900">{program.title}</div>
                          <div className="text-sm text-gray-500 truncate max-w-xs">
                            {program.objectives.replace(/<[^>]*>/g, '').substring(0, 100)}...
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-gray-600">
                          {formatDate(program.createdAt)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">
                            {program.audits?.length || 0} audits
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className="bg-orange-100 text-orange-800">
                          Under Review
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          onClick={() => router.push(`/audit-management/audit-programs/${program.id}`)}
                          className="bg-orange-600 hover:bg-orange-700"
                          size="sm"
                        >
                          <Eye className="h-4 w-4 mr-2" />
                          Review & Approve
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12">
              <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchTerm ? 'No matching programs found' : 'No programs pending approval'}
              </h3>
              <p className="text-gray-600 mb-4">
                {searchTerm 
                  ? 'Try adjusting your search terms'
                  : 'All audit programs have been reviewed or are still in draft status'
                }
              </p>
              {searchTerm && (
                <Button 
                  variant="outline" 
                  onClick={() => setSearchTerm('')}
                  size="sm"
                >
                  Clear Search
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
} 