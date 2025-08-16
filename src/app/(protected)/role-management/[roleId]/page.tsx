'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Shield, Save, Loader2, AlertCircle } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useRoleManagement } from '@/domains/role-management/hooks/useRoleManagement';
import { Role, UpdateRoleData } from '@/domains/role-management/types/role.types';

export default function RoleEditPage() {
  const params = useParams();
  const router = useRouter();
  const roleId = params.roleId as string;
  
  const { getRole, updateRole } = useRoleManagement();
  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    roleScope: 'tenant' as 'tenant' | 'department' | 'hybrid',
    loginDestination: '',
    defaultContext: '',
    isDefault: false,
    isRemovable: true
  });

  // Load role data
  useEffect(() => {
    if (roleId) {
      loadRole();
    }
  }, [roleId]);

  const loadRole = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const roleData = await getRole(roleId);
      if (!roleData) {
        throw new Error('Role not found');
      }
      
      setRole(roleData);
      
      // Populate form data
      setFormData({
        name: roleData.name || '',
        description: roleData.description || '',
        roleScope: roleData.roleScope || 'tenant',
        loginDestination: roleData.loginDestination || '',
        defaultContext: roleData.defaultContext || '',
        isDefault: roleData.isDefault || false,
        isRemovable: roleData.isRemovable !== false // Default to true unless explicitly false
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load role';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (field: keyof typeof formData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!role) return;
    
    try {
      setSaving(true);
      
      await updateRole(role.id, formData);
      
      toast.success('Role updated successfully');
      
      // Navigate back to role management
      router.push('/manage-institutions?tab=roles');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update role';
      toast.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    router.push('/manage-institutions?tab=roles');
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-2" />
            <p className="text-gray-600">Loading role details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <AlertCircle className="h-8 w-8 text-red-600 mx-auto mb-2" />
            <p className="text-red-600 mb-4">{error}</p>
            <Button onClick={handleCancel} variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Roles
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!role) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <AlertCircle className="h-8 w-8 text-red-600 mx-auto mb-2" />
            <p className="text-red-600 mb-4">Role not found</p>
            <Button onClick={handleCancel} variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Roles
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-4">
          <Button 
            variant="outline" 
            size="sm"
            onClick={handleCancel}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Roles
          </Button>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
            <Shield className="h-6 w-6 text-blue-600" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Edit Role</h1>
            <p className="text-gray-600">Update role details and configuration</p>
          </div>
        </div>
      </div>

      {/* Role Info Card */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Role Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium">Role ID</Label>
              <p className="text-sm text-gray-600 mt-1">{role.id}</p>
            </div>
            <div>
              <Label className="text-sm font-medium">Created</Label>
              <p className="text-sm text-gray-600 mt-1">
                {new Date(role.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div>
              <Label className="text-sm font-medium">Last Updated</Label>
              <p className="text-sm text-gray-600 mt-1">
                {new Date(role.updatedAt).toLocaleDateString()}
              </p>
            </div>
            <div>
              <Label className="text-sm font-medium">Status</Label>
              <div className="flex gap-2 mt-1">
                {role.isDefault && (
                  <Badge variant="default" className="text-xs">Default</Badge>
                )}
                {!role.isRemovable && (
                  <Badge variant="secondary" className="text-xs">System Role</Badge>
                )}
                <Badge variant="outline" className="text-xs">{role.roleScope}</Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Edit Form */}
      <Card>
        <CardHeader>
          <CardTitle>Edit Role Details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="name">Role Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Enter role name"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="roleScope">Role Scope *</Label>
                <Select
                  value={formData.roleScope}
                  onValueChange={(value) => handleInputChange('roleScope', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select scope" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="tenant">Tenant</SelectItem>
                    <SelectItem value="department">Department</SelectItem>
                    <SelectItem value="hybrid">Hybrid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleInputChange('description', e.target.value)}
                placeholder="Enter role description"
                rows={3}
              />
            </div>

            {/* Configuration */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="loginDestination">Login Destination</Label>
                <Input
                  id="loginDestination"
                  value={formData.loginDestination}
                  onChange={(e) => handleInputChange('loginDestination', e.target.value)}
                  placeholder="e.g., /dashboard, /admin"
                />
                <p className="text-xs text-gray-500">
                  Where users with this role will be redirected after login
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="defaultContext">Default Context</Label>
                <Input
                  id="defaultContext"
                  value={formData.defaultContext}
                  onChange={(e) => handleInputChange('defaultContext', e.target.value)}
                  placeholder="e.g., dashboard, admin"
                />
                <p className="text-xs text-gray-500">
                  Default context for this role
                </p>
              </div>
            </div>

            {/* Settings */}
            <div className="space-y-4">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isDefault"
                  checked={formData.isDefault}
                  onChange={(e) => handleInputChange('isDefault', e.target.checked)}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="isDefault" className="text-sm">
                  Set as default role for new users
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isRemovable"
                  checked={formData.isRemovable}
                  onChange={(e) => handleInputChange('isRemovable', e.target.checked)}
                  className="rounded border-gray-300"
                  disabled={!role.isRemovable} // Can't make system roles removable
                />
                <Label htmlFor="isRemovable" className="text-sm">
                  Allow this role to be deleted
                </Label>
                {!role.isRemovable && (
                  <Badge variant="secondary" className="text-xs ml-2">System Role</Badge>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-6 border-t">
              <Button 
                type="button" 
                variant="outline" 
                onClick={handleCancel}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={saving}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
} 