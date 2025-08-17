"use client";

import React from 'react';
import { usePermissions } from '@/context/permission-context';
import { useAuth } from '@/context/auth-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';

export const PermissionDebug: React.FC = () => {
  const { user } = useAuth();
  const { 
    permissions, 
    loading, 
    error, 
    hydrated, 
    hasPermission, 
    refreshPermissions,
    isReady 
  } = usePermissions();

  const testPermissions = [
    'auditProgram:approve',
    'auditProgram:update',
    'audit:assign',
    'document:publish',
    'documentChangeRequest:apply'
  ];

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          🔍 Permission Debug Panel
          <Button 
            variant="outline" 
            size="sm" 
            onClick={refreshPermissions}
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Status */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-sm text-muted-foreground">Status</div>
            <Badge variant={isReady() ? "default" : "secondary"}>
              {isReady() ? "Ready" : "Loading"}
            </Badge>
          </div>
          <div className="text-center">
            <div className="text-sm text-muted-foreground">Hydrated</div>
            <Badge variant={hydrated ? "default" : "destructive"}>
              {hydrated ? "Yes" : "No"}
            </Badge>
          </div>
          <div className="text-center">
            <div className="text-sm text-muted-foreground">Loading</div>
            <Badge variant={loading ? "default" : "secondary"}>
              {loading ? "Yes" : "No"}
            </Badge>
          </div>
          <div className="text-center">
            <div className="text-sm text-muted-foreground">Permissions</div>
            <Badge variant="outline">{permissions.length}</Badge>
          </div>
        </div>

        {/* User Info */}
        {user && (
          <div className="border rounded-lg p-4">
            <h3 className="font-semibold mb-2">👤 User Info</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
              <div><strong>Email:</strong> {user.email}</div>
              <div><strong>ID:</strong> {user.id}</div>
              <div><strong>Tenant ID:</strong> {user.tenantId}</div>
              <div><strong>Roles:</strong> {user.userRoles?.map((r: any) => r.role?.name).join(', ')}</div>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="border border-destructive rounded-lg p-4">
            <h3 className="font-semibold text-destructive mb-2">❌ Error</h3>
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Test Permissions */}
        <div className="border rounded-lg p-4">
          <h3 className="font-semibold mb-2">🧪 Test Permissions</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {testPermissions.map(permission => (
              <div key={permission} className="flex items-center justify-between">
                <span className="text-sm font-mono">{permission}</span>
                <Badge variant={hasPermission(permission) ? "default" : "secondary"}>
                  {hasPermission(permission) ? "✅" : "❌"}
                </Badge>
              </div>
            ))}
          </div>
        </div>

        {/* All Permissions */}
        {permissions.length > 0 && (
          <div className="border rounded-lg p-4">
            <h3 className="font-semibold mb-2">📋 All Permissions ({permissions.length})</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-60 overflow-y-auto">
              {permissions.map(permission => (
                <div key={permission.id} className="text-sm font-mono bg-muted p-2 rounded">
                  {permission.module}:{permission.action}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}; 