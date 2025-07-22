import React, { useEffect, useState } from 'react';
import { DataTable } from '../DataTable';
import { Plus } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { getTenantRoles } from '@/api/roleService';

interface RolesTabProps {
  onAddRole?: () => void;
  active?: boolean;
  branding?: any;
}

export function RolesTab({ onAddRole, branding }: RolesTabProps) {
  const { token: accessToken } = useAuth();
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    getTenantRoles(accessToken)
      .then(data => setRoles(data.roles || []))
      .catch((err: Error) => setError(err.message || 'Failed to fetch roles'))
      .finally(() => setLoading(false));
  }, [accessToken]);

  if (!accessToken) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[300px] bg-white/80 rounded-xl shadow-lg">
        <span className="animate-spin text-cyan-500 mb-2"><Plus className="h-8 w-8" /></span>
        <span className="text-gray-500">Loading user/tenant...</span>
      </div>
    );
  }

  // Columns definition
  const columns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'description', label: 'Description', sortable: true },
    // Add more columns as needed
  ];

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
        <span className="text-red-500 mb-2"><Plus className="h-8 w-8" /></span>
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

  return (
    <div className="relative">
      <DataTable
        data={roles}
        columns={columns}
        loading={loading}
        error={error}
      />
      {/* Floating Add Role Button */}
      {onAddRole && (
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