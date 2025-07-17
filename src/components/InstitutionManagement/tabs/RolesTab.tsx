import React, { useEffect } from 'react';
import { DataTable } from '../DataTable';
import { Role } from '@/types/institution';
import { Plus, Lock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface RolesTabProps {
  roles: Role[];
  columns: any[];
  actions: any[];
  onRefresh: () => void;
  loading: boolean;
  error: string | null;
  active: boolean;
}

export function RolesTab({ 
  roles, 
  columns, 
  actions, 
  onRefresh, 
  loading, 
  error,
  active
}: RolesTabProps) {
  useEffect(() => {
    if (active) {
      onRefresh();
    }
  }, [active, onRefresh]);

  // Modern empty/loading/error states
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] bg-white/80 rounded-xl shadow-lg">
        <span className="animate-spin text-cyan-500 mb-2"><Plus className="h-8 w-8" /></span>
        <span className="text-gray-500">Loading roles...</span>
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] bg-white/80 rounded-xl shadow-lg">
        <span className="text-red-500 mb-2"><Lock className="h-8 w-8" /></span>
        <span className="text-gray-500">{error}</span>
      </div>
    );
  }
  if (!roles || roles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] bg-white/80 rounded-xl shadow-lg">
        <span className="text-cyan-500 mb-2"><Plus className="h-8 w-8" /></span>
        <span className="text-gray-500">No roles found. Click 'Add Role' to create one.</span>
      </div>
    );
  }

  // Enhance columns for badges/icons
  const enhancedColumns = columns.map(col => {
    if (col.key === 'isDefault') {
      return {
        ...col,
        render: (role: any) => role.isDefault ? <Badge className="bg-cyan-100 text-cyan-700">Default</Badge> : null,
      };
    }
    if (col.key === 'isRemovable') {
      return {
        ...col,
        render: (role: any) =>
          role.isRemovable
            ? null
            : (
              <span title="System role (not removable)">
                <Lock className="h-4 w-4 text-gray-400" />
              </span>
            ),
      };
    }
    return col;
  });

  return (
    <div className="relative">
      <div className="bg-white/80 rounded-xl shadow-lg p-4">
        <DataTable
          data={roles}
          columns={enhancedColumns}
          title="Roles"
          actions={actions}
          onRefresh={onRefresh}
          loading={loading}
          error={error}
        />
      </div>
      {/* Floating Add Role Button */}
      {active && (
        <button
          className="fixed bottom-10 right-10 z-50 bg-cyan-600 hover:bg-cyan-700 text-white rounded-full shadow-lg p-4 transition-all duration-200 flex items-center gap-2"
          onClick={onRefresh} // Should be replaced with openModal from parent for real add
        >
          <Plus className="h-5 w-5" />
          <span className="hidden md:inline">Add Role</span>
        </button>
      )}
      {/* Pagination controls can be added here if needed */}
    </div>
  );
} 