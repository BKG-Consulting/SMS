'use client';

import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useInstitutionStore } from '@/store/institutionStore';
import {
  InstitutionInfo,
  TableContainer,
  DepartmentFormModal,
  RoleFormModal,
  UserFormModal,
  DeleteConfirmationModal,
  LoadingSkeleton,
} from '@/components/InstitutionManagement';
import { useModalState } from '@/hooks/useModalState';
import { Department, Role, User } from '@/types/institution';

export default function ManageInstitutionPage() {
  const { user, isAuthenticated } = useAuthStore();
  const {
    institution,
    users,
    loading,
    error,
    fetchInstitutionDetails,
    addDepartment,
    updateDepartment,
    deleteDepartment,
    addRole,
    updateRole,
    deleteRole,
    addUser,
    updateUser,
    deleteUser,
  } = useInstitutionStore();

  const departmentModal = useModalState<Department>();
  const roleModal = useModalState<Role>();
  const userModal = useModalState<User>();
  const deleteModal = useModalState<any>();

  // Fetch institution data when component mounts
  useEffect(() => {
    if (isAuthenticated && user?.tenantId) {
      console.log('ManageInstitutionPage: Fetching institution details for tenant:', user.tenantId);
      fetchInstitutionDetails(user.tenantId);
    }
  }, [isAuthenticated, user?.tenantId, fetchInstitutionDetails]);

  // Handle authentication check
  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 p-6 md:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="bg-red-100 border-red-600 p-6 rounded-lg">
            <p className="text-red-600">Authentication required. Please log in.</p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) return <LoadingSkeleton />;
  
  if (error || !institution) return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="bg-red-100 border-red-600 p-6 rounded-lg">
          <p className="text-red-600">Error: {error || 'Institution data missing'}</p>
        </div>
      </div>
    </div>
  );

  console.log('Departments data:', institution.departments);
  console.log('Users data:', users);
  
  const departmentColumns = [
    { key: 'name', label: 'Name', sortable: true },
    { key: 'code', label: 'Code', sortable: true },
    {
      key: 'head',
      label: 'Head',
      render: (dept: Department) => dept.head ? `${dept.head.firstName} ${dept.head.lastName}` : 'N/A',
    },
    {
      key: 'email',
      label: 'Email',
      render: (dept: Department) => dept.head?.email || 'N/A',
    },
  ];

  const roleColumns = [
    { key: 'name', label: 'Name' },
    {
      key: 'description',
      label: 'Description',
      render: (role: Role) => <span className="max-w-xs truncate whitespace-nowrap">{role.description || 'N/A'}</span>,
    },
  ];

  const userColumns = [
    { key: 'email', label: 'Email' },
    { key: 'firstName', label: 'First Name' },
    { key: 'lastName', label: 'Last Name' },
    {
      key: 'roleIds',
      label: 'Role',
      render: (user: User) => (institution.roles ?? []).find((role) => role.id === user.roleIds?.[0])?.name || 'N/A',
    },
    {
      key: 'departmentId',
      label: 'Department',
      render: (user: User) =>
        (institution.departments?.find((dept) => dept.id === user.departmentId)?.name) || 'None',
    },
  ];

  const handleAddDepartment = async (data: any) => {
    try {
      await addDepartment(user.tenantId, data);
      departmentModal.closeModal();
    } catch (error) {
      console.error('Failed to add department:', error);
    }
  };

  const handleEditDepartment = async (id: string, data: any) => {
    try {
      await updateDepartment(id, data);
      departmentModal.closeModal();
    } catch (error) {
      console.error('Failed to update department:', error);
    }
  };

  const handleDeleteDepartment = async (id: string) => {
    try {
      await deleteDepartment(user.tenantId, id);
      deleteModal.closeDeleteModal();
    } catch (error) {
      console.error('Failed to delete department:', error);
    }
  };

  const handleAddRole = async (data: any) => {
    try {
      await addRole(user.tenantId, data);
      roleModal.closeModal();
    } catch (error) {
      console.error('Failed to add role:', error);
    }
  };

  const handleEditRole = async (id: string, data: any) => {
    try {
      await updateRole(id, data);
      roleModal.closeModal();
    } catch (error) {
      console.error('Failed to update role:', error);
    }
  };

  const handleDeleteRole = async (id: string) => {
    try {
      await deleteRole(user.tenantId, id);
      deleteModal.closeDeleteModal();
    } catch (error) {
      console.error('Failed to delete role:', error);
    }
  };

  const handleAddUser = async (data: any) => {
    try {
      await addUser(user.tenantId, data);
      userModal.closeModal();
    } catch (error) {
      console.error('Failed to add user:', error);
    }
  };

  const handleEditUser = async (id: string, data: any) => {
    try {
      await updateUser(id, data);
      userModal.closeModal();
    } catch (error) {
      console.error('Failed to update user:', error);
    }
  };

  const handleDeleteUser = async (id: string) => {
    try {
      await deleteUser(user.tenantId, id);
      deleteModal.closeDeleteModal();
    } catch (error) {
      console.error('Failed to delete user:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <motion.h1 initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} className="text-3xl md:text-4xl font-bold text-gray-900">
          Manage Institution
        </motion.h1>
        <InstitutionInfo
          institution={{
            ...institution,
            status: institution.status === 'Active' ? 'ACTIVE' : 'INACTIVE',
            // Fix logoUrl type: convert null to undefined
            logoUrl: institution.logoUrl ?? undefined,
            phone: institution.phone ?? undefined,
          }}
        />
        <TableContainer
          title="Departments"
          data={institution.departments ?? []}
          columns={departmentColumns}
          onAdd={() => departmentModal.openModal()}
          onEdit={departmentModal.openModal}
          onDelete={(id) => deleteModal.openDeleteModal(id, 'department', () => handleDeleteDepartment(id))}
          extraProps={{ entityName: 'departments' }}
        />
        <TableContainer
          title="Roles"
          data={institution.roles ?? []}
          columns={roleColumns}
          onAdd={() => roleModal.openModal()}
          onEdit={roleModal.openModal}
          onDelete={(id) => deleteModal.openDeleteModal(id, 'role', () => handleDeleteRole(id))}
          extraProps={{
            entityName: 'roles',
            disableEdit: (role: Role) => role.name === 'ADMIN',
            disableDelete: (role: Role) => role.name === 'ADMIN',
          }}
        />
        <TableContainer
          title="Users"
          data={users}
          columns={userColumns}
          onAdd={() => userModal.openModal()}
          onEdit={userModal.openModal}
          onDelete={(id) => deleteModal.openDeleteModal(id, 'user', () => handleDeleteUser(id))}
          extraProps={{
            entityName: 'users',
            roles: institution.roles,
            departments: institution.departments,
          }}
        />
        <DepartmentFormModal
          isOpen={departmentModal.modalState.isOpen}
          onClose={departmentModal.closeModal}
          onSubmit={departmentModal.modalState.editingItem ? (data) => handleEditDepartment(departmentModal.modalState.editingItem!.id, data) : handleAddDepartment}
          department={departmentModal.modalState.editingItem}
        />
        <RoleFormModal
          isOpen={roleModal.modalState.isOpen}
          onClose={roleModal.closeModal}
          onSubmit={roleModal.modalState.editingItem ? (data) => handleEditRole(roleModal.modalState.editingItem!.id, data) : handleAddRole}
          role={roleModal.modalState.editingItem}
        />
        <UserFormModal
          isOpen={userModal.modalState.isOpen}
          onClose={userModal.closeModal}
          onSubmit={userModal.modalState.editingItem ? (data) => handleEditUser(userModal.modalState.editingItem!.id, data) : handleAddUser}
          user={userModal.modalState.editingItem}
          roles={institution.roles ?? []}
          departments={institution.departments ?? []}
        />
        <DeleteConfirmationModal
          isOpen={!!deleteModal.modalState.deleteInfo}
          onClose={deleteModal.closeDeleteModal}
          onConfirm={deleteModal.modalState.deleteInfo?.action || (() => {})}
          type={deleteModal.modalState.deleteInfo?.type || ''}
        />
      </div>
    </div>
  );
}