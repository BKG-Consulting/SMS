import React, { useEffect } from 'react';
import { DataTable } from '../DataTable';
import { Plus, Lock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useRoles, useRoleActions, useRolesHasFetched } from '@/store/roleStore';

interface RolesTabProps {
  onAddRole?: () => void;
  active: boolean;
  branding?: any;
}

export function RolesTab({ onAddRole, active, branding }: RolesTabProps) {
  const roles = useRoles();
  const { fetchAllRoles, updateRole, deleteRole } = useRoleActions();
  const rolesHasFetched = useRolesHasFetched();
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  useEffect(() => {
    if (active && !rolesHasFetched) {
      setLoading(true);
      setError(null);
      fetchAllRoles()
        .catch((err) => setError(err.message || 'Failed to fetch roles'))
        .finally(() => setLoading(false));
    }
  }, [active, rolesHasFetched, fetchAllRoles]);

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

  // Columns definition (move to a shared config if needed)
  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'description', label: 'Description' },
    {
      key: 'isSystemRole',
      label: 'Type',
      render: (role: any) => role.isSystemRole ? 'System' : 'Custom',
    },
    {
      key: 'isActive',
      label: 'Status',
      render: (role: any) => role.isActive ? 'Active' : 'Inactive',
    },
    {
      key: 'loginDestination',
      label: 'Login Destination',
      render: (role: any) => role.loginDestination || '-',
    },
    {
      key: 'defaultContext',
      label: 'Default Context',
      render: (role: any) => role.defaultContext || '-',
    },
    {
      key: 'isDefault',
      label: 'Default',
      render: (role: any) => role.isDefault ? <Badge className="bg-cyan-100 text-cyan-700">Default</Badge> : null,
    },
    {
      key: 'isRemovable',
      label: 'Removable',
      render: (role: any) =>
        role.isRemovable
          ? null
          : (
            <span title="System role (not removable)">
              <Lock className="h-4 w-4 text-gray-400" />
            </span>
          ),
    },
  ];

  // Actions for DataTable (edit/delete)
  const actions = [
    {
      label: 'Edit',
      icon: undefined,
      onClick: (role: any) => updateRole(role.id, role),
      variant: 'outline' as const,
      disabled: (role: any) => role.isRemovable === false,
    },
    {
      label: 'Delete',
      icon: undefined,
      onClick: (role: any) => deleteRole(role.id),
      variant: 'destructive' as const,
      disabled: (role: any) => role.isRemovable === false,
    },
  ];

  // Deduplicate roles by name (case-insensitive)
  const dedupedRoles = roles.filter((role, idx, arr) =>
    arr.findIndex(r => r.name.trim().toUpperCase() === role.name.trim().toUpperCase()) === idx
  );

  return (
    <div className="relative">
      <div className="bg-white/80 rounded-xl shadow-lg p-4">
        <DataTable
          data={dedupedRoles}
          columns={columns}
          title="Roles"
          actions={actions}
          loading={loading}
          error={error}
        />
      </div>
      {/* Floating Add Role Button */}
      {active && onAddRole && (
        <button
          className="fixed bottom-10 right-10 z-50 bg-cyan-600 hover:bg-cyan-700 text-white rounded-full shadow-lg p-4 transition-all duration-200 flex items-center gap-2"
          onClick={onAddRole}
        >
          <Plus className="h-5 w-5" />
          <span className="hidden md:inline">Add Role</span>
        </button>
      )}
    </div>
  );
}

// Fix for Next.js PageProps type error in findings page
// For src/app/(protected)/audits/[programId]/[auditId]/findings/page.tsx, use inline params destructuring:
//
// export default function Page({ params }: { params: { programId: string; auditId: string } }) {
//   // Use params.programId and params.auditId as needed
//   return <div>Findings Page for Audit {params.auditId} in Program {params.programId}</div>;
// }