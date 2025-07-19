import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Shield, CheckCircle, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

interface SystemAdminMigrationProps {
  token: string;
}

export default function SystemAdminMigration({ token }: SystemAdminMigrationProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [migrationStatus, setMigrationStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const handleMigration = async () => {
    setIsLoading(true);
    setMigrationStatus('idle');
    setErrorMessage('');

    try {
      const response = await fetch('https://dualdauth.onrender.com/api/tenants/fix-system-admin-permissions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (response.ok) {
        setMigrationStatus('success');
        toast.success('SYSTEM_ADMIN permissions migration completed successfully!');
      } else {
        setMigrationStatus('error');
        setErrorMessage(data.message || 'Migration failed');
        toast.error(data.message || 'Migration failed');
      }
    } catch (error) {
      setMigrationStatus('error');
      setErrorMessage('Network error occurred');
      toast.error('Network error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          SYSTEM_ADMIN Permissions Migration
        </CardTitle>
        <CardDescription>
          Fix permissions for existing SYSTEM_ADMIN users who were created before the permission matrix changes.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            This migration will update all existing SYSTEM_ADMIN roles to have the proper permissions 
            based on the permission matrix. This is a one-time operation to fix legacy SYSTEM_ADMIN users.
          </AlertDescription>
        </Alert>

        <div className="space-y-2">
          <h4 className="font-medium">What this migration does:</h4>
          <ul className="list-disc list-inside space-y-1 text-sm text-gray-600">
            <li>Finds all existing SYSTEM_ADMIN roles</li>
            <li>Removes any existing permissions (to avoid duplicates)</li>
            <li>Assigns proper permissions based on the permission matrix</li>
            <li>Ensures SYSTEM_ADMIN users can manage their tenants immediately</li>
          </ul>
        </div>

        {migrationStatus === 'success' && (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              Migration completed successfully! All SYSTEM_ADMIN users now have proper permissions.
            </AlertDescription>
          </Alert>
        )}

        {migrationStatus === 'error' && (
          <Alert className="border-red-200 bg-red-50">
            <AlertTriangle className="h-4 w-4 text-red-600" />
            <AlertDescription className="text-red-800">
              {errorMessage}
            </AlertDescription>
          </Alert>
        )}

        <Button 
          onClick={handleMigration} 
          disabled={isLoading}
          className="w-full"
          variant="default"
        >
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Running Migration...
            </>
          ) : (
            <>
              <Shield className="mr-2 h-4 w-4" />
              Fix SYSTEM_ADMIN Permissions
            </>
          )}
        </Button>

        <p className="text-xs text-gray-500 text-center">
          Only super admins can run this migration. This operation is safe and can be run multiple times.
        </p>
      </CardContent>
    </Card>
  );
} 