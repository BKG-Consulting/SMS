'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Search, Filter, Shield } from 'lucide-react';
import { RoleFormModal } from '@/domains/role-management/components/RoleForm/RoleFormModal';
import { RoleCard } from '@/domains/role-management/components/RoleList/RoleCard';
import { useRoleManagement } from '@/domains/role-management/hooks/useRoleManagement';
import { Role, CreateRoleData, RoleFilters } from '@/domains/role-management/types/role.types';

export default function RoleManagementPage() {
  const router = useRouter();
  const { roles, loading, creating, createRole, deleteRole } = useRoleManagement();
  
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [filters, setFilters] = useState<RoleFilters>({});
  const [searchQuery, setSearchQuery] = useState('');

  const handleCreateRole = async (roleData: CreateRoleData) => {
    const newRole = await createRole(roleData);
    if (newRole) {
      // Navigate to permission matrix for the new role
      router.push(`/role-management/${newRole.id}/permissions`);
    }
  };

  const handleDeleteRole = async (roleId: string) => {
    if (confirm('Are you sure you want to delete this role? This action cannot be undone.')) {
      await deleteRole(roleId);
    }
  };

  const handleEditRole = (role: Role) => {
    // Navigate to edit page or open edit modal
    router.push(`/role-management/${role.id}`);
  };

  const handleManagePermissions = (roleId: string) => {
    router.push(`/role-management/${roleId}/permissions`);
  };

  const handleViewUsers = (roleId: string) => {
    router.push(`/role-management/${roleId}/users`);
  };

  const filteredRoles = (Array.isArray(roles) ? roles : []).filter(role => {
    // Add null/undefined checks for role properties
    if (!role || typeof role !== 'object') return false;
    
    const roleName = role.name || '';
    const roleDescription = role.description || '';
    
    const matchesSearch = roleName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         roleDescription.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesScope = !filters.scope || role.roleScope === filters.scope;
    const matchesDefault = filters.isDefault === undefined || role.isDefault === filters.isDefault;
    
    return matchesSearch && matchesScope && matchesDefault;
  });

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <Shield className="h-8 w-8 text-blue-600" />
            Role Management
          </h1>
          <p className="text-gray-600 mt-2">
            Create and manage roles for your institution. Configure permissions for each role.
          </p>
        </div>
        <Button
          onClick={() => setShowCreateModal(true)}
          className="bg-blue-600 hover:bg-blue-700"
        >
          <Plus className="h-4 w-4 mr-2" />
          Create Role
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border p-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search roles..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-400" />
            <Select
              value={filters.scope || 'all'}
              onValueChange={(value) => setFilters(prev => ({ 
                ...prev, 
                scope: value === 'all' ? undefined : value as any
              }))}
            >
              <SelectTrigger className="w-48">
                <SelectValue placeholder="All Scopes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Scopes</SelectItem>
                <SelectItem value="tenant">Tenant-Wide</SelectItem>
                <SelectItem value="department">Department-Specific</SelectItem>
                <SelectItem value="hybrid">Hybrid</SelectItem>
              </SelectContent>
            </Select>
            
            <Select
              value={filters.isDefault?.toString() || 'all'}
              onValueChange={(value) => setFilters(prev => ({ 
                ...prev, 
                isDefault: value === 'all' ? undefined : (value === 'true')
              }))}
            >
              <SelectTrigger className="w-48">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="true">Default Roles</SelectItem>
                <SelectItem value="false">Non-Default Roles</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Role Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-gray-600">Loading roles...</span>
          </div>
        </div>
      ) : filteredRoles.length === 0 ? (
        <div className="text-center py-12">
          <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">
            {searchQuery || Object.keys(filters).length > 0 ? 'No roles found' : 'No roles yet'}
          </h3>
          <p className="text-gray-600 mb-6">
            {searchQuery || Object.keys(filters).length > 0 
              ? 'Try adjusting your search or filters'
              : 'Get started by creating your first role'
            }
          </p>
          {!searchQuery && Object.keys(filters).length === 0 && (
            <Button
              onClick={() => setShowCreateModal(true)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Role
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRoles.map((role) => (
            <RoleCard
              key={role.id}
              role={role}
              onEdit={handleEditRole}
              onDelete={handleDeleteRole}
              onManagePermissions={handleManagePermissions}
              onViewUsers={handleViewUsers}
            />
          ))}
        </div>
      )}

      {/* Create Role Modal */}
      <RoleFormModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSubmit={handleCreateRole}
        loading={creating}
      />
    </div>
  );
} 