import React from 'react';
import { DataTable } from '../DataTable';
import { User } from '@/types/institution';
import { Plus } from 'lucide-react';

interface UsersTabProps {
  users: User[];
  columns: any[];
  actions: any[];
  onRefresh: () => void;
  onAddUser?: () => void;
  loading: boolean;
  error: string | null;
  active?: boolean;
}

export function UsersTab({ 
  users, 
  columns, 
  actions, 
  onRefresh, 
  onAddUser,
  loading, 
  error,
  active
}: UsersTabProps) {
  return (
    <div className="relative">
      <DataTable
        data={users}
        columns={columns}
        title="Users"
        actions={actions}
        onRefresh={onRefresh}
        loading={loading}
        error={error}
      />
      {/* Floating Add User Button */}
      {active && onAddUser && (
        <button
          className="fixed bottom-10 right-10 z-50 bg-cyan-600 hover:bg-cyan-700 text-white rounded-full shadow-lg p-4 transition-all duration-200 flex items-center gap-2"
          onClick={onAddUser}
        >
          <Plus className="h-5 w-5" />
          <span className="hidden md:inline">Add User</span>
        </button>
      )}
    </div>
  );
} 