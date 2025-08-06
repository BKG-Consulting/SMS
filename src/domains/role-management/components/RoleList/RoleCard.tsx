import { Role } from '../../types/role.types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Shield, 
  Users, 
  Settings, 
  Trash2, 
  Edit, 
  Crown, 
  Building, 
  Home 
} from 'lucide-react';

interface RoleCardProps {
  role: Role;
  onEdit: (role: Role) => void;
  onDelete: (roleId: string) => void;
  onManagePermissions: (roleId: string) => void;
  onViewUsers: (roleId: string) => void;
}

const getScopeIcon = (scope: string) => {
  switch (scope) {
    case 'tenant':
      return <Crown className="h-4 w-4" />;
    case 'department':
      return <Building className="h-4 w-4" />;
    case 'hybrid':
      return <Home className="h-4 w-4" />;
    default:
      return <Shield className="h-4 w-4" />;
  }
};

const getScopeLabel = (scope: string) => {
  switch (scope) {
    case 'tenant':
      return 'Tenant-Wide';
    case 'department':
      return 'Department-Specific';
    case 'hybrid':
      return 'Hybrid';
    default:
      return scope;
  }
};

export function RoleCard({ 
  role, 
  onEdit, 
  onDelete, 
  onManagePermissions, 
  onViewUsers 
}: RoleCardProps) {
  const permissionCount = role.permissions?.length || 0;

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <Shield className="h-5 w-5 text-blue-600" />
              {role.name}
            </CardTitle>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="outline" className="text-xs">
                {getScopeIcon(role.roleScope)}
                {getScopeLabel(role.roleScope)}
              </Badge>
              {role.isDefault && (
                <Badge variant="secondary" className="text-xs">
                  Default
                </Badge>
              )}
              {!role.isRemovable && (
                <Badge variant="destructive" className="text-xs">
                  Protected
                </Badge>
              )}
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {role.description && (
          <p className="text-sm text-gray-600 mb-4 line-clamp-2">
            {role.description}
          </p>
        )}

        <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
          <span>{permissionCount} permissions</span>
          <span>Created {new Date(role.createdAt).toLocaleDateString()}</span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => onManagePermissions(role.id)}
            className="flex-1"
          >
            <Shield className="h-4 w-4 mr-2" />
            Permissions
          </Button>
          
          <Button
            size="sm"
            variant="outline"
            onClick={() => onViewUsers(role.id)}
            className="flex-1"
          >
            <Users className="h-4 w-4 mr-2" />
            Users
          </Button>
        </div>

        <div className="flex items-center gap-2 mt-3">
          <Button
            size="sm"
            variant="outline"
            onClick={() => onEdit(role)}
            className="flex-1"
          >
            <Edit className="h-4 w-4 mr-2" />
            Edit
          </Button>
          
          {role.isRemovable && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onDelete(role.id)}
              className="text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
} 