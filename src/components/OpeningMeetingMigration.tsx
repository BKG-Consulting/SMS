"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, RefreshCw, CheckCircle, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { migrateOpeningMeeting, getMigrationStatus } from '@/utils/openingMeetingMigration';

interface OpeningMeetingMigrationProps {
  meeting: any;
  accessToken: string;
  onMigrationComplete?: (newMeetingId: string) => void;
}

export default function OpeningMeetingMigration({ 
  meeting, 
  accessToken, 
  onMigrationComplete 
}: OpeningMeetingMigrationProps) {
  const [migrating, setMigrating] = useState(false);
  const [migrationStatus, setMigrationStatus] = useState<{
    existsInNewSystem: boolean;
    existsInOldSystem: boolean;
    needsMigration: boolean;
    newMeetingId?: string;
  } | null>(null);

  const checkMigrationStatus = async () => {
    try {
      const status = await getMigrationStatus(meeting.audit.id, accessToken);
      setMigrationStatus(status);
    } catch (error) {
      console.error('Error checking migration status:', error);
      toast.error('Failed to check migration status');
    }
  };

  const handleMigration = async () => {
    if (!meeting || migrating) return;

    setMigrating(true);
    try {
      const result = await migrateOpeningMeeting(meeting, accessToken);
      
      if (result.success) {
        toast.success('Opening meeting migrated successfully!');
        setMigrationStatus(prev => ({
          ...prev!,
          existsInNewSystem: true,
          needsMigration: false,
          newMeetingId: result.newMeetingId
        }));
        
        if (onMigrationComplete && result.newMeetingId) {
          onMigrationComplete(result.newMeetingId);
        }
      } else {
        toast.error(result.error || 'Migration failed');
      }
    } catch (error: any) {
      console.error('Migration error:', error);
      toast.error(error.message || 'Migration failed');
    } finally {
      setMigrating(false);
    }
  };

  // Auto-check migration status on mount
  useState(() => {
    checkMigrationStatus();
  });

  if (!migrationStatus) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            Checking Migration Status...
          </CardTitle>
        </CardHeader>
      </Card>
    );
  }

  if (!migrationStatus.needsMigration) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            Opening Meeting Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                {migrationStatus.existsInNewSystem ? 'New System' : 'Legacy System'}
              </Badge>
              <span className="text-sm text-gray-600">
                {migrationStatus.existsInNewSystem 
                  ? 'Using the new opening meeting system'
                  : 'Using the legacy meeting system'
                }
              </span>
            </div>
            
            {migrationStatus.existsInNewSystem && (
              <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm text-green-700">
                  ✅ This opening meeting is using the new system with predefined agendas and improved features.
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-orange-600" />
          Opening Meeting Migration
        </CardTitle>
        <CardDescription>
          This opening meeting is using the legacy system. Migrate to the new system for improved features.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              The new opening meeting system provides:
              <ul className="mt-2 ml-4 list-disc space-y-1">
                <li>Predefined agenda items (13 standard items)</li>
                <li>Improved attendance tracking</li>
                <li>Better meeting workflow management</li>
                <li>Enhanced UI/UX</li>
              </ul>
            </AlertDescription>
          </Alert>

          <div className="flex items-center gap-3">
            <Button 
              onClick={handleMigration} 
              disabled={migrating}
              className="bg-orange-600 hover:bg-orange-700"
            >
              {migrating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Migrating...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Migrate to New System
                </>
              )}
            </Button>
            
            <Button 
              variant="outline" 
              onClick={checkMigrationStatus}
              disabled={migrating}
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh Status
            </Button>
          </div>

          <div className="text-xs text-gray-500">
            <p>Migration will:</p>
            <ul className="mt-1 ml-4 list-disc space-y-1">
              <li>Create a new opening meeting in the new system</li>
              <li>Preserve all existing data (notes, attendance, agenda status)</li>
              <li>Maintain the same meeting schedule and venue</li>
              <li>Keep the original meeting for reference</li>
            </ul>
          </div>
        </div>
      </CardContent>
    </Card>
  );
} 