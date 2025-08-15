'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Search, Shield, Edit, Trash2, Crown, FolderOpen, Settings, Filter, X } from 'lucide-react';
import { toast } from 'sonner';
import { usePermissions } from '@/context/permission-context';
import { useAuthStore } from '@/store/authStore';
import { permissionService } from '@/domains/role-management/services/permissionService';
import { Permission, PermissionCategory } from '@/domains/role-management/types/role.types';
import CreateModuleModal from '@/components/Modules/CreateModuleModal';
import CreatePermissionModal from '@/components/Modules/CreatePermissionModal';

interface ModuleFormData {
  name: string;
  description: string;
  permissions: {
    action: string;
    description: string;
  }[];
}

interface PermissionFormData {
  module: string;
  action: string;
  description: string;
}

export default function PermissionManagementPage() {
  const { hasPermission, loading: permissionsLoading, refreshPermissions } = usePermissions();
  const { accessToken } = useAuthStore();
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [categories, setCategories] = useState<PermissionCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  
  // Filter states
  const [selectedModule, setSelectedModule] = useState<string>('all');
  const [selectedAction, setSelectedAction] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);
  
  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  
  // Modal states
  const [showCreatePermissionModal, setShowCreatePermissionModal] = useState(false);
  const [showCreateModuleModal, setShowCreateModuleModal] = useState(false);

  const canManagePermissions = !permissionsLoading && hasPermission('permission:manage');

  // Get unique modules and actions for filters
  const uniqueModules = useMemo(() => {
    const modules = [...new Set(permissions.map(p => p.module))];
    return modules.sort();
  }, [permissions]);

  const uniqueActions = useMemo(() => {
    const actions = [...new Set(permissions.map(p => p.action))];
    return actions.sort();
  }, [permissions]);

  // Filter permissions based on search and filters
  const filteredPermissions = useMemo(() => {
    return permissions.filter(permission => {
      const matchesSearch = searchTerm === '' || 
        permission.module.toLowerCase().includes(searchTerm.toLowerCase()) ||
        permission.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
        permission.description?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesModule = selectedModule === 'all' || permission.module === selectedModule;
      const matchesAction = selectedAction === 'all' || permission.action === selectedAction;
      
      return matchesSearch && matchesModule && matchesAction;
    });
  }, [permissions, searchTerm, selectedModule, selectedAction]);

  // Filter categories based on search
  const filteredCategories = useMemo(() => {
    return categories.filter(category => {
      return searchTerm === '' || 
        category.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        category.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        category.permissions.some(p => 
          p.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.description?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    });
  }, [categories, searchTerm]);

  // Pagination logic
  const totalPages = Math.ceil(filteredPermissions.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedPermissions = filteredPermissions.slice(startIndex, endIndex);

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedModule, selectedAction]);

  // Clear all filters
  const clearFilters = () => {
    setSearchTerm('');
    setSelectedModule('all');
    setSelectedAction('all');
    setCurrentPage(1);
  };

  // All useCallback hooks must be called before any conditional returns
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [permissionsData, categoriesData] = await Promise.all([
        permissionService.getPermissions(),
        permissionService.getPermissionCategories()
      ]);

      setPermissions(permissionsData);
      setCategories(categoriesData);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleCreatePermission = useCallback(async (permissionData: PermissionFormData) => {
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL || 'https://dualdauth.onrender.com/api'}/permissions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(permissionData)
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create permission');
      }

      toast.success('Permission created successfully');
      fetchData(); // Refresh data to update categories
    } catch (error) {
      console.error('Error creating permission:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create permission');
      throw error; // Re-throw to let the modal handle it
    }
  }, [accessToken, fetchData]);

  const handleCreateModule = useCallback(async (moduleData: ModuleFormData) => {
    try {
      // Create all permissions for the module using the correct backend URL
      const permissionPromises = moduleData.permissions.map(async (perm) => {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL || 'https://dualdauth.onrender.com/api'}/permissions`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            module: moduleData.name,
            action: perm.action,
            description: perm.description
          })
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || `Failed to create permission: ${perm.action}`);
        }

        return response.json();
      });

      await Promise.all(permissionPromises);
      
      toast.success(`Module "${moduleData.name}" created with ${moduleData.permissions.length} permissions`);
      fetchData(); // Refresh data to update categories
    } catch (error) {
      console.error('Error creating module:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to create module');
      throw error; // Re-throw to let the modal handle it
    }
  }, [accessToken, fetchData]);

  useEffect(() => {
    // Wait for permissions to load before checking permissions
    console.log('[PermissionManagement] permissionsLoading:', permissionsLoading, 'canManagePermissions:', canManagePermissions);
    if (!permissionsLoading && canManagePermissions) {
      fetchData();
    }
  }, [permissionsLoading, canManagePermissions, fetchData]);

  // Show loading state while permissions are being fetched
  if (permissionsLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading permissions...</p>
          <Button 
            onClick={refreshPermissions} 
            className="mt-4"
            variant="outline"
          >
            Refresh Permissions
          </Button>
        </div>
      </div>
    );
  }

  if (!canManagePermissions) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to manage permissions.</p>
          <p className="text-sm text-gray-500 mt-2">
            Required permission: permission:manage
          </p>
          <div className="mt-4 space-y-2">
            <Button 
              onClick={refreshPermissions} 
              variant="outline"
            >
              Refresh Permissions
            </Button>
            <div className="text-xs text-gray-400">
              If you believe you should have access, try refreshing the page or contact your administrator.
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <Crown className="h-8 w-8 text-purple-600" />
          Permission Management
        </h1>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search modules or permissions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-64"
            />
          </div>

          {/* Filter Toggle */}
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2"
          >
            <Filter className="h-4 w-4" />
            Filters
            {(selectedModule !== 'all' || selectedAction !== 'all') && (
              <Badge variant="secondary" className="ml-1">
                {(selectedModule !== 'all' ? 1 : 0) + (selectedAction !== 'all' ? 1 : 0)}
              </Badge>
            )}
          </Button>

          {/* Clear Filters */}
          {(searchTerm || selectedModule !== 'all' || selectedAction !== 'all') && (
            <Button
              variant="ghost"
              onClick={clearFilters}
              className="flex items-center gap-2 text-gray-500 hover:text-gray-700"
            >
              <X className="h-4 w-4" />
              Clear
            </Button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button 
            onClick={() => setShowCreateModuleModal(true)}
            className="bg-green-600 hover:bg-green-700"
          >
            <FolderOpen className="h-4 w-4 mr-2" />
            Create Module
          </Button>
        <Button 
            onClick={() => setShowCreatePermissionModal(true)}
          className="bg-purple-600 hover:bg-purple-700"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Permission
        </Button>
        </div>
      </div>

      {/* Advanced Filters */}
      {showFilters && (
        <div className="mb-6 p-4 border rounded-lg bg-gray-50">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700">Module:</span>
              <Select value={selectedModule} onValueChange={setSelectedModule}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="All modules" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All modules</SelectItem>
                  {uniqueModules.map(module => (
                    <SelectItem key={module} value={module}>{module}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700">Action:</span>
              <Select value={selectedAction} onValueChange={setSelectedAction}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="All actions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All actions</SelectItem>
                  {uniqueActions.map(action => (
                    <SelectItem key={action} value={action}>{action}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="modules">Modules & Categories</TabsTrigger>
          <TabsTrigger value="permissions">All Permissions</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Modules</CardTitle>
                <FolderOpen className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{categories.length}</div>
                <p className="text-xs text-muted-foreground">
                  Active modules
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Permissions</CardTitle>
                <Shield className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{permissions.length}</div>
                <p className="text-xs text-muted-foreground">
                  System permissions
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Average per Module</CardTitle>
                <Settings className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {categories.length > 0 ? Math.round(permissions.length / categories.length) : 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  Permissions per module
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Recent Modules */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Modules</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {categories.slice(0, 5).map((category) => (
                  <div key={category.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-100 rounded-lg">
                        <FolderOpen className="h-4 w-4 text-blue-600" />
                      </div>
                      <div>
                        <div className="font-medium">{category.name}</div>
                        <div className="text-sm text-gray-500">{category.description}</div>
                      </div>
                    </div>
                    <Badge variant="outline">{category.count || category.permissions.length} permissions</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Modules Tab */}
        <TabsContent value="modules" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Modules & Categories</h2>
            <p className="text-gray-600">
              These modules appear as categories in the permission matrix for role assignment. 
              Each module groups related permissions together for better organization.
            </p>
          </div>
          
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
                <span className="text-gray-600">Loading modules...</span>
              </div>
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="text-center py-12">
              <FolderOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchTerm ? 'No matching modules found' : 'No modules yet'}
              </h3>
              <p className="text-gray-600 mb-4">
                {searchTerm 
                  ? 'Try adjusting your search criteria'
                  : 'Get started by creating your first module'
                }
              </p>
              {!searchTerm && (
                <Button
                  onClick={() => setShowCreateModuleModal(true)}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <FolderOpen className="h-4 w-4 mr-2" />
                  Create Your First Module
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCategories.map((category) => (
                <Card key={category.id} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 rounded-lg">
                          <FolderOpen className="h-4 w-4 text-blue-600" />
                        </div>
                        <div>
                          <CardTitle className="text-lg">{category.name}</CardTitle>
                          <p className="text-sm text-gray-600">{category.description}</p>
                        </div>
                      </div>
                      <Badge variant="outline">{category.count || category.permissions.length} permissions</Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {category.permissions.slice(0, 3).map((permission) => (
                        <div key={permission.id} className="flex items-center justify-between text-sm">
                          <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                            {permission.action}
                          </code>
                          <span className="text-gray-500 text-xs">
                            {permission.description}
                          </span>
                        </div>
                      ))}
                      {category.permissions.length > 3 && (
                        <div className="text-xs text-gray-500 text-center pt-2">
                          +{category.permissions.length - 3} more permissions
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Permissions Tab */}
        <TabsContent value="permissions" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">All Permissions</h2>
            <p className="text-gray-600">Individual permissions across all modules</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>System Permissions ({permissions.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" />
                <span className="text-gray-600">Loading permissions...</span>
              </div>
            </div>
          ) : filteredPermissions.length === 0 ? (
            <div className="text-center py-12">
              <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {searchTerm ? 'No matching permissions found' : 'No permissions yet'}
              </h3>
              <p className="text-gray-600 mb-4">
                {searchTerm 
                  ? 'Try adjusting your search criteria'
                  : 'Get started by creating your first permission'
                }
              </p>
              {!searchTerm && (
                <Button
                      onClick={() => setShowCreatePermissionModal(true)}
                  className="bg-purple-600 hover:bg-purple-700"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Create Your First Permission
                </Button>
              )}
            </div>
          ) : (
                <>
            <div className="space-y-4">
                    {paginatedPermissions.map((permission) => (
                <div key={permission.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                  <div className="flex items-center gap-4">
                    <div className="p-2 bg-gray-100 rounded-lg">
                      <Shield className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{permission.module}</span>
                        <span className="text-gray-400">:</span>
                        <span className="font-medium">{permission.action}</span>
                        <Badge variant="outline" className="text-xs">
                          {permission.module}
                        </Badge>
                      </div>
                      {permission.description && (
                        <p className="text-sm text-gray-600 mt-1">{permission.description}</p>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline">
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button size="sm" variant="outline" className="text-red-600 hover:text-red-700">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between mt-6 pt-4 border-t">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <span>
                          Showing {startIndex + 1} to {Math.min(endIndex, filteredPermissions.length)} of {filteredPermissions.length} permissions
                        </span>
            </div>
            
                      <div className="flex items-center gap-2">
                        <Select value={itemsPerPage.toString()} onValueChange={(value) => {
                          setItemsPerPage(parseInt(value));
                          setCurrentPage(1);
                        }}>
                          <SelectTrigger className="w-20">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="5">5</SelectItem>
                            <SelectItem value="10">10</SelectItem>
                            <SelectItem value="20">20</SelectItem>
                            <SelectItem value="50">50</SelectItem>
                          </SelectContent>
                        </Select>
                        
                        <div className="flex items-center gap-1">
              <Button
                variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                            disabled={currentPage === 1}
                          >
                            Previous
                          </Button>
                          
                          <div className="flex items-center gap-1">
                            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                              const page = Math.max(1, Math.min(totalPages - 4, currentPage - 2)) + i;
                              if (page > totalPages) return null;
                              
                              return (
                                <Button
                                  key={page}
                                  variant={currentPage === page ? "default" : "outline"}
                                  size="sm"
                                  onClick={() => setCurrentPage(page)}
                                  className="w-8 h-8 p-0"
                                >
                                  {page}
              </Button>
                              );
                            })}
                          </div>
                          
              <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                            disabled={currentPage === totalPages}
                          >
                            Next
              </Button>
            </div>
          </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modals */}
      <CreatePermissionModal
        open={showCreatePermissionModal}
        onOpenChange={setShowCreatePermissionModal}
        onSubmit={handleCreatePermission}
      />

      <CreateModuleModal
        open={showCreateModuleModal}
        onOpenChange={setShowCreateModuleModal}
        onSubmit={handleCreateModule}
      />
    </div>
  );
} 