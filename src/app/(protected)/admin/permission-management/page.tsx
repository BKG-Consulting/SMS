'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Plus, 
  Search, 
  Filter, 
  Shield, 
  Edit, 
  Trash2, 
  Eye,
  Settings,
  Users,
  FileText,
  Building,
  Calendar,
  MessageSquare,
  AlertTriangle,
  CheckCircle,
  ArrowLeft,
  RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/context/auth-context';
import { usePermissions } from '@/context/permission-context';
import { buildApiUrl } from '@/config/api';

interface Permission {
  id: string;
  module: string;
  action: string;
  description: string;
  category?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface PermissionCategory {
  name: string;
  description: string;
  icon: React.ReactNode;
  color: string;
}

const PERMISSION_CATEGORIES: PermissionCategory[] = [
  {
    name: 'User Management',
    description: 'Manage users, roles, and permissions',
    icon: <Users className="h-4 w-4" />,
    color: 'bg-blue-500'
  },
  {
    name: 'Document Management',
    description: 'Manage documents and change requests',
    icon: <FileText className="h-4 w-4" />,
    color: 'bg-green-500'
  },
  {
    name: 'Audit Management',
    description: 'Manage audit programs and findings',
    icon: <Shield className="h-4 w-4" />,
    color: 'bg-purple-500'
  },
  {
    name: 'Meeting Management',
    description: 'Manage meetings and agendas',
    icon: <Calendar className="h-4 w-4" />,
    color: 'bg-orange-500'
  },
  {
    name: 'Communication',
    description: 'Manage messages and notifications',
    icon: <MessageSquare className="h-4 w-4" />,
    color: 'bg-pink-500'
  },
  {
    name: 'System Administration',
    description: 'System configuration and settings',
    icon: <Settings className="h-4 w-4" />,
    color: 'bg-gray-500'
  },
  {
    name: 'Department Management',
    description: 'Manage departments and HOD assignments',
    icon: <Building className="h-4 w-4" />,
    color: 'bg-indigo-500'
  }
];

export default function PermissionManagementPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { hasPermission } = usePermissions();
  
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingPermission, setEditingPermission] = useState<Permission | null>(null);
  const [formData, setFormData] = useState({
    module: '',
    action: '',
    description: ''
  });

  // Check if user has permission to manage permissions
  const canManagePermissions = hasPermission('permission:manage');

  useEffect(() => {
    if (!canManagePermissions) {
      toast.error('You do not have permission to manage permissions');
      router.push('/dashboard');
      return;
    }

    fetchPermissions();
  }, [canManagePermissions, router]);

  const fetchPermissions = async () => {
    try {
      setLoading(true);
      // Use the same endpoint as the permission matrix
      const response = await fetch(buildApiUrl('/api/role-permissions/permissions'), {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch permissions');
      }

      const data = await response.json();
      setPermissions(data.permissions || []);
    } catch (error) {
      console.error('Error fetching permissions:', error);
      toast.error('Failed to load permissions');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePermission = async () => {
    try {
      const response = await fetch(buildApiUrl('/api/permissions'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create permission');
      }

      toast.success('Permission created successfully');
      setShowCreateDialog(false);
      setFormData({ module: '', action: '', description: '' });
      fetchPermissions();
    } catch (error) {
      console.error('Error creating permission:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create permission');
    }
  };

  const handleUpdatePermission = async () => {
    if (!editingPermission) return;

    try {
      const response = await fetch(buildApiUrl(`/api/permissions/${editingPermission.id}`), {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to update permission');
      }

      toast.success('Permission updated successfully');
      setShowEditDialog(false);
      setEditingPermission(null);
      setFormData({ module: '', action: '', description: '' });
      fetchPermissions();
    } catch (error) {
      console.error('Error updating permission:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update permission');
    }
  };

  const handleDeletePermission = async (permissionId: string) => {
    if (!confirm('Are you sure you want to delete this permission? This action cannot be undone.')) {
      return;
    }

    try {
      const response = await fetch(buildApiUrl(`/api/permissions/${permissionId}`), {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to delete permission');
      }

      toast.success('Permission deleted successfully');
      fetchPermissions();
    } catch (error) {
      console.error('Error deleting permission:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete permission');
    }
  };

  const handleEditPermission = (permission: Permission) => {
    setEditingPermission(permission);
    setFormData({
      module: permission.module,
      action: permission.action,
      description: permission.description
    });
    setShowEditDialog(true);
  };

  // Helper function to get category from module
  const getCategoryFromModule = (module: string): string => {
    const categoryMap: { [key: string]: string } = {
      'user': 'User Management',
      'role': 'User Management',
      'permission': 'System Administration',
      'document': 'Document Management',
      'documentChangeRequest': 'Document Management',
      'documentVersion': 'Document Management',
      'documentApproval': 'Document Management',
      'audit': 'Audit Management',
      'auditProgram': 'Audit Management',
      'auditPlan': 'Audit Management',
      'auditFinding': 'Audit Management',
      'correctiveAction': 'Audit Management',
      'meeting': 'Meeting Management',
      'message': 'Communication',
      'notification': 'Communication',
      'feedback': 'Communication',
      'department': 'Department Management',
      'campus': 'Department Management',
      'tenant': 'System Administration',
      'branding': 'System Administration'
    };
    
    return categoryMap[module] || 'System Administration';
  };

  const filteredPermissions = permissions.filter(permission => {
    const matchesSearch = permission.module.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         permission.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         permission.description.toLowerCase().includes(searchQuery.toLowerCase());
    
    const permissionCategory = getCategoryFromModule(permission.module);
    const matchesCategory = selectedCategory === 'all' || permissionCategory === selectedCategory;
    
    return matchesSearch && matchesCategory;
  });

  const getCategoryIcon = (categoryName: string) => {
    const category = PERMISSION_CATEGORIES.find(cat => cat.name === categoryName);
    return category ? category.icon : <Settings className="h-4 w-4" />;
  };

  const getCategoryColor = (categoryName: string) => {
    const category = PERMISSION_CATEGORIES.find(cat => cat.name === categoryName);
    return category ? category.color : 'bg-gray-500';
  };

  if (!canManagePermissions) {
    return null; // Will redirect in useEffect
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center space-x-4 mb-4">
          <Button 
            variant="ghost" 
            onClick={() => router.push('/admin')}
            className="flex items-center space-x-2"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Admin</span>
          </Button>
        </div>
        
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Shield className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Permission Management</h1>
              <p className="text-gray-600 mt-1">
                Create, edit, and manage system permissions
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <Button 
              onClick={fetchPermissions}
              variant="outline"
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button 
              onClick={() => setShowCreateDialog(true)}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Permission
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Card */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{permissions.length}</div>
              <div className="text-sm text-gray-600">Total Permissions</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {permissions.length}
              </div>
              <div className="text-sm text-gray-600">All Categorized</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {new Set(permissions.map(p => p.module)).size}
              </div>
              <div className="text-sm text-gray-600">Modules</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {new Set(permissions.map(p => getCategoryFromModule(p.module))).size}
              </div>
              <div className="text-sm text-gray-600">Categories</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <Label htmlFor="search">Search Permissions</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  id="search"
                  placeholder="Search by module, action, or description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div className="w-full md:w-48">
              <Label htmlFor="category">Filter by Category</Label>
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {PERMISSION_CATEGORIES.map(category => (
                    <SelectItem key={category.name} value={category.name}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Permissions List */}
      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading permissions...</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredPermissions.map(permission => (
            <Card key={permission.id} className="hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className={`p-2 rounded-lg ${getCategoryColor(getCategoryFromModule(permission.module))}`}>
                      {getCategoryIcon(getCategoryFromModule(permission.module))}
                    </div>
                    
                    <div>
                      <div className="flex items-center space-x-2">
                        <code className="text-sm bg-gray-100 px-2 py-1 rounded font-mono">
                          {permission.module}:{permission.action}
                        </code>
                        <Badge variant="outline" className="text-xs">
                          {getCategoryFromModule(permission.module)}
                        </Badge>
                      </div>
                      <p className="text-gray-600 mt-1">{permission.description}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEditPermission(permission)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeletePermission(permission.id)}
                      className="text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          
          {filteredPermissions.length === 0 && (
            <Card>
              <CardContent className="pt-6">
                <div className="text-center py-8">
                  <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No Permissions Found</h3>
                  <p className="text-gray-600">
                    {searchQuery || selectedCategory !== 'all' 
                      ? 'Try adjusting your search or filter criteria.'
                      : 'No permissions have been created yet.'
                    }
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Create Permission Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Permission</DialogTitle>
            <DialogDescription>
              Define a new permission for the system. Permissions control access to specific features and actions.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="module">Module</Label>
                <Input
                  id="module"
                  value={formData.module}
                  onChange={(e) => setFormData(prev => ({ ...prev, module: e.target.value }))}
                  placeholder="e.g., document, user, audit"
                />
              </div>
              <div>
                <Label htmlFor="action">Action</Label>
                <Input
                  id="action"
                  value={formData.action}
                  onChange={(e) => setFormData(prev => ({ ...prev, action: e.target.value }))}
                  placeholder="e.g., create, read, update"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Describe what this permission allows users to do..."
                rows={3}
              />
            </div>
            
            <div>
              <Label htmlFor="category">Category (Auto-assigned)</Label>
              <Select disabled>
                <SelectTrigger>
                  <SelectValue placeholder="Category is auto-assigned based on module" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto-assigned based on module</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500 mt-1">
                Category is automatically determined based on the module name
              </p>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreatePermission}
              disabled={!formData.module || !formData.action || !formData.description}
            >
              Create Permission
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Permission Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Permission</DialogTitle>
            <DialogDescription>
              Update the permission details. Changes will affect all roles that use this permission.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-module">Module</Label>
                <Input
                  id="edit-module"
                  value={formData.module}
                  onChange={(e) => setFormData(prev => ({ ...prev, module: e.target.value }))}
                  placeholder="e.g., document, user, audit"
                />
              </div>
              <div>
                <Label htmlFor="edit-action">Action</Label>
                <Input
                  id="edit-action"
                  value={formData.action}
                  onChange={(e) => setFormData(prev => ({ ...prev, action: e.target.value }))}
                  placeholder="e.g., create, read, update"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Describe what this permission allows users to do..."
                rows={3}
              />
            </div>
            
            <div>
              <Label htmlFor="edit-category">Category (Auto-assigned)</Label>
              <Select disabled>
                <SelectTrigger>
                  <SelectValue placeholder="Category is auto-assigned based on module" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Auto-assigned based on module</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-gray-500 mt-1">
                Category is automatically determined based on the module name
              </p>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleUpdatePermission}
              disabled={!formData.module || !formData.action || !formData.description}
            >
              Update Permission
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
} 