import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/auth-context';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  Building2, 
  Users, 
  UserCheck, 
  ArrowRight,
  Shield,
  GraduationCap,
  Briefcase
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { getDashboardRoute } from '@/utils/institutionUtils';
import { buildApiUrl } from '@/config/api';
import { useAuthStore } from '@/store/authStore';

interface RoleContext {
  id: string;
  name: string;
  type: 'department' | 'institution';
  department?: {
    id: string;
    name: string;
  };
  isDefault: boolean;
  icon: React.ReactNode;
}

export function RoleContextSwitcher() {
  const { user, setUser } = useAuth();
  const { accessToken } = useAuthStore();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [availableContexts, setAvailableContexts] = useState<RoleContext[]>([]);
  const [selectedContext, setSelectedContext] = useState<string>('');

  useEffect(() => {
    if (user) {
      const contexts: RoleContext[] = [];

      // Add department roles
      if (user.departmentRoles) {
        user.departmentRoles.forEach((deptRole: any) => {
          if (deptRole.role) {
            contexts.push({
              id: `${deptRole.id}-dept`,
              name: deptRole.role.name,
              type: 'department',
              department: deptRole.department,
              isDefault: deptRole.isPrimaryRole || false,
              icon: deptRole.role.name === 'HOD' ? <Shield className="h-4 w-4" /> : <Users className="h-4 w-4" />
            });
          }
        });
      }

      // Add institution roles
      if (user.userRoles) {
        user.userRoles.forEach((userRole: any) => {
          contexts.push({
            id: `${userRole.id}-inst`,
            name: userRole.name,
            type: 'institution',
            isDefault: userRole.isDefault || false,
            icon: getRoleIcon(userRole.name)
          });
        });
      }

      setAvailableContexts(contexts);
      
      // Set current default context
      const currentDefault = contexts.find(ctx => ctx.isDefault);
      if (currentDefault) {
        setSelectedContext(currentDefault.id);
      }
    }
  }, [user]);

  const getRoleIcon = (roleName: string) => {
    switch (roleName.toUpperCase()) {
      case 'PRINCIPAL':
        return <GraduationCap className="h-4 w-4" />;
      case 'AUDITOR':
        return <Shield className="h-4 w-4" />;
      case 'ADMIN':
        return <UserCheck className="h-4 w-4" />;
      case 'MR':
        return <Building2 className="h-4 w-4" />;
      default:
        return <Briefcase className="h-4 w-4" />;
    }
  };

  const handleContextSwitch = async (contextId: string) => {
    if (!user || !accessToken) return;

    setIsLoading(true);
    try {
      const context = availableContexts.find(ctx => ctx.id === contextId);
      if (!context) return;

      // Call API to set default role
      const response = await fetch(buildApiUrl('/api/users/set-default-role'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          roleId: contextId.split('-')[0],
          type: context.type === 'institution' ? 'userRole' : 'userDepartmentRole'
        })
      });

      if (!response.ok) {
        throw new Error('Failed to switch role context');
      }

      // Update local user state
      const updatedUser = {
        ...user,
        defaultRole: {
          id: contextId.split('-')[0],
          name: context.name
        }
      };
      setUser(updatedUser);

      // Redirect to appropriate dashboard
      const dashboardRoute = getDashboardRoute(updatedUser);
      router.push(dashboardRoute);

      toast.success(`Switched to ${context.name} context`);
    } catch (error) {
      console.error('Failed to switch context:', error);
      toast.error('Failed to switch role context');
    } finally {
      setIsLoading(false);
    }
  };

  const getCurrentContext = () => {
    return availableContexts.find(ctx => ctx.isDefault);
  };

  if (!user || availableContexts.length === 0) {
    return null;
  }

  const currentContext = getCurrentContext();

  return (
    <Card className="w-full max-w-md bg-white/80 backdrop-blur-sm border-slate-200/60">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg font-semibold text-slate-800 flex items-center gap-2">
          <UserCheck className="h-5 w-5 text-cyan-600" />
          Role Context
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Current Context Display */}
        {currentContext && (
          <div className="p-3 bg-cyan-50 border border-cyan-200 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              {currentContext.icon}
              <span className="font-medium text-cyan-800">
                Current: {currentContext.name}
              </span>
              <Badge variant="secondary" className="text-xs">
                {currentContext.type}
              </Badge>
            </div>
            {currentContext.department && (
              <p className="text-sm text-cyan-700">
                Department: {currentContext.department.name}
              </p>
            )}
          </div>
        )}

        {/* Context Switcher */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-slate-700">
            Switch Context
          </label>
          <Select 
            value={selectedContext} 
            onValueChange={setSelectedContext}
            disabled={isLoading}
          >
            <SelectTrigger className="border-slate-300 focus:ring-cyan-500">
              <SelectValue placeholder="Select role context" />
            </SelectTrigger>
            <SelectContent>
              {availableContexts.map((context) => (
                <SelectItem key={context.id} value={context.id}>
                  <div className="flex items-center gap-2">
                    {context.icon}
                    <span>{context.name}</span>
                    <Badge variant="outline" className="text-xs">
                      {context.type}
                    </Badge>
                    {context.isDefault && (
                      <Badge variant="secondary" className="text-xs">
                        Current
                      </Badge>
                    )}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Switch Button */}
        <Button
          onClick={() => handleContextSwitch(selectedContext)}
          disabled={isLoading || !selectedContext || selectedContext === currentContext?.id}
          className="w-full bg-cyan-600 hover:bg-cyan-700 text-white"
        >
          {isLoading ? (
            <div className="flex items-center gap-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              Switching...
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <ArrowRight className="h-4 w-4" />
              Switch Context
            </div>
          )}
        </Button>

        {/* Available Contexts List */}
        <div className="space-y-2">
          <h4 className="text-sm font-medium text-slate-700">Available Contexts</h4>
          <div className="space-y-1">
            {availableContexts.map((context) => (
              <div 
                key={context.id}
                className={`flex items-center justify-between p-2 rounded-md text-sm ${
                  context.isDefault 
                    ? 'bg-cyan-50 border border-cyan-200' 
                    : 'bg-slate-50 border border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  {context.icon}
                  <span className="font-medium">{context.name}</span>
                  <Badge variant="outline" className="text-xs">
                    {context.type}
                  </Badge>
                </div>
                {context.isDefault && (
                  <Badge variant="secondary" className="text-xs">
                    Active
                  </Badge>
                )}
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
} 