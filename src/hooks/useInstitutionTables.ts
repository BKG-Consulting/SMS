import { useMemo } from 'react';
import { Settings, Trash2, ShieldCheck } from 'lucide-react';
import { User, Department, Role } from '../types/institution';

interface UseInstitutionTablesProps {
  onEdit: (type: 'department' | 'role' | 'user', data: any) => void;
  onDelete: (type: 'department' | 'role' | 'user', id: string) => void;
  onAssignHod: (department: Department) => void;
  getEligibleHodCandidates: (dept: Department) => User[];
}

export function useInstitutionTables({
  onEdit,
  onDelete,
  onAssignHod,
  getEligibleHodCandidates,
}: UseInstitutionTablesProps) {
  console.log('useInstitutionTables called with props:', { onEdit, onDelete, onAssignHod, getEligibleHodCandidates });

  const departmentColumns = useMemo(() => {
    console.log('Creating departmentColumns');
    return [
      { key: 'name', label: 'Name', sortable: true },
      { key: 'code', label: 'Code', sortable: true },
      {
        key: 'hod',
        label: 'Head of Department',
        render: (dept: Department) => 
          dept.hod ? `${dept.hod.firstName} ${dept.hod.lastName}` : 'Not assigned',
      },
      {
        key: 'isActive',
        label: 'Status',
        render: (dept: Department) => 
          dept.isActive ? 'Active' : 'Inactive',
      },
    ];
  }, []);

  const roleColumns = useMemo(() => {
    console.log('Creating roleColumns');
    return [
      { key: 'name', label: 'Name', sortable: true },
      { key: 'description', label: 'Description' },
      {
        key: 'isSystemRole',
        label: 'Type',
        render: (role: Role) => 
          role.isSystemRole ? 'System' : 'Custom',
      },
      {
        key: 'isActive',
        label: 'Status',
        render: (role: Role) => 
          role.isActive ? 'Active' : 'Inactive',
      },
    ];
  }, []);

  const userColumns = useMemo(() => {
    console.log('Creating userColumns');
    return [
      { key: 'firstName', label: 'First Name', sortable: true },
      { key: 'lastName', label: 'Last Name', sortable: true },
      { key: 'email', label: 'Email', sortable: true },
      {
        key: 'department',
        label: 'Department',
        render: (user: User) => user.department?.name || 'Not assigned',
      },
      {
        key: 'roles',
        label: 'Roles',
        render: (user: User) => 
          user.roles.map(role => role.name).join(', '),
      },
      {
        key: 'isActive',
        label: 'Status',
        render: (user: User) => 
          user.isActive ? 'Active' : 'Inactive',
      },
    ];
  }, []);

  const departmentActions = useMemo(() => {
    console.log('Creating departmentActions');
    return [
      {
        label: 'Edit',
        icon: Settings,
        onClick: (dept: Department) => onEdit('department', dept),
        variant: 'outline' as const,
      },
      {
        label: 'Delete',
        icon: Trash2,
        onClick: (dept: Department) => onDelete('department', dept.id),
        variant: 'destructive' as const,
        disabled: (dept: Department) => false,
      },
      {
        label: 'Make HOD',
        icon: ShieldCheck,
        onClick: (dept: Department) => onAssignHod(dept),
        variant: 'default' as const,
        disabled: (dept: Department) => getEligibleHodCandidates(dept).length === 0,
        hidden: (dept: Department) => false,
      },
    ];
  }, [onEdit, onDelete, onAssignHod, getEligibleHodCandidates]);

  const roleActions = useMemo(() => {
    console.log('Creating roleActions');
    return [
      {
        label: 'Edit',
        icon: Settings,
        onClick: (role: Role) => onEdit('role', role),
        variant: 'outline' as const,
        disabled: (role: Role) => role.isSystemRole,
      },
      {
        label: 'Delete',
        icon: Trash2,
        onClick: (role: Role) => onDelete('role', role.id),
        variant: 'destructive' as const,
        disabled: (role: Role) => role.isSystemRole,
      },
    ];
  }, [onEdit, onDelete]);

  const userActions = useMemo(() => {
    console.log('Creating userActions');
    return [
      {
        label: 'Edit',
        icon: Settings,
        onClick: (user: User) => onEdit('user', user),
        variant: 'outline' as const,
      },
      {
        label: 'Delete',
        icon: Trash2,
        onClick: (user: User) => onDelete('user', user.id),
        variant: 'destructive' as const,
      },
    ];
  }, [onEdit, onDelete]);

  const result = {
    departmentColumns,
    roleColumns,
    userColumns,
    departmentActions,
    roleActions,
    userActions,
  };

  console.log('useInstitutionTables returning:', result);

  return result;
} 