import { useState } from 'react';
import { Role } from '../../types/role.types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { 
  Shield, 
  Edit, 
  Trash2, 
  MoreHorizontal, 
  Users,
  Settings,
  Eye,
  Loader2
} from 'lucide-react';

interface RoleTableProps {
  roles: Role[];
  loading?: boolean;
  onEdit?: (role: Role) => void;
  onEditRole?: (role: Role) => void;
  onDelete?: (roleId: string) => void;
  onDeleteRole?: (roleId: string) => void;
  onManagePermissions?: (roleId: string) => void;
  onViewUsers?: (roleId: string) => void;
}

export function RoleTable({ 
  roles, 
  loading = false,
  onEdit,
  onEditRole,
  onDelete,
  onDeleteRole,
  onManagePermissions,
  onViewUsers
}: RoleTableProps) {
  const [deletingRoles, setDeletingRoles] = useState<Set<string>>(new Set());

  const handleDeleteRole = async (roleId: string) => {
    const deleteHandler = onDelete || onDeleteRole;
    if (!deleteHandler) return;
    
    setDeletingRoles(prev => new Set(prev).add(roleId));
    try {
      await deleteHandler(roleId);
    } finally {
      setDeletingRoles(prev => {
        const newSet = new Set(prev);
        newSet.delete(roleId);
        return newSet;
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-2" />
          <p className="text-gray-600">Loading roles...</p>
        </div>
      </div>
    );
  }

  if (roles.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <Shield className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No roles yet</h3>
          <p className="text-gray-600">Create your first role to get started.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border shadow-sm">
      <Table>
        <TableHeader>
          <TableRow className="bg-gray-50">
            <TableHead className="font-semibold text-gray-900">Role</TableHead>
            <TableHead className="font-semibold text-gray-900">Scope</TableHead>
            <TableHead className="font-semibold text-gray-900">Description</TableHead>
            <TableHead className="font-semibold text-gray-900">Status</TableHead>
            <TableHead className="font-semibold text-gray-900">Created</TableHead>
            <TableHead className="font-semibold text-gray-900 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {roles.map((role) => (
            <TableRow key={role.id} className="hover:bg-gray-50">
              {/* Role Info */}
              <TableCell>
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                    <Shield className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <div className="font-medium text-gray-900">{role.name}</div>
                    <div className="text-sm text-gray-500">ID: {role.id.slice(0, 8)}...</div>
                  </div>
                </div>
              </TableCell>

              {/* Role Scope */}
              <TableCell>
                <Badge 
                  variant={role.roleScope === 'tenant' ? 'default' : 'outline'}
                  className="text-xs"
                >
                  {role.roleScope}
                </Badge>
              </TableCell>

              {/* Description */}
              <TableCell>
                <div className="max-w-xs">
                  {role.description ? (
                    <div className="text-sm text-gray-600 truncate">
                      {role.description}
                    </div>
                  ) : (
                    <span className="text-gray-400 text-sm">No description</span>
                  )}
                </div>
              </TableCell>

              {/* Status */}
              <TableCell>
                <div className="flex items-center space-x-2">
                  {role.isDefault && (
                    <Badge variant="default" className="text-xs">
                      Default
                    </Badge>
                  )}
                  {!role.isRemovable && (
                    <Badge variant="secondary" className="text-xs">
                      System
                    </Badge>
                  )}
                  {role.permissions && role.permissions.length > 0 && (
                    <Badge variant="outline" className="text-xs">
                      {role.permissions.length} permissions
                    </Badge>
                  )}
                </div>
              </TableCell>

              {/* Created Date */}
              <TableCell>
                <div className="text-sm text-gray-500">
                  {new Date(role.createdAt).toLocaleDateString()}
                </div>
              </TableCell>

              {/* Actions */}
              <TableCell className="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    {onViewUsers && (
                      <DropdownMenuItem onClick={() => onViewUsers(role.id)}>
                        <Users className="h-4 w-4 mr-2" />
                        View Users
                      </DropdownMenuItem>
                    )}
                    {onManagePermissions && (
                      <DropdownMenuItem onClick={() => onManagePermissions(role.id)}>
                        <Settings className="h-4 w-4 mr-2" />
                        Manage Permissions
                      </DropdownMenuItem>
                    )}
                    {(onEdit || onEditRole) && (
                      <DropdownMenuItem onClick={() => (onEdit || onEditRole)!(role)}>
                        <Edit className="h-4 w-4 mr-2" />
                        Edit Role
                      </DropdownMenuItem>
                    )}
                    {(onDelete || onDeleteRole) && role.isRemovable && (
                      <DropdownMenuItem 
                        onClick={() => handleDeleteRole(role.id)}
                        disabled={deletingRoles.has(role.id)}
                        className="text-red-600 focus:text-red-600"
                      >
                        {deletingRoles.has(role.id) ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4 mr-2" />
                        )}
                        {deletingRoles.has(role.id) ? 'Deleting...' : 'Delete Role'}
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
} 