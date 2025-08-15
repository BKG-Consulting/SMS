import { 
  Institution, 
  Department, 
  Role, 
  User, 
  InstitutionAnalytics,
  ComputedInstitutionData,
  DepartmentFormData,
  RoleFormData,
  UserFormData
} from '@/types/institution';

// Data transformation utilities
export const transformInstitutionData = (data: any): Institution => ({
  id: data.id,
  name: data.name,
  domain: data.domain,
  email: data.email,
  type: data.type,
  logoUrl: data.logoUrl,
  phone: data.phone,
  accreditationNumber: data.accreditationNumber,
  establishedYear: data.establishedYear,
  timezone: data.timezone,
  currency: data.currency,
  address: data.address,
  city: data.city,
  county: data.county,
  country: data.country,
  status: data.status,
  createdAt: data.createdAt,
  updatedAt: data.updatedAt,
  createdBy: data.createdBy,
  _count: data._count,
});

export const transformDepartmentData = (data: any): Department => ({
  id: data.id,
  name: data.name,
  code: data.code,
  description: data.description,
  hod: data.hod ? {
    id: data.hod.id,
    email: data.hod.email,
    firstName: data.hod.firstName,
    lastName: data.hod.lastName,
    phone: data.hod.phone,
    avatar: data.hod.avatar,
    departmentId: data.hod.departmentId,
    isActive: data.hod.isActive,
    isVerified: data.hod.isVerified,
    lastLoginAt: data.hod.lastLoginAt,
    tenantId: data.hod.tenantId,
    createdAt: data.hod.createdAt,
    updatedAt: data.hod.updatedAt,
    createdBy: data.hod.createdBy,
    roles: data.hod.roles || [],
  } : undefined,
  tenantId: data.tenantId,
  isActive: data.isActive,
  createdAt: data.createdAt,
  updatedAt: data.updatedAt,
  createdBy: data.createdBy,
});

export const transformRoleData = (data: any): Role => ({
  id: data.id,
  name: data.name,
  description: data.description,
  permissions: (data.permissions || []).map((name: string) => ({ id: '', name, resource: '', action: '', description: '' })),
  tenantId: data.tenantId,
  isSystemRole: data.isSystemRole,
  isActive: data.isActive,
  createdAt: data.createdAt,
  updatedAt: data.updatedAt,
  createdBy: data.createdBy,
  // Add advanced fields from backend
  loginDestination: data.loginDestination,
  defaultContext: data.defaultContext,
  isDefault: data.isDefault,
  isRemovable: data.isRemovable,
});

export const transformUserData = (data: any): User => {
  // Find default institution/global role
  let defaultRole: { id: string; type: 'userRole' | 'userDepartmentRole' } | undefined = undefined;
  if (Array.isArray(data.userRoles)) {
    const defaultUserRole = data.userRoles.find((ur: any) => ur.isDefault);
    if (defaultUserRole) {
      defaultRole = { id: String(defaultUserRole.roleId), type: 'userRole' };
    }
  }
  // If not found, check department roles
  if (!defaultRole && Array.isArray(data.userDepartmentRoles)) {
    const defaultDeptRole = data.userDepartmentRoles.find((udr: any) => udr.isDefault);
    if (defaultDeptRole) {
      defaultRole = { id: String(defaultDeptRole.roleId), type: 'userDepartmentRole' };
    }
  }

  return {
    id: data?.id || '',
    email: data?.email || '',
    firstName: data?.firstName || '',
    lastName: data?.lastName || '',
    phone: data?.phone || '',
    avatar: data?.avatar || '',
    departmentId: data?.departmentId || '',
    department: data?.department ? transformDepartmentData(data.department) : undefined,
    roles: data?.roles || data?.userRoles?.map((ur: any) => transformRoleData(ur.role)) || [],
    isActive: data?.isActive ?? data?.verified ?? false,
    isVerified: data?.isVerified ?? data?.verified ?? false,
    lastLoginAt: data?.lastLoginAt || null,
    tenantId: data?.tenantId || '',
    createdAt: data?.createdAt || '',
    updatedAt: data?.updatedAt || '',
    createdBy: data?.createdBy || '',
    userDepartmentRoles: data?.userDepartmentRoles || [],
    defaultRole, // <-- add this line
  };
};

// Computed data utilities
export const computeAnalytics = (users: User[], departments: Department[], roles: Role[]): InstitutionAnalytics => {
  const activeUsers = users.filter((user: User) => user.isActive);
  const activeDepartments = departments.filter((dept: Department) => dept.isActive);
  const activeRoles = roles.filter((role: Role) => role.isActive);
  
  return {
    totalUsers: users.length,
    activeUsers: activeUsers.length,
    totalDepartments: departments.length,
    activeDepartments: activeDepartments.length,
    totalRoles: roles.length,
    activeRoles: activeRoles.length,
    userGrowth: Math.round((activeUsers.length / Math.max(users.length, 1)) * 100),
    departmentUtilization: Math.round((activeDepartments.length / Math.max(departments.length, 1)) * 100),
  };
};

export const computeHodCandidates = (users: User[], roles: Role[]): User[] => {
  const hodRole = roles.find((r: Role) => r.name.trim().toUpperCase() === 'HOD');
  if (!hodRole) return [];
  
  return users.filter((u: User) =>
    u.roles && u.roles.some((r: Role) => r.id === hodRole.id) && u.isActive
  );
};

export const computeInstitutionData = (users: User[], departments: Department[], roles: Role[]): ComputedInstitutionData => {
  const activeUsers = users.filter((user: User) => user.isActive);
  const activeDepartments = departments.filter((dept: Department) => dept.isActive);
  const activeRoles = roles.filter((role: Role) => role.isActive);
  const systemRoles = roles.filter((role: Role) => role.isSystemRole);
  const customRoles = roles.filter((role: Role) => !role.isSystemRole);
  const hodCandidates = computeHodCandidates(users, roles);
  const analytics = computeAnalytics(users, departments, roles);
  
  return {
    activeUsers,
    activeDepartments,
    activeRoles,
    systemRoles,
    customRoles,
    hodCandidates,
    analytics,
  };
};

// Normalization utilities
export const normalizeUsers = (users: User[]): User[] => {
  return users.map((u: User) => {
    if (!u.roles && u.userRoles) {
      return { ...u, roles: u.userRoles.map((ur: any) => transformRoleData(ur.role)) };
    }
    return u;
  });
};

// Error handling utilities
export const handleApiError = (error: any, defaultMessage: string): string => {
  console.error('API Error:', error);
  
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  
  if (error.response?.data?.error) {
    return error.response.data.error;
  }
  
  if (error.message) {
    return error.message;
  }
  
  return defaultMessage;
};

// Cache utilities
export const isCacheValid = (lastFetched: number, cacheExpiry: number): boolean => {
  const now = Date.now();
  return (now - lastFetched) < cacheExpiry;
};

export const createTempId = (): string => `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

// Form data utilities
export const createOptimisticDepartment = (data: DepartmentFormData, tenantId: string): Department => ({
  id: createTempId(),
  name: data.name,
  code: data.code,
  description: data.description,
  tenantId,
  isActive: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  createdBy: '',
});

export const createOptimisticRole = (data: RoleFormData, tenantId: string): Role => ({
  id: createTempId(),
  name: data.name,
  description: data.description,
  permissions: (data.permissions || []).map((name: string) => ({ id: '', name, resource: '', action: '', description: '' })),
  tenantId,
  isSystemRole: false,
  isActive: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  createdBy: '',
});

export const createOptimisticUser = (data: UserFormData, tenantId: string, roles: Role[]): User => ({
  id: createTempId(),
  email: data.email,
  firstName: data.firstName,
  lastName: data.lastName,
  phone: data.phone,
  departmentId: data.departmentId,
  roles: roles.filter((r: Role) => data.roleIds.includes(r.id)),
  isActive: true,
  isVerified: true,
  tenantId,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  createdBy: '',
});

// Search and filter utilities
export const filterUsers = (users: User[], searchQuery: string): User[] => {
  if (!searchQuery.trim()) return users;
  
  const query = searchQuery.toLowerCase();
  return users.filter((user: User) =>
    user.firstName.toLowerCase().includes(query) ||
    user.lastName.toLowerCase().includes(query) ||
    user.email.toLowerCase().includes(query) ||
    user.department?.name.toLowerCase().includes(query)
  );
};

export const filterDepartments = (departments: Department[], searchQuery: string): Department[] => {
  if (!searchQuery.trim()) return departments;
  
  const query = searchQuery.toLowerCase();
  return departments.filter((dept: Department) =>
    dept.name.toLowerCase().includes(query) ||
    dept.code.toLowerCase().includes(query) ||
    dept.description?.toLowerCase().includes(query)
  );
};

export const filterRoles = (roles: Role[], searchQuery: string): Role[] => {
  if (!searchQuery.trim()) return roles;
  
  const query = searchQuery.toLowerCase();
  return roles.filter((role: Role) =>
    role.name.toLowerCase().includes(query) ||
    role.description?.toLowerCase().includes(query)
  );
};

// Sort utilities
export const sortByField = <T>(items: T[], field: keyof T, direction: 'asc' | 'desc' = 'asc'): T[] => {
  return [...items].sort((a, b) => {
    const aValue = a[field];
    const bValue = b[field];
    
    if (aValue < bValue) return direction === 'asc' ? -1 : 1;
    if (aValue > bValue) return direction === 'asc' ? 1 : -1;
    return 0;
  });
};

// Validation utilities
export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validatePhone = (phone: string): boolean => {
  const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
  return phoneRegex.test(phone);
};

export const validateDepartmentCode = (code: string): boolean => {
  const codeRegex = /^[A-Z0-9]+$/;
  return codeRegex.test(code);
};

// Pagination utilities
export const paginateData = <T>(data: T[], page: number, limit: number): T[] => {
  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + limit;
  return data.slice(startIndex, endIndex);
};

export const calculatePagination = (total: number, page: number, limit: number) => {
  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    hasNextPage: page < Math.ceil(total / limit),
    hasPrevPage: page > 1,
  };
};

export const getDashboardRoute = (user: any): string => {
  // First, check if the user has a default role with loginDestination
  if (user?.defaultRole?.loginDestination) {
    console.log('getDashboardRoute: Using defaultRole loginDestination:', user.defaultRole.loginDestination);
    return user.defaultRole.loginDestination;
  }

  // Check if any userRole has loginDestination (prioritize default ones)
  if (Array.isArray(user?.userRoles)) {
    const defaultUserRole = user.userRoles.find((ur: any) => ur.isDefault && ur.loginDestination);
    if (defaultUserRole?.loginDestination) {
      console.log('getDashboardRoute: Using default userRole loginDestination:', defaultUserRole.loginDestination);
      return defaultUserRole.loginDestination;
    }

    // Check any userRole with loginDestination
    const userRoleWithDestination = user.userRoles.find((ur: any) => ur.loginDestination);
    if (userRoleWithDestination?.loginDestination) {
      console.log('getDashboardRoute: Using userRole loginDestination:', userRoleWithDestination.loginDestination);
      return userRoleWithDestination.loginDestination;
    }
  }

  // Check if any userDepartmentRole has loginDestination (prioritize default ones)
  if (Array.isArray(user?.userDepartmentRoles)) {
    const defaultDeptRole = user.userDepartmentRoles.find((udr: any) => udr.isDefault && udr.role?.loginDestination);
    if (defaultDeptRole?.role?.loginDestination) {
      console.log('getDashboardRoute: Using default department role loginDestination:', defaultDeptRole.role.loginDestination);
      return defaultDeptRole.role.loginDestination;
    }

    // Check any department role with loginDestination
    const deptRoleWithDestination = user.userDepartmentRoles.find((udr: any) => udr.role?.loginDestination);
    if (deptRoleWithDestination?.role?.loginDestination) {
      console.log('getDashboardRoute: Using department role loginDestination:', deptRoleWithDestination.role.loginDestination);
      return deptRoleWithDestination.role.loginDestination;
    }
  }

  // Fallback to the existing role-based routing logic
  let role = user?.defaultRole?.name;
  
  console.log('getDashboardRoute Debug (fallback):', {
    userEmail: user?.email,
    defaultRole: user?.defaultRole,
    primaryRole: user?.primaryRole,
    userRoles: user?.userRoles,
    roles: user?.roles,
    selectedRole: role,
    routingDecision: role || 'No default role found'
  });

  // Fallback to other role sources if default role is not available
  if (!role) {
    if (user?.primaryRole?.name) {
      role = user.primaryRole.name;
      console.log('getDashboardRoute: Using primaryRole as fallback:', role);
    } else if (Array.isArray(user?.userRoles) && user.userRoles.length > 0) {
      // Try to find a default role in userRoles
      const defaultUserRole = user.userRoles.find((ur: any) => ur.isDefault);
      if (defaultUserRole?.name) {
        role = defaultUserRole.name;
        console.log('getDashboardRoute: Using default userRole as fallback:', role);
      } else if (user.userRoles[0]?.name) {
        role = user.userRoles[0].name;
        console.log('getDashboardRoute: Using first userRole as fallback:', role);
      }
    } else if (Array.isArray(user?.roles) && user.roles.length > 0) {
      // Legacy fallback to roles array
      if (typeof user.roles[0] === 'object' && user.roles[0]?.name) {
        role = user.roles[0].name;
        console.log('getDashboardRoute: Using first role from roles array as fallback:', role);
      } else if (typeof user.roles[0] === 'string') {
        role = user.roles[0];
        console.log('getDashboardRoute: Using first string role as fallback:', role);
      }
    }
  }

  const route = (() => {
    switch ((role || "").trim().toUpperCase()) {
      case "MR":
        return "/mr";
      case "SUPER_ADMIN":
        return "/admin";
      case "SYSTEM_ADMIN":
      case "HOD":
      case "PRINCIPAL":
      case "HOD AUDITOR":
        return "/system_admin";
      case "AUDITOR":
        return "/auditors";
      default:
        return "/dashboard";
    }
  })();

  console.log('getDashboardRoute: Final routing decision (fallback):', { role, route });
  return route;
};

// Test function to verify routing logic (for development/debugging)
export const testDashboardRouting = () => {
  console.log('🧪 Testing Dashboard Routing Logic...\n');

  // Test Case 1: User with defaultRole loginDestination
  const user1 = {
    email: 'admin@test.com',
    defaultRole: {
      name: 'ADMIN',
      loginDestination: '/custom-admin-dashboard'
    }
  };
  console.log('Test 1 - Default role with loginDestination:');
  console.log('Expected: /custom-admin-dashboard');
  console.log('Actual:', getDashboardRoute(user1));
  console.log();

  // Test Case 2: User with userRole loginDestination
  const user2 = {
    email: 'auditor@test.com',
    userRoles: [
      {
        name: 'AUDITOR',
        isDefault: true,
        loginDestination: '/audit-dashboard'
      }
    ]
  };
  console.log('Test 2 - UserRole with loginDestination:');
  console.log('Expected: /audit-dashboard');
  console.log('Actual:', getDashboardRoute(user2));
  console.log();

  // Test Case 3: User with department role loginDestination
  const user3 = {
    email: 'hod@test.com',
    userDepartmentRoles: [
      {
        role: {
          name: 'HOD',
          loginDestination: '/department-dashboard'
        },
        isDefault: true
      }
    ]
  };
  console.log('Test 3 - Department role with loginDestination:');
  console.log('Expected: /department-dashboard');
  console.log('Actual:', getDashboardRoute(user3));
  console.log();

  // Test Case 4: User without loginDestination (fallback to role-based routing)
  const user4 = {
    email: 'mr@test.com',
    defaultRole: {
      name: 'MR'
    }
  };
  console.log('Test 4 - No loginDestination (fallback):');
  console.log('Expected: /mr');
  console.log('Actual:', getDashboardRoute(user4));
  console.log();

  // Test Case 5: User with no roles (fallback to dashboard)
  const user5 = {
    email: 'user@test.com'
  };
  console.log('Test 5 - No roles (fallback to dashboard):');
  console.log('Expected: /dashboard');
  console.log('Actual:', getDashboardRoute(user5));
  console.log();

  console.log('✅ Dashboard routing tests completed!');
};
 