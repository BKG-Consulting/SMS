import React, { useMemo, useEffect } from 'react';
import { Activity } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { User, Institution } from '@/types/institution';
import { useOptimizedInstitutionStore } from '@/store/optimizedInstitutionStore';

interface OverviewTabProps {
  users?: User[]; // Made optional - will use optimized store
  institution?: Institution | null; // Made optional - will use optimized store
  branding?: any;
}

export function OverviewTab({ users: propUsers, institution: propInstitution, branding }: OverviewTabProps) {
  // Get data from optimized store instead of props
  const optimizedStore = useOptimizedInstitutionStore();
  const users = useMemo(() => propUsers || optimizedStore.selectors.getAllUsers(), [propUsers, optimizedStore.selectors]);
  const institution = useMemo(() => propInstitution || optimizedStore.institution, [propInstitution, optimizedStore.institution]);

  // Fetch data if not available
  useEffect(() => {
    if (users.length === 0) {
      console.log('👥 Fetching users for overview tab...');
      optimizedStore.actions.fetchUsers({ force: false });
    }
    if (!institution) {
      console.log('🏢 Institution data missing for overview tab...');
      // Institution data is typically loaded when the store is set up
    }
  }, [users.length, institution, optimizedStore.actions]);
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2" style={{ color: branding?.primaryColor }}>
            <Activity className="h-5 w-5" style={{ color: branding?.primaryColor }} />
            <span>Recent Activity</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {users.slice(0, 5).map((user: User) => (
              <div key={user.id} className="flex items-center space-x-3">
                <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center">
                  <span className="text-sm font-medium">
                    {user.firstName[0]}{user.lastName[0]}
                  </span>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">
                    {user.firstName} {user.lastName}
                  </p>
                  <p className="text-xs text-gray-500">
                    Joined {new Date(user.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <Badge variant={user.isActive ? 'default' : 'secondary'}>
                  {user.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Institution Stats */}
      <Card>
        <CardHeader>
          <CardTitle>Institution Statistics</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Institution Type</span>
              <Badge variant="outline">{institution?.type}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Status</span>
              <Badge variant={institution?.status === 'ACTIVE' ? 'default' : 'secondary'}>
                {institution?.status}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Domain</span>
              <span className="text-sm font-medium">{institution?.domain}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Established</span>
              <span className="text-sm font-medium">
                {institution?.establishedYear || 'Not specified'}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}