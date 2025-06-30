import React from 'react';
import { DataTable } from '../DataTable';
import { Role } from '@/types/institution';

interface RolesTabProps {
  roles: Role[];
  columns: any[];
  actions: any[];
  onRefresh: () => void;
  loading: boolean;
  error: string | null;
}

export function RolesTab({ 
  roles, 
  columns, 
  actions, 
  onRefresh, 
  loading, 
  error 
}: RolesTabProps) {
  return (
    <DataTable
      data={roles}
      columns={columns}
      title="Roles"
      actions={actions}
      onRefresh={onRefresh}
      loading={loading}
      error={error}
    />
  );
} 