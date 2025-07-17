// Utility to check if a user is a Super Admin
export function isSuperAdmin(user: any): boolean {
  return (
    user?.primaryRole?.name?.trim().toUpperCase() === 'SUPER_ADMIN'
  );
} 