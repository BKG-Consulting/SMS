import React from 'react';
import { Activity } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { User, Institution } from '@/types/institution';

interface OverviewTabProps {
  users: User[];
  institution: Institution | null;
  branding?: any;
}

export function OverviewTab({ users, institution, branding }: OverviewTabProps) {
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