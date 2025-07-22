import React from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Institution } from '@/types/institution';

interface InstitutionHeaderProps {
  institution: Institution | null;
  onRefresh: () => void;
  loading: boolean;
  branding?: any;
}

export function InstitutionHeader({ institution, onRefresh, loading, branding }: InstitutionHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
      <div>
        <h1 className="text-3xl font-bold" style={{ color: branding?.primaryColor || undefined }}>
          {institution?.name || (branding?.name || 'Institution Dashboard')}
        </h1>
        <p className="mt-1" style={{ color: branding?.secondaryColor || '#666' }}>
          Manage your institution's departments, roles, and users
        </p>
      </div>
      
      <div className="flex items-center space-x-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={loading}
          style={{ borderColor: branding?.primaryColor || undefined, color: branding?.primaryColor || undefined }}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} style={{ color: branding?.primaryColor || undefined }} />
          Refresh
        </Button>
      </div>
    </div>
  );
}