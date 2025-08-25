'use client';

import { useState, useMemo, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { 
  ArrowLeft, 
  Save, 
  Search, 
  Filter, 
  Shield, 
  CheckSquare, 
  Square,
  Users,
  Settings,
  Eye,
  Edit,
  Plus,
  Building
} from 'lucide-react';
import { usePermissionMatrix } from '@/domains/role-management/hooks/usePermissionMatrix';
import { useRoleManagement } from '@/domains/role-management/hooks/useRoleManagement';

export default function PermissionMatrixPage() {
  const params = useParams();
  const router = useRouter();
  const roleId = params.roleId as string;
  
  const { getRole } = useRoleManagement();
  const {
    permissions,
    rolePermissions,
    categories,
    loading,
    saving,
    togglePermission,
    selectAllPermissions,
    clearAllPermissions,
    selectCategoryPermissions,
    savePermissions
  } = usePermissionMatrix(roleId);

  const [role, setRole] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  // Load role data
  useEffect(() => {
    if (roleId) {
      console.log('Loading role with ID:', roleId);
      getRole(roleId)
        .then((roleData) => {
          console.log('Role loaded successfully:', roleData);
          setRole(roleData);
        })
        .catch((error) => {
          console.error('Failed to load role:', error);
          // Handle role not found gracefully
          if (error.message?.includes('Role not found')) {
            // Redirect back to role management with error
            router.push('/role-management?error=role-not-found');
          }
        });
    }
  }, [roleId, getRole, router]);

  // Filter permissions based on search and category
  const filteredCategories = useMemo(() => {
    let filtered = categories;

    if (selectedCategory && selectedCategory !== 'all') {
      filtered = filtered.filter(cat => cat.name === selectedCategory);
    }

    if (searchQuery) {
      filtered = filtered.map(cat => ({
        ...cat,
        permissions: cat.permissions.filter(perm => 
          perm.module.toLowerCase().includes(searchQuery.toLowerCase()) ||
          perm.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
          perm.description?.toLowerCase().includes(searchQuery.toLowerCase())
        )
      })).filter(cat => cat.permissions.length > 0);
    }

    return filtered;
  }, [categories, selectedCategory, searchQuery]);

  const selectedCount = rolePermissions.size;
  const totalCount = permissions.length;
  
  // Debug logging
  console.log('Permission matrix state:', {
    roleId,
    roleName: role?.name,
    selectedCount,
    totalCount,
    rolePermissionsSize: rolePermissions.size
  });

  const handleSave = async () => {
    try {
      await savePermissions();
    } catch (error) {
      console.error('Failed to save permissions:', error);
    }
  };

  const handleBack = () => {
    router.push('/manage-institutions');
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center py-12">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            <span className="text-gray-600">Loading permissions...</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            onClick={handleBack}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Institution Management
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
              <Shield className="h-8 w-8 text-blue-600" />
              Permission Matrix
            </h1>
            <p className="text-gray-600 mt-2">
              {role ? `Configure permissions for role: ${role.name}` : 'Loading role...'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="text-sm">
            {selectedCount} of {totalCount} permissions selected
          </Badge>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {saving ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Saving...
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Save className="h-4 w-4" />
                Save Permissions
              </div>
            )}
          </Button>
        </div>
      </div>

      {/* Role Summary */}
      {role && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-blue-900 flex items-center gap-2">
                <Shield className="h-5 w-5" />
                {role.name} Role Summary
              </h3>
              <p className="text-blue-700 text-sm mt-1">{role.description}</p>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-blue-900">{selectedCount}</div>
              <div className="text-sm text-blue-700">permissions granted</div>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-4 text-sm text-blue-700">
            <span>Scope: {role.roleScope || 'tenant'}</span>
            <span>•</span>
            <span>Default: {role.isDefault ? 'Yes' : 'No'}</span>
            <span>•</span>
            <span>Removable: {role.isRemovable ? 'Yes' : 'No'}</span>
          </div>
        </div>
      )}

      {/* Search and Filter */}
      <div className="bg-white rounded-lg border p-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search permissions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-400" />
            <Select
              value={selectedCategory}
              onValueChange={setSelectedCategory}
            >
              <SelectTrigger className="w-64">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                <SelectItem value="all" className="font-medium">
                  📋 All Categories ({categories.length})
                </SelectItem>
                <div className="border-t my-2" />
                {categories.map(category => (
                  <SelectItem 
                    key={category.name} 
                    value={category.name}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      {getCategoryIcon(category.name)}
                      <span>{category.name}</span>
                    </div>
                    <span className="text-xs text-gray-500 ml-2">
                      ({category.permissions.length})
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Bulk Actions */}
        <div className="flex items-center gap-2 mt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={selectAllPermissions}
          >
            <CheckSquare className="h-4 w-4 mr-2" />
            Select All
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={clearAllPermissions}
          >
            <Square className="h-4 w-4 mr-2" />
            Clear All
          </Button>
        </div>
      </div>

      {/* Permission Categories */}
      <div className="space-y-6">
        {filteredCategories.map(category => (
          <Card key={category.name}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {getCategoryIcon(category.name)}
                  <CardTitle className="text-lg">{category.name}</CardTitle>
                  <Badge variant="outline" className="text-xs">
                    {category.permissions.length} permissions
                  </Badge>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => selectCategoryPermissions(category.name)}
                >
                  Select All in Category
                </Button>
              </div>
              <p className="text-sm text-gray-600">{category.description}</p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {category.permissions.map(permission => (
                  <div 
                    key={permission.id} 
                    className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50"
                  >
                    <input
                      type="checkbox"
                      checked={rolePermissions.has(permission.id)}
                      onChange={(e) => {
                        console.log('Checkbox clicked for permission:', permission.id, 'Event:', e);
                        togglePermission(permission.id);
                      }}
                      className="h-4 w-4 rounded border border-gray-300"
                    />
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <code className="text-sm bg-gray-100 px-2 py-1 rounded">
                          {permission.module}:{permission.action}
                        </code>
                      </div>
                      {permission.description && (
                        <p className="text-xs text-gray-600 mt-1">
                          {permission.description}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* No Permissions Found */}
      {filteredCategories.length === 0 && (
        <div className="text-center py-8">
          <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No permissions found matching your search criteria.</p>
        </div>
      )}
    </div>
  );
}

function getCategoryIcon(categoryName: string) {
  switch (categoryName) {
    case 'Tenant Management':
      return <Building className="h-5 w-5 text-blue-600" />;
    case 'Department Management':
      return <Users className="h-5 w-5 text-green-600" />;
    case 'User Management':
      return <Users className="h-5 w-5 text-purple-600" />;
    case 'Role Management':
      return <Shield className="h-5 w-5 text-orange-600" />;
    case 'Audit Program Management':
      return <Shield className="h-5 w-5 text-red-600" />;
    case 'Document Management':
      return <Eye className="h-5 w-5 text-indigo-600" />;
    case 'Audit Execution':
      return <CheckSquare className="h-5 w-5 text-teal-600" />;
    case 'Meeting Management':
      return <Plus className="h-5 w-5 text-pink-600" />;
    case 'Communication & Notifications':
      return <Settings className="h-5 w-5 text-yellow-600" />;
    case 'System Administration':
      return <Settings className="h-5 w-5 text-gray-600" />;
    default:
      return <Shield className="h-5 w-5 text-gray-600" />;
  }
} 