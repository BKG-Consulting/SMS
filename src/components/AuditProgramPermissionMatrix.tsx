'use client';

import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Save, RefreshCw, Shield, Users, Settings } from 'lucide-react';
import { toast } from 'sonner';
import { buildApiUrl } from '@/config/api';

interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
}

interface Permission {
  id: string;
  name: string;
  description: string;
  module: string;
}

const AUDIT_PROGRAM_PERMISSIONS = [
  { id: 'auditProgram:create', name: 'Create Audit Program', description: 'Create new audit programs', module: 'Core Operations' },
  { id: 'auditProgram:read', name: 'Read Audit Program', description: 'View audit program details', module: 'Core Operations' },
  { id: 'auditProgram:update', name: 'Update Audit Program', description: 'Modify existing audit programs', module: 'Core Operations' },
  { id: 'auditProgram:delete', name: 'Delete Audit Program', description: 'Delete audit programs', module: 'Core Operations' },
  { id: 'auditProgram:commit', name: 'Commit Audit Program', description: 'Submit audit program for review', module: 'Workflow' },
  { id: 'auditProgram:approve', name: 'Approve Audit Program', description: 'Approve or reject audit programs', module: 'Workflow' },
  { id: 'auditProgram:export', name: 'Export Audit Program', description: 'Export audit program data', module: 'Advanced Operations' },
  { id: 'auditProgram:manage', name: 'Manage Audit Program', description: 'Full audit program management', module: 'Advanced Operations' },
  { id: 'audit:create', name: 'Create Audit', description: 'Create audits within programs', module: 'Audit Management' },
  { id: 'audit:read', name: 'Read Audit', description: 'View audit details', module: 'Audit Management' },
  { id: 'audit:update', name: 'Update Audit', description: 'Modify audit details', module: 'Audit Management' },
  { id: 'audit:delete', name: 'Delete Audit', description: 'Delete audits', module: 'Audit Management' },
  { id: 'audit:assign', name: 'Assign Team', description: 'Assign team members to audits', module: 'Team Management' },
  { id: 'meeting:create', name: 'Create Meeting', description: 'Schedule planning meetings', module: 'Meeting Management' },
  { id: 'meeting:read', name: 'Read Meeting', description: 'View meeting details', module: 'Meeting Management' },
  { id: 'meeting:update', name: 'Update Meeting', description: 'Modify meeting details', module: 'Meeting Management' },
  { id: 'meeting:delete', name: 'Delete Meeting', description: 'Delete meetings', module: 'Meeting Management' }
];

export function AuditProgramPermissionMatrix() {
  const { accessToken } = useAuthStore();
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedModule, setSelectedModule] = useState('all');
  const [permissionMatrix, setPermissionMatrix] = useState<Record<string, Record<string, boolean>>>({});

  useEffect(() => {
    if (accessToken) {
      fetchRoles();
    }
  }, [accessToken]);

  const fetchRoles = async () => {
    try {
      setLoading(true);
      const response = await fetch(buildApiUrl('/api/roles'), {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch roles');
      }

      const data = await response.json();
      setRoles(data.roles || []);

      // Initialize permission matrix
      const matrix: Record<string, Record<string, boolean>> = {};
      data.roles?.forEach((role: Role) => {
        matrix[role.id] = {};
        AUDIT_PROGRAM_PERMISSIONS.forEach(permission => {
          matrix[role.id][permission.id] = role.permissions.includes(permission.id);
        });
      });
      setPermissionMatrix(matrix);

    } catch (error) {
      console.error('Error fetching roles:', error);
      toast.error('Failed to fetch roles');
    } finally {
      setLoading(false);
    }
  };

  const handlePermissionChange = (roleId: string, permissionId: string, checked: boolean) => {
    setPermissionMatrix(prev => ({
      ...prev,
      [roleId]: {
        ...prev[roleId],
        [permissionId]: checked
      }
    }));
  };

  const savePermissions = async () => {
    try {
      setSaving(true);
      
      const updates = Object.entries(permissionMatrix).map(([roleId, permissions]) => ({
        roleId,
        permissions: Object.entries(permissions)
          .filter(([_, hasPermission]) => hasPermission)
          .map(([permissionId, _]) => permissionId)
      }));

      const response = await fetch(buildApiUrl('/api/roles/permissions/batch'), {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ updates })
      });

      if (!response.ok) {
        throw new Error('Failed to save permissions');
      }

      toast.success('Permissions saved successfully');
    } catch (error) {
      console.error('Error saving permissions:', error);
      toast.error('Failed to save permissions');
    } finally {
      setSaving(false);
    }
  };

  const filteredRoles = roles.filter(role =>
    role.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    role.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredPermissions = AUDIT_PROGRAM_PERMISSIONS.filter(permission =>
    selectedModule === 'all' || permission.module === selectedModule
  );

  const modules = [...new Set(AUDIT_PROGRAM_PERMISSIONS.map(p => p.module))];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="flex items-center gap-3">
          <RefreshCw className="h-6 w-6 animate-spin" />
          <span>Loading permission matrix...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search roles..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-64"
            />
          </div>
          
          <Select value={selectedModule} onValueChange={setSelectedModule}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filter by module" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Modules</SelectItem>
              {modules.map(module => (
                <SelectItem key={module} value={module}>{module}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={fetchRoles}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={savePermissions} disabled={saving}>
            <Save className="h-4 w-4 mr-2" />
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </div>

      {/* Permission Matrix */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Permission Matrix
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3 font-medium">Role</th>
                  {filteredPermissions.map(permission => (
                    <th key={permission.id} className="text-center p-3 font-medium min-w-[120px]">
                      <div className="flex flex-col items-center gap-1">
                        <span className="text-xs text-gray-600">{permission.module}</span>
                        <span className="text-sm">{permission.name}</span>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredRoles.map(role => (
                  <tr key={role.id} className="border-b hover:bg-gray-50">
                    <td className="p-3">
                      <div>
                        <div className="font-medium">{role.name}</div>
                        <div className="text-sm text-gray-600">{role.description}</div>
                      </div>
                    </td>
                    {filteredPermissions.map(permission => (
                      <td key={permission.id} className="p-3 text-center">
                        <Checkbox
                          checked={permissionMatrix[role.id]?.[permission.id] || false}
                          onCheckedChange={(checked) => 
                            handlePermissionChange(role.id, permission.id, checked as boolean)
                          }
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{roles.length}</div>
              <div className="text-sm text-blue-700">Total Roles</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {Object.values(permissionMatrix).reduce((total, rolePermissions) => 
                  total + Object.values(rolePermissions).filter(Boolean).length, 0
                )}
              </div>
              <div className="text-sm text-green-700">Total Permissions Assigned</div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">{AUDIT_PROGRAM_PERMISSIONS.length}</div>
              <div className="text-sm text-purple-700">Available Permissions</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
