import React from 'react';
import { DataTable } from '../DataTable';
import { User } from '@/types/institution';

interface UsersTabProps {
  users: User[];
  columns: any[];
  actions: any[];
  onRefresh: () => void;
  loading: boolean;
  error: string | null;
}

export function UsersTab({ 
  users, 
  columns, 
  actions, 
  onRefresh, 
  loading, 
  error 
}: UsersTabProps) {
  return (
    <DataTable
      data={users}
      columns={columns}
      title="Users"
      actions={actions}
      onRefresh={onRefresh}
      loading={loading}
      error={error}
    />
  );
} 