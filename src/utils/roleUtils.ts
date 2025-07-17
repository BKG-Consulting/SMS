// Utility to check if a user is a Super Admin
export function isSuperAdmin(user: any): boolean {
  return (
    user?.primaryRole?.name?.trim().toUpperCase() === 'SUPER_ADMIN'
  );
}

// Generic role check utility
export function roleCheck(user: any, roleName: string): boolean {
  if (!user || !roleName) return false;
  const target = roleName.trim().toUpperCase();
  // Check defaultRole
  if (user.defaultRole?.name?.trim().toUpperCase() === target) return true;
  // Check userRoles array
  if (Array.isArray(user.userRoles) && user.userRoles.some((r: any) => (r.name?.trim().toUpperCase() === target))) return true;
  // Check roles array (may be objects or strings)
  if (Array.isArray(user.roles) && user.roles.some((r: any) => {
    if (typeof r === 'string') return r.trim().toUpperCase() === target;
    if (typeof r === 'object' && r.name) return r.name.trim().toUpperCase() === target;
    return false;
  })) return true;
  // Check primaryRole
  if (user.primaryRole?.name?.trim().toUpperCase() === target) return true;
  return false;
}

// Utility to check if the user's defaultRole matches the given roleName (case-insensitive)
export function hasDefaultRole(user: any, roleName: string): boolean {
  if (!user || !user.defaultRole || !roleName) return false;
  return user.defaultRole.name?.trim().toUpperCase() === roleName.trim().toUpperCase();
} 