import { useState, useEffect, useMemo } from 'react';
import { Building, ShieldCheck, UserPlus, Settings } from 'lucide-react';
import { User, Department, Role } from '@/types/institution';
import {
  useInstitutionDataActions,
  useUserActions,
  useDepartmentActions,
  useRoleActions,
  useInstitutionUIActions,
} from '@/store/institutionStoreModular';
import { useInstitutionBaseStore } from '@/store/institutionBaseStore';
import { useUsers, useActiveUsers } from '@/store/userStore';
import { useDepartments, useActiveDepartments } from '@/store/departmentStore';
import { useRoles, useActiveRoles, useSystemRoles, useCustomRoles } from '@/store/roleStore';
import { useInstitutionManagement } from './useInstitutionManagement';
import { useAuthStore } from '@/store/authStore';
import { useOptimizedInstitutionStore } from '@/store/optimizedInstitutionStore';

interface UseInstitutionDashboardProps {
  tenantId: string;
}

export function useInstitutionDashboard({ tenantId }: UseInstitutionDashboardProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    type: 'department' | 'role' | 'user' | null;
    mode: 'create' | 'edit';
    data?: any;
  }>({
    isOpen: false,
    type: null,
    mode: 'create',
  });

  const [hodModal, setHodModal] = useState<{ open: boolean; department: Department | null }>({ 
    open: false, 
    department: null 
  });

  // Store selectors
  const institution = useInstitutionBaseStore(state => state.institution);
  const users = useUsers();
  const departments = useDepartments();
  const roles = useRoles();
  const loading = useInstitutionBaseStore(state => state.loading);
  const error = useInstitutionBaseStore(state => state.error);
  const hodCandidates = useInstitutionBaseStore(state => state.computedData.hodCandidates);
  const analytics = useInstitutionBaseStore(state => state.computedData.analytics);

  // Optimized store for cache management
  const optimizedStore = useOptimizedInstitutionStore();

  // Store actions
  const { fetchInstitutionDetails, refreshData, invalidateCache } = useInstitutionDataActions();
  const { createUser, updateUser, deleteUser } = useUserActions();
  const { createDepartment, updateDepartment, deleteDepartment } = useDepartmentActions();
  const { createRole, updateRole, deleteRole } = useRoleActions();
  const { setLoading, setError } = useInstitutionUIActions();

  // Auth and HOD management
  const accessToken = useAuthStore(state => state.accessToken);
  const { handleSetDepartmentHOD } = useInstitutionManagement({ 
    tenantId, 
    token: accessToken || undefined 
  });

  // Effect to clear optimized store cache when tenant changes
  useEffect(() => {
    optimizedStore.actions.setTenant(tenantId);
  }, [tenantId, optimizedStore.actions]);

  // Normalized users with proper roles
  const normalizedUsers = useMemo(() => {
    return users.map((u: User) => {
      if (!u.roles && u.userRoles) {
        return { ...u, roles: u.userRoles.map((ur: any) => ur.role) };
      }
      return u;
    });
  }, [users]);

  // Modal handlers
  const openModal = (type: 'department' | 'role' | 'user', mode: 'create' | 'edit', data?: any) => {
    setModalState({ isOpen: true, type, mode, data });
  };

  const closeModal = () => {
    setModalState({ isOpen: false, type: null, mode: 'create' });
  };

  const handleSubmit = async (data: any) => {
    setLoading(true);
    try {
      switch (modalState.type) {
        case 'department':
          if (modalState.mode === 'create') {
            await createDepartment(data);
          } else {
            await updateDepartment(modalState.data.id, data);
          }
          break;
        case 'role':
          if (modalState.mode === 'create') {
            await createRole(data);
          } else {
            await updateRole(modalState.data.id, data);
          }
          break;
        case 'user':
          if (modalState.mode === 'create') {
            await createUser(data);
          } else {
            await updateUser(modalState.data.id, data);
          }
          break;
      }
      closeModal();
      await refreshData(); // Always refresh after any update to ensure latest data
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // HOD management
  const getEligibleHodCandidates = (dept: Department) => {
    const hodRole = roles.find((r: Role) => r.name.trim().toUpperCase() === 'HOD');
    if (!hodRole) return [];
    return normalizedUsers.filter((u: User) =>
      u.roles && u.roles.some((r: any) => r.id === hodRole.id) &&
      u.isActive &&
      u.departmentId === dept.id &&
      (!dept.hod || u.id !== dept.hod.id)
    );
  };

  const openHodModal = (department: Department) => {
    setHodModal({ open: true, department });
  };

  const closeHodModal = () => {
    setHodModal({ open: false, department: null });
  };

  const handleAssignHod = async (departmentId: string, hodId: string) => {
    console.log('handleAssignHod called with:', { departmentId, hodId });
    try {
      await handleSetDepartmentHOD(departmentId, hodId);
      console.log('HOD assignment successful, refreshing data...');
      await fetchInstitutionDetails(tenantId); // Immediately fetch updated data
      console.log('Data refresh completed');
    } catch (error) {
      console.error('Error assigning HOD:', error);
    }
  };

  // Quick actions
  const quickActions = useMemo(() => [
    {
      label: 'Add Department',
      icon: Building,
      onClick: () => openModal('department', 'create'),
      variant: 'default' as const,
    },
    {
      label: 'Add Role',
      icon: ShieldCheck,
      onClick: () => openModal('role', 'create'),
      variant: 'outline' as const,
    },
    {
      label: 'Add User',
      icon: UserPlus,
      onClick: () => openModal('user', 'create'),
      variant: 'outline' as const,
    },
    {
      label: 'Settings',
      icon: Settings,
      onClick: () => setActiveTab('settings'),
      variant: 'ghost' as const,
    },
  ], []);

  return {
    // State
    activeTab,
    setActiveTab,
    modalState,
    hodModal,
    institution,
    users: normalizedUsers,
    departments,
    roles,
    loading,
    error,
    analytics,
    hodCandidates,
    
    // Actions
    openModal,
    closeModal,
    handleSubmit,
    openHodModal,
    closeHodModal,
    handleAssignHod,
    getEligibleHodCandidates,
    refreshData: () => fetchInstitutionDetails(tenantId),
    invalidateCache, // <-- Expose this
    
    // CRUD actions
    createUser,
    updateUser,
    deleteUser,
    createDepartment,
    updateDepartment,
    deleteDepartment,
    createRole,
    updateRole,
    deleteRole,
    
    // Quick actions
    quickActions,
  };
} 