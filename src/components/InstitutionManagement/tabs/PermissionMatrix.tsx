import React, { useEffect, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { useAuthStore } from "@/store/authStore";
import Loader from "@/components/ui/loader";
import { fetchRolePermissions, updateRolePermission } from '@/api/roleService';
import { RefreshCw, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';

type Role = { id: string; name: string };
type Permission = { id: string; module: string; action: string; description?: string };
type RolePermission = { id: string; roleId: string; permissionId: string; allowed: boolean };

interface PermissionMatrixProps {
  active: boolean;
  branding?: any;
}

export function PermissionMatrix({ active, branding }: PermissionMatrixProps) {
  const { accessToken, user } = useAuthStore();
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [rolePermissions, setRolePermissions] = useState<RolePermission[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 20;
  const totalPages = Math.ceil(permissions.length / pageSize);
  const [search, setSearch] = useState('');

  const filteredPermissions = search
    ? permissions.filter(
        (perm) =>
          perm.module.toLowerCase().includes(search.toLowerCase()) ||
          perm.action.toLowerCase().includes(search.toLowerCase()) ||
          (perm.description && perm.description.toLowerCase().includes(search.toLowerCase()))
      )
    : permissions;
  const paginatedPermissions = filteredPermissions.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        if (!accessToken) throw new Error('No access token');
        const data = await fetchRolePermissions(user.tenantId, accessToken);
        setRoles(data.roles);
        setPermissions(data.permissions);
        setRolePermissions(data.rolePermissions);
      } catch (e) {
        // handle error
      }
      setLoading(false);
    }
    if (user?.tenantId && accessToken && active) fetchData();
  }, [user?.tenantId, accessToken, active]);

  function isAllowed(roleId: string, permissionId: string) {
    return !!rolePermissions.find(
      (rp) => rp.roleId === roleId && rp.permissionId === permissionId && rp.allowed
    );
  }

  async function handleToggle(roleId: string, permissionId: string, allowed: boolean) {
    setSaving(true);
    setRolePermissions((prev) => {
      const idx = prev.findIndex((rp) => rp.roleId === roleId && rp.permissionId === permissionId);
      if (idx > -1) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], allowed };
        return updated;
      }
      return [...prev, { id: "", roleId, permissionId, allowed }];
    });
    if (accessToken) {
      await updateRolePermission(roleId, permissionId, allowed, accessToken);
    }
    setSaving(false);
  }

  if (loading) return (
    <div className="permission-matrix bg-white/80 rounded-xl shadow-lg border p-6 animate-pulse min-h-[300px]">
      <div className="h-6 w-1/3 bg-gray-200 rounded mb-4" />
      {[...Array(pageSize)].map((_, i) => (
        <div key={i} className="h-8 w-full bg-gray-100 rounded mb-2" />
      ))}
    </div>
  );

  return (
    <div className="relative permission-matrix bg-white/80 rounded-xl shadow-lg border p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Role & Permission Matrix</h2>
        <div className="flex items-center gap-2">
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search permissions..."
            className="w-64 border-gray-300"
            aria-label="Search permissions"
          />
          <button
            className="ml-2 p-2 rounded-full bg-cyan-100 hover:bg-cyan-200 text-cyan-700 shadow"
            onClick={() => active && window.location.reload()}
            aria-label="Refresh"
          >
            <RefreshCw className="h-5 w-5" />
          </button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse">
          <thead className="sticky top-0 bg-white/90 z-10">
            <tr>
              <th className="text-left p-2 font-semibold">Permission</th>
              {roles.map((role) => (
                <th key={role.id} className="text-center p-2 font-semibold">{role.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginatedPermissions.map((perm) => (
              <tr key={perm.id} className="border-t hover:bg-cyan-50 transition-colors">
                <td className="p-2">
                  <span className="font-medium">{perm.module}:{perm.action}</span>
                  {perm.description && (
                    <span className="text-xs text-gray-500 ml-2">{perm.description}</span>
                  )}
                </td>
                {roles.map((role) => (
                  <td key={role.id} className="text-center p-2">
                    <Switch
                      checked={isAllowed(role.id, perm.id)}
                      onCheckedChange={(checked) =>
                        handleToggle(role.id, perm.id, checked)
                      }
                      disabled={saving}
                      aria-label={`Toggle ${perm.module}:${perm.action} for ${role.name}`}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* Modern Pagination Controls */}
      <div className="flex justify-center items-center mt-6 gap-2">
        <button
          className={`px-3 py-1 rounded-full border bg-gray-100 hover:bg-gray-200 transition disabled:opacity-50 ${currentPage === 1 ? 'opacity-50 cursor-not-allowed' : ''}`}
          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
          disabled={currentPage === 1}
          aria-label="Previous page"
        >
          &lt;
        </button>
        {Array.from({ length: totalPages }, (_, i) => (
          <button
            key={i}
            className={`px-3 py-1 rounded-full border ${currentPage === i + 1 ? 'bg-cyan-600 text-white' : 'bg-gray-100 text-gray-700'} font-semibold transition`}
            onClick={() => setCurrentPage(i + 1)}
            aria-label={`Go to page ${i + 1}`}
          >
            {i + 1}
          </button>
        ))}
        <button
          className={`px-3 py-1 rounded-full border bg-gray-100 hover:bg-gray-200 transition disabled:opacity-50 ${currentPage === totalPages ? 'opacity-50 cursor-not-allowed' : ''}`}
          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
          disabled={currentPage === totalPages}
          aria-label="Next page"
        >
          &gt;
        </button>
      </div>
      {saving && <div className="text-sm text-gray-500 mt-2">Saving...</div>}
    </div>
  );
}