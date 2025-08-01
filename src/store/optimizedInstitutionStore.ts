import { create } from 'zustand';
import { devtools, subscribeWithSelector, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { Institution, Department, Role, User } from '@/types/institution';
import { api } from '@/api/authService';
import { useAuthStore } from '@/store/authStore';

// Normalized data structure for better performance
interface NormalizedData {
  users: Record<string, User>;
  departments: Record<string, Department>;
  roles: Record<string, Role>;
  permissions: Record<string, any>;
  rolePermissions: Record<string, string[]>; // roleId -> permissionIds
  usersByDepartment: Record<string, string[]>;
  usersByRole: Record<string, string[]>;
  departmentsByRole: Record<string, string[]>;
}

// Cache management with granular invalidation
interface CacheState {
  users: {
    lastFetched: number;
    isStale: boolean;
    version: number;
  };
  departments: {
    lastFetched: number;
    isStale: boolean;
    version: number;
  };
  roles: {
    lastFetched: number;
    isStale: boolean;
    version: number;
  };
  permissions: {
    lastFetched: number;
    isStale: boolean;
    version: number;
  };
  rolePermissions: {
    lastFetched: number;
    isStale: boolean;
    version: number;
  };
  global: {
    lastFetched: number;
    isStale: boolean;
    version: number;
  };
}

// Optimistic updates tracking
interface OptimisticUpdate {
  id: string;
  type: 'create' | 'update' | 'delete';
  data: any;
  timestamp: number;
  rollback?: () => void;
}

// Performance metrics
interface PerformanceMetrics {
  renderCount: number;
  lastRenderTime: number;
  averageRenderTime: number;
  cacheHitRate: number;
  apiCallCount: number;
  memoryUsage?: number;
}

interface OptimizedInstitutionStore {
  // Core data
  institution: Institution | null;
  normalizedData: NormalizedData;
  
  // UI state
  activeTab: string;
  selectedItems: Set<string>;
  searchQuery: string;
  filters: Record<string, any>;
  sortConfig: { key: string; direction: 'asc' | 'desc' };
  
  // Performance state
  loading: {
    global: boolean;
    users: boolean;
    departments: boolean;
    roles: boolean;
    permissions: boolean;
    rolePermissions: boolean;
  };
  error: string | null;
  cache: CacheState;
  optimisticUpdates: Map<string, OptimisticUpdate>;
  performance: PerformanceMetrics;
  autoRefreshInterval: NodeJS.Timeout | null;
  
  // Actions
  actions: {
    // Initialize store
    initialize: (tenantId?: string) => Promise<void>;
    
    // Data fetching
    fetchTenantData: (tenantId: string, options?: { force?: boolean; silent?: boolean }) => Promise<void>;
    fetchUsers: (options?: { force?: boolean }) => Promise<void>;
    fetchDepartments: (options?: { force?: boolean }) => Promise<void>;
    fetchRoles: (options?: { force?: boolean }) => Promise<void>;
    
    // CRUD operations with optimistic updates
    createUser: (data: Partial<User>) => Promise<User>;
    updateUser: (id: string, data: Partial<User>) => Promise<User>;
    deleteUser: (id: string) => Promise<void>;
    
    createDepartment: (data: Partial<Department>) => Promise<Department>;
    updateDepartment: (id: string, data: Partial<Department>) => Promise<Department>;
    deleteDepartment: (id: string) => Promise<void>;
    
    createRole: (data: Partial<Role>) => Promise<Role>;
    updateRole: (id: string, data: Partial<Role>) => Promise<Role>;
    deleteRole: (id: string) => Promise<void>;
    
    // Role permissions
    updateRolePermissions: (roleId: string, permissions: string[]) => Promise<void>;
    toggleRolePermission: (roleId: string, permissionId: string, allowed: boolean) => Promise<void>;
    fetchPermissions: (options?: { force?: boolean }) => Promise<void>;
    fetchRolePermissions: (roleId?: string) => Promise<void>;
    
    // Cache management
    invalidateCache: (entity?: 'users' | 'departments' | 'roles' | 'permissions' | 'rolePermissions' | 'all') => void;
    refreshData: (entity?: 'users' | 'departments' | 'roles' | 'permissions' | 'rolePermissions' | 'all') => Promise<void>;
    clearTenantData: () => void;
    setTenant: (tenantId: string) => void;
    
    // UI actions
    setActiveTab: (tab: string) => void;
    setSearchQuery: (query: string) => void;
    setFilters: (filters: Record<string, any>) => void;
    setSortConfig: (config: { key: string; direction: 'asc' | 'desc' }) => void;
    toggleSelection: (id: string) => void;
    clearSelection: () => void;
    
    // Performance tracking
    trackRender: (component: string, duration: number) => void;
    getPerformanceStats: () => PerformanceMetrics;
    
    // Auto-refresh functionality
    startAutoRefresh: (intervalMs?: number) => void;
    stopAutoRefresh: () => void;
    forceRefreshAll: () => Promise<void>;
    
    // Permission matrix specific functions
    loadPermissionMatrix: () => Promise<void>;
    refreshPermissionMatrix: () => Promise<void>;
    seedRolePermissions: () => Promise<void>;
  };
  
  // Computed selectors (memoized)
  selectors: {
    // Entity selectors
    getAllUsers: () => User[];
    getActiveUsers: () => User[];
    getUsersByDepartment: (departmentId: string) => User[];
    getUsersByRole: (roleId: string) => User[];
    
    getAllDepartments: () => Department[];
    getActiveDepartments: () => Department[];
    getDepartmentsByRole: (roleId: string) => Department[];
    
    getAllRoles: () => Role[];
    getActiveRoles: () => Role[];
    getSystemRoles: () => Role[];
    getCustomRoles: () => Role[];
    
    // Filtered and sorted data
    getFilteredUsers: () => User[];
    getFilteredDepartments: () => Department[];
    getFilteredRoles: () => Role[];
    
    // Analytics
    getAnalytics: () => {
      totalUsers: number;
      activeUsers: number;
      totalDepartments: number;
      activeDepartments: number;
      totalRoles: number;
      activeRoles: number;
      userGrowth: number;
      departmentUtilization: number;
    };
    
    // UI state
    isLoading: (entity?: string) => boolean;
    hasError: () => boolean;
    isCacheStale: (entity?: string) => boolean;
    
    // Role permissions
    getRolePermissions: (roleId: string) => string[];
    getAllRolePermissions: () => Record<string, string[]>;
    hasRolePermission: (roleId: string, permissionId: string) => boolean;
    
    // Permission selectors
    getPermissions: () => any[];
    getAllPermissions: () => any[];
    getPermissionById: (id: string) => any;
    
    // Entity by ID selectors
    getUserById: (id: string) => User | undefined;
    getDepartmentById: (id: string) => Department | undefined;
    getRoleById: (id: string) => Role | undefined;
    
    // Performance metrics
    getPerformanceMetrics: () => PerformanceMetrics;
  };
}

const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Helper function to get tenant ID from auth context
const getTenantId = (): string | null => {
  const { user, accessToken } = useAuthStore.getState();
  
  console.log('getTenantId Debug:', {
    hasAccessToken: !!accessToken,
    tokenLength: accessToken?.length,
    user: user,
    userTenantId: user?.tenantId,
    userTenant: user?.tenant,
    userRoles: user?.roles
  });
  
  // Try different ways to get tenant ID based on user object structure
  if (user?.tenantId) return user.tenantId;
  if (user?.tenant?.id) return user.tenant.id;
  if (user?.roles?.[0]?.tenantId) return user.roles[0].tenantId;
  if (user?.userRoles?.[0]?.tenantId) return user.userRoles[0].tenantId;
  
  console.warn('No tenant ID found in user object:', user);
  return null;
};

// Utility function to safely clone user data and avoid React immutability issues
const safeCloneUser = (user: User): User => {
  if (!user) return user;
  
  return {
    ...user,
    roles: user.roles ? user.roles.map(role => ({ ...role })) : [],
    userDepartmentRoles: user.userDepartmentRoles ? user.userDepartmentRoles.map(udr => ({ ...udr })) : [],
    // Clone department if it exists
    department: user.department ? { ...user.department } : undefined,
    // Clone default role if it exists
    defaultRole: user.defaultRole ? { ...user.defaultRole } : undefined,
  };
};

// Utility function to validate user data structure
const validateUserData = (user: any): boolean => {
  if (!user || typeof user !== 'object') return false;
  if (!user.id) return false;
  
  // Ensure roles is an array
  if (user.roles && !Array.isArray(user.roles)) {
    console.error('User roles must be an array:', user);
    return false;
  }
  
  // Ensure userDepartmentRoles is an array
  if (user.userDepartmentRoles && !Array.isArray(user.userDepartmentRoles)) {
    console.error('User department roles must be an array:', user);
    return false;
  }
  
  return true;
};

export const useOptimizedInstitutionStore = create<OptimizedInstitutionStore>()(
  devtools(
    subscribeWithSelector(
      persist(
        immer((set, get) => ({
          // Initial state
          institution: null,
          normalizedData: {
            users: {},
            departments: {},
            roles: {},
            permissions: {},
            rolePermissions: {},
            usersByDepartment: {},
            usersByRole: {},
            departmentsByRole: {},
          },
          
          activeTab: 'overview',
          selectedItems: new Set(),
          searchQuery: '',
          filters: {},
          sortConfig: { key: 'name', direction: 'asc' },
          
          loading: {
            global: false,
            users: false,
            departments: false,
            roles: false,
            permissions: false,
            rolePermissions: false,
          },
          error: null,
          cache: {
            users: { lastFetched: 0, isStale: true, version: 0 },
            departments: { lastFetched: 0, isStale: true, version: 0 },
            roles: { lastFetched: 0, isStale: true, version: 0 },
            permissions: { lastFetched: 0, isStale: true, version: 0 },
            rolePermissions: { lastFetched: 0, isStale: true, version: 0 },
            global: { lastFetched: 0, isStale: true, version: 0 },
          },
          optimisticUpdates: new Map(),
          performance: {
            renderCount: 0,
            lastRenderTime: 0,
            averageRenderTime: 0,
            cacheHitRate: 0,
            apiCallCount: 0,
          },
          
          // Auto-refresh state
          autoRefreshInterval: null,
          
          actions: {
            // Initialize store
            initialize: async (tenantId?: string) => {
              const state = get();
              
              // Set initial loading state
              set(draft => {
                draft.loading.global = true;
                draft.error = null;
              });
              
              try {
                // Get tenant ID from parameter, auth context, or existing store
                const currentTenantId = tenantId || state.institution?.id || getTenantId();
                
                // If tenantId is available, fetch tenant data
                if (currentTenantId) {
                  await state.actions.fetchTenantData(currentTenantId);
                  
                  // Also ensure permissions and rolePermissions are loaded for permission matrix
                  await Promise.all([
                    state.actions.fetchPermissions({ force: true }),
                    state.actions.fetchRolePermissions()
                  ]);
                } else {
                  // Otherwise, check if we need to refresh any stale cache
                  const now = Date.now();
                  const promises = [];
                  
                  if (state.cache?.users?.isStale || (now - (state.cache?.users?.lastFetched || 0)) > CACHE_TTL) {
                    promises.push(state.actions.fetchUsers());
                  }
                  
                  if (state.cache?.departments?.isStale || (now - (state.cache?.departments?.lastFetched || 0)) > CACHE_TTL) {
                    promises.push(state.actions.fetchDepartments());
                  }
                  
                  if (state.cache?.roles?.isStale || (now - (state.cache?.roles?.lastFetched || 0)) > CACHE_TTL) {
                    promises.push(state.actions.fetchRoles());
                  }
                  
                  if (state.cache?.permissions?.isStale || (now - (state.cache?.permissions?.lastFetched || 0)) > CACHE_TTL) {
                    promises.push(state.actions.fetchPermissions());
                  }
                  
                  if (state.cache?.rolePermissions?.isStale || (now - (state.cache?.rolePermissions?.lastFetched || 0)) > CACHE_TTL) {
                    promises.push(state.actions.fetchRolePermissions());
                  }
                  
                  await Promise.all(promises);
                }
                
                set(draft => {
                  draft.loading.global = false;
                });
                
                // Start auto-refresh for multi-user scenarios
                get().actions.startAutoRefresh();
                
              } catch (error: any) {
                set(draft => {
                  draft.loading.global = false;
                  draft.error = error.message || 'Failed to initialize store';
                });
                console.error('Store initialization error:', error);
              }
            },
            
            // Data fetching with intelligent caching
            fetchTenantData: async (tenantId: string, options = {}) => {
              const { force = false, silent = false } = options;
              const state = get();
              const now = Date.now();
              
              // Check cache validity
              const globalCache = state.cache?.global;
              if (!force && globalCache && !globalCache.isStale && 
                  (now - globalCache.lastFetched) < CACHE_TTL) {
                console.log('Using cached tenant data');
                return;
              }
              
              if (!silent) {
                set(draft => { draft.loading.global = true; });
              }
              
              try {
                // Performance tracking
                const startTime = performance.now();
                
                const response = await api.get(`/tenants/${tenantId}/details`);
                const data = response.data.details;
                
                set(draft => {
                  // Store institution data
                  draft.institution = { id: tenantId, ...data.tenant } as Institution;
                  
                  // Normalize data for better performance
                  const users: Record<string, User> = {};
                  const departments: Record<string, Department> = {};
                  const roles: Record<string, Role> = {};
                  const usersByDepartment: Record<string, string[]> = {};
                  const usersByRole: Record<string, string[]> = {};
                  
                  // Process users
                  (data.users || []).forEach((user: User) => {
                    users[user.id] = user;
                    
                    // Index by department
                    user.userDepartmentRoles?.forEach(udr => {
                      if (!usersByDepartment[udr.departmentId]) {
                        usersByDepartment[udr.departmentId] = [];
                      }
                      usersByDepartment[udr.departmentId].push(user.id);
                    });
                    
                    // Index by role
                    user.roles?.forEach(role => {
                      if (!usersByRole[role.id]) {
                        usersByRole[role.id] = [];
                      }
                      usersByRole[role.id].push(user.id);
                    });
                  });
                  
                  // Process departments
                  (data.departments || []).forEach((dept: Department) => {
                    departments[dept.id] = dept;
                  });
                  
                  // Process roles
                  (data.roles || []).forEach((role: Role) => {
                    roles[role.id] = role;
                  });
                  
                  // Update normalized data
                  draft.normalizedData = {
                    users,
                    departments,
                    roles,
                    permissions: {},
                    usersByDepartment,
                    usersByRole,
                    departmentsByRole: {},
                    rolePermissions: {},
                  };
                  
                  // Update cache
                  const cacheState = {
                    lastFetched: now,
                    isStale: false,
                    version: (state.cache?.global?.version || 0) + 1,
                  };
                  
                  draft.cache.global = cacheState;
                  draft.cache.users = cacheState;
                  draft.cache.departments = cacheState;
                  draft.cache.roles = cacheState;
                  
                  draft.loading.global = false;
                  draft.error = null;
                  
                  // Update performance metrics
                  const endTime = performance.now();
                  const duration = endTime - startTime;
                  
                  draft.performance.apiCallCount++;
                  draft.performance.lastRenderTime = duration;
                  draft.performance.averageRenderTime = 
                    (draft.performance.averageRenderTime + duration) / 2;
                });
                
              } catch (error: any) {
                set(draft => {
                  draft.loading.global = false;
                  draft.error = error.message || 'Failed to fetch tenant data';
                });
                throw error;
              }
            },
            
            // Optimistic CRUD operations
            createUser: async (data: Partial<User>) => {
              const tempId = `temp_${Date.now()}`;
              const optimisticUser = { ...data, id: tempId } as User;
              
              // Optimistic update
              set(draft => {
                draft.normalizedData.users[tempId] = optimisticUser;
                draft.optimisticUpdates.set(tempId, {
                  id: tempId,
                  type: 'create',
                  data: optimisticUser,
                  timestamp: Date.now(),
                  rollback: () => {
                    set(draft => {
                      delete draft.normalizedData.users[tempId];
                      draft.optimisticUpdates.delete(tempId);
                    });
                  }
                });
              });
              
              try {
                const response = await api.post('/tenants/users', data);
                const newUser = response.data.user;
                
                set(draft => {
                  delete draft.normalizedData.users[tempId];
                  draft.normalizedData.users[newUser.id] = newUser;
                  draft.optimisticUpdates.delete(tempId);
                });
                
                return newUser;
              } catch (error) {
                // Rollback optimistic update
                const update = get().optimisticUpdates.get(tempId);
                update?.rollback?.();
                throw error;
              }
            },
            
            // Additional CRUD methods would follow similar pattern...
            
            updateUser: async (id: string, data: Partial<User>) => {
              const state = get();
              const originalUser = state.normalizedData.users[id];
              
              console.log('updateUser called:', { id, data, originalUser });
              
              // Get tenant ID from auth context or store
              const tenantId = state.institution?.id || getTenantId();
              
              if (!tenantId) {
                throw new Error('No tenant context available. Please ensure you are logged in.');
              }
              
              // Validate that user exists
              if (!originalUser) {
                throw new Error(`User with id ${id} not found`);
              }
              
              // Validate incoming data
              if (data && !validateUserData({ ...originalUser, ...data })) {
                throw new Error('Invalid user data structure');
              }
              
              try {
                // Create properly merged user data with safe cloning
                const optimisticUser = safeCloneUser({
                  ...originalUser,
                  ...data,
                } as User);
                
                console.log('Applying optimistic update with:', optimisticUser);
                
                // Optimistic update with proper immutability
                set(draft => {
                  // Update the user
                  draft.normalizedData.users[id] = optimisticUser;
                  
                  // Update indexes if roles changed
                  if (data.roles) {
                    // Remove user from old role indexes
                    if (originalUser.roles) {
                      originalUser.roles.forEach(role => {
                        const roleUserIds = draft.normalizedData.usersByRole[role.id];
                        if (roleUserIds) {
                          const index = roleUserIds.indexOf(id);
                          if (index > -1) {
                            roleUserIds.splice(index, 1);
                          }
                        }
                      });
                    }
                    
                    // Add user to new role indexes
                    optimisticUser.roles?.forEach(role => {
                      if (!draft.normalizedData.usersByRole[role.id]) {
                        draft.normalizedData.usersByRole[role.id] = [];
                      }
                      if (!draft.normalizedData.usersByRole[role.id].includes(id)) {
                        draft.normalizedData.usersByRole[role.id].push(id);
                      }
                    });
                  }
                  
                  // Update department indexes if departments changed
                  if (data.userDepartmentRoles) {
                    // Remove user from old department indexes
                    if (originalUser.userDepartmentRoles) {
                      originalUser.userDepartmentRoles.forEach(udr => {
                        const deptUserIds = draft.normalizedData.usersByDepartment[udr.departmentId];
                        if (deptUserIds) {
                          const index = deptUserIds.indexOf(id);
                          if (index > -1) {
                            deptUserIds.splice(index, 1);
                          }
                        }
                      });
                    }
                    
                    // Add user to new department indexes
                    optimisticUser.userDepartmentRoles?.forEach(udr => {
                      if (!draft.normalizedData.usersByDepartment[udr.departmentId]) {
                        draft.normalizedData.usersByDepartment[udr.departmentId] = [];
                      }
                      if (!draft.normalizedData.usersByDepartment[udr.departmentId].includes(id)) {
                        draft.normalizedData.usersByDepartment[udr.departmentId].push(id);
                      }
                    });
                  }
                });
                
                console.log('Sending update to API...');
                const response = await api.put(`/tenants/${tenantId}/users/${id}`, data);
                const updatedUser = response.data.user;
                
                console.log('API update successful:', updatedUser);
                
                // Final update with server response
                set(draft => {
                  // Ensure the updated user has properly cloned arrays
                  draft.normalizedData.users[id] = safeCloneUser(updatedUser);
                  
                  // Update cache to reflect the changes
                  draft.cache.users.version = (draft.cache.users.version || 0) + 1;
                  draft.cache.users.lastFetched = Date.now();
                });
                
                return updatedUser;
                
              } catch (error: any) {
                console.error('updateUser failed, rolling back:', error);
                
                // Rollback optimistic update with proper state restoration
                set(draft => {
                  // Restore original user data with safe cloning
                  draft.normalizedData.users[id] = safeCloneUser(originalUser);
                  
                  // Restore role indexes
                  Object.keys(draft.normalizedData.usersByRole).forEach(roleId => {
                    const userIds = draft.normalizedData.usersByRole[roleId];
                    const hasUser = userIds.includes(id);
                    const shouldHaveUser = originalUser.roles?.some(role => role.id === roleId) || false;
                    
                    if (hasUser && !shouldHaveUser) {
                      // Remove user from role they shouldn't be in
                      const index = userIds.indexOf(id);
                      if (index > -1) {
                        userIds.splice(index, 1);
                      }
                    } else if (!hasUser && shouldHaveUser) {
                      // Add user back to role they should be in
                      userIds.push(id);
                    }
                  });
                  
                  // Restore department indexes
                  Object.keys(draft.normalizedData.usersByDepartment).forEach(deptId => {
                    const userIds = draft.normalizedData.usersByDepartment[deptId];
                    const hasUser = userIds.includes(id);
                    const shouldHaveUser = originalUser.userDepartmentRoles?.some(udr => udr.departmentId === deptId) || false;
                    
                    if (hasUser && !shouldHaveUser) {
                      // Remove user from department they shouldn't be in
                      const index = userIds.indexOf(id);
                      if (index > -1) {
                        userIds.splice(index, 1);
                      }
                    } else if (!hasUser && shouldHaveUser) {
                      // Add user back to department they should be in
                      userIds.push(id);
                    }
                  });
                });
                
                throw error;
              }
            },
            
            deleteUser: async (id: string) => {
              const state = get();
              const originalUser = state.normalizedData.users[id];
              
              // Get tenant ID from auth context or store
              const tenantId = state.institution?.id || getTenantId();
              
              if (!tenantId) {
                throw new Error('No tenant context available. Please ensure you are logged in.');
              }
              
              // Optimistic update
              set(draft => {
                delete draft.normalizedData.users[id];
              });
              
              try {
                await api.delete(`/tenants/${tenantId}/users/${id}`);
              } catch (error) {
                // Rollback optimistic update
                set(draft => {
                  if (originalUser) {
                    draft.normalizedData.users[id] = originalUser;
                  }
                });
                throw error;
              }
            },
            
            createDepartment: async (data: Partial<Department>) => {
              const tempId = `temp_${Date.now()}`;
              const optimisticDepartment = { ...data, id: tempId } as Department;
              
              // Optimistic update
              set(draft => {
                draft.normalizedData.departments[tempId] = optimisticDepartment;
              });
              
              try {
                const response = await api.post('/departments', data);
                const newDepartment = response.data.department;
                
                set(draft => {
                  delete draft.normalizedData.departments[tempId];
                  draft.normalizedData.departments[newDepartment.id] = newDepartment;
                });
                
                return newDepartment;
              } catch (error) {
                // Rollback optimistic update
                set(draft => {
                  delete draft.normalizedData.departments[tempId];
                });
                throw error;
              }
            },
            
            updateDepartment: async (id: string, data: Partial<Department>) => {
              const originalDepartment = get().normalizedData.departments[id];
              
              // Optimistic update
              set(draft => {
                if (draft.normalizedData.departments[id]) {
                  draft.normalizedData.departments[id] = { ...originalDepartment, ...data };
                }
              });
              
              try {
                const response = await api.put(`/departments/${id}`, data);
                const updatedDepartment = response.data.department;
                
                set(draft => {
                  draft.normalizedData.departments[id] = updatedDepartment;
                });
                
                return updatedDepartment;
              } catch (error) {
                // Rollback optimistic update
                set(draft => {
                  if (originalDepartment) {
                    draft.normalizedData.departments[id] = originalDepartment;
                  }
                });
                throw error;
              }
            },
            
            deleteDepartment: async (id: string) => {
              const originalDepartment = get().normalizedData.departments[id];
              
              // Optimistic update
              set(draft => {
                delete draft.normalizedData.departments[id];
              });
              
              try {
                await api.delete(`/departments/${id}`);
              } catch (error) {
                // Rollback optimistic update
                set(draft => {
                  if (originalDepartment) {
                    draft.normalizedData.departments[id] = originalDepartment;
                  }
                });
                throw error;
              }
            },
            
            createRole: async (data: Partial<Role>) => {
              const tempId = `temp_${Date.now()}`;
              const optimisticRole = { ...data, id: tempId } as Role;
              
              // Check if role with same name already exists
              const existingRoles = Object.values(get().normalizedData.roles);
              const duplicateRole = existingRoles.find(role => 
                role.name?.toLowerCase() === data.name?.toLowerCase()
              );
              
              if (duplicateRole) {
                throw new Error(`A role with the name "${data.name}" already exists.`);
              }
              
              // Optimistic update
              set(draft => {
                draft.normalizedData.roles[tempId] = optimisticRole;
              });
              
              try {
                const response = await api.post('/roles/roles', data);
                const newRole = response.data.role;
                
                set(draft => {
                  delete draft.normalizedData.roles[tempId];
                  draft.normalizedData.roles[newRole.id] = newRole;
                  
                  // Invalidate cache to force refresh on next fetch
                  draft.cache.roles.isStale = true;
                });
                
                // Refresh roles data to ensure UI shows the new role
                await get().actions.fetchRoles({ force: true });
                
                return newRole;
              } catch (error: any) {
                // Rollback optimistic update
                set(draft => {
                  delete draft.normalizedData.roles[tempId];
                });
                
                // Handle specific duplicate error
                if (error.response?.status === 409 || error.message?.includes('already exists')) {
                  // Refresh data to get the latest state
                  await get().actions.fetchRoles({ force: true });
                  throw new Error(`A role with the name "${data.name}" already exists. The data has been refreshed.`);
                }
                
                throw error;
              }
            },
            
            updateRole: async (id: string, data: Partial<Role>) => {
              const originalRole = get().normalizedData.roles[id];
              
              // Optimistic update
              set(draft => {
                if (draft.normalizedData.roles[id]) {
                  draft.normalizedData.roles[id] = { ...originalRole, ...data };
                }
              });
              
              try {
                const response = await api.put(`/roles/roles/${id}`, data);
                const updatedRole = response.data.role;
                
                set(draft => {
                  draft.normalizedData.roles[id] = updatedRole;
                  
                  // Invalidate cache to force refresh on next fetch
                  draft.cache.roles.isStale = true;
                });
                
                // Refresh roles data to ensure UI shows the updated role
                await get().actions.fetchRoles({ force: true });
                
                return updatedRole;
              } catch (error) {
                // Rollback optimistic update
                set(draft => {
                  if (originalRole) {
                    draft.normalizedData.roles[id] = originalRole;
                  }
                });
                throw error;
              }
            },
            
            deleteRole: async (id: string) => {
              const originalRole = get().normalizedData.roles[id];
              
              // Optimistic update
              set(draft => {
                delete draft.normalizedData.roles[id];
              });
              
              try {
                await api.delete(`/roles/roles/${id}`);
                
                set(draft => {
                  // Invalidate cache to force refresh on next fetch
                  draft.cache.roles.isStale = true;
                });
                
                // Refresh roles data to ensure UI reflects the deletion
                await get().actions.fetchRoles({ force: true });
                
              } catch (error) {
                // Rollback optimistic update
                set(draft => {
                  if (originalRole) {
                    draft.normalizedData.roles[id] = originalRole;
                  }
                });
                throw error;
              }
            },
            
            updateRolePermissions: async (roleId: string, permissions: string[]) => {
              const state = get();
              console.log('updateRolePermissions called:', { roleId, permissions });
              
              // Store original state for rollback
              const originalRolePermissions = state.normalizedData.rolePermissions[roleId] || [];
              const originalRole = state.normalizedData.roles[roleId];
              
              try {
                // Optimistic update - immediately reflect changes in UI
                set(draft => {
                  console.log('Applying optimistic update:', { roleId, permissions });
                  
                  // Update the rolePermissions mapping immediately
                  draft.normalizedData.rolePermissions[roleId] = [...permissions];
                  
                  // Also update the role's permissions if the role exists
                  if (draft.normalizedData.roles[roleId]) {
                    draft.normalizedData.roles[roleId] = {
                      ...draft.normalizedData.roles[roleId],
                      permissions: permissions
                        .map(pid => draft.normalizedData.permissions[pid])
                        .filter(Boolean) || []
                    };
                  }
                  
                  console.log('Optimistic update applied. New rolePermissions:', 
                    draft.normalizedData.rolePermissions[roleId]);
                });
                
                // Get all permissions to determine what to set
                const allPermissionsResponse = await api.get('/roles/permissions');
                const allPermissions = allPermissionsResponse.data.permissions || [];
                
                console.log('Got all permissions for batch update:', allPermissions.length);
                
                // Create changes array in the format the backend expects
                const changes = allPermissions.map((permission: any) => ({
                  roleId,
                  permissionId: permission.id,
                  allowed: permissions.includes(permission.id) || permissions.includes(permission.name)
                }));
                
                console.log('Sending batch update to API:', { roleId, changesCount: changes.length });
                
                // Update role permissions via batch endpoint with correct format
                const response = await api.post('/roles/role-permissions/batch', {
                  changes
                });
                
                console.log('Batch update successful:', response.data);
                
                // Confirm the optimistic update was correct and update cache state
                set(draft => {
                  // Update cache timestamps to reflect successful save
                  const now = Date.now();
                  draft.cache.rolePermissions = {
                    lastFetched: now,
                    isStale: false,
                    version: (draft.cache.rolePermissions?.version || 0) + 1,
                  };
                  
                  console.log('Cache updated after successful API call');
                });
                
                console.log('Role permissions updated successfully for role:', roleId);
                
              } catch (error: any) {
                console.error('Failed to update role permissions, rolling back:', error);
                
                // Rollback optimistic update on error
                set(draft => {
                  // Restore original rolePermissions mapping
                  draft.normalizedData.rolePermissions[roleId] = originalRolePermissions;
                  
                  // Restore original role if it existed
                  if (originalRole) {
                    draft.normalizedData.roles[roleId] = originalRole;
                  }
                  
                  console.log('Rollback complete. Restored rolePermissions:', 
                    draft.normalizedData.rolePermissions[roleId]);
                });
                
                throw error;
              }
            },
            
            toggleRolePermission: async (roleId: string, permissionId: string, allowed: boolean) => {
              const state = get();
              console.log('toggleRolePermission called:', { roleId, permissionId, allowed });
              
              // Validate input parameters
              if (!roleId || !permissionId) {
                throw new Error('Missing roleId or permissionId');
              }
              
              // Validate that the role exists in our store
              const role = state.normalizedData.roles[roleId];
              if (!role) {
                throw new Error(`Role with ID ${roleId} not found in store`);
              }
              
              // Validate that the permission exists in our store
              const permission = state.normalizedData.permissions[permissionId];
              if (!permission) {
                throw new Error(`Permission with ID ${permissionId} not found in store`);
              }
              
              console.log('Validation passed:', {
                role: { id: role.id, name: role.name },
                permission: { id: permission.id, module: permission.module, action: permission.action }
              });
              
              // Get current role permissions
              const currentPermissions = state.normalizedData.rolePermissions[roleId] || [];
              const originalPermissions = [...currentPermissions];
              
              // Calculate new permissions array
              let newPermissions: string[];
              if (allowed) {
                // Add permission if not already present
                newPermissions = currentPermissions.includes(permissionId) 
                  ? currentPermissions 
                  : [...currentPermissions, permissionId];
              } else {
                // Remove permission
                newPermissions = currentPermissions.filter(id => id !== permissionId);
              }
              
              console.log('Permission change:', {
                original: originalPermissions,
                new: newPermissions,
                permissionId,
                allowed
              });
              
              try {
                // Optimistic update - immediately reflect change in UI
                set(draft => {
                  draft.normalizedData.rolePermissions[roleId] = newPermissions;
                  
                  // Also update the role's permissions if the role exists
                  if (draft.normalizedData.roles[roleId]) {
                    draft.normalizedData.roles[roleId] = {
                      ...draft.normalizedData.roles[roleId],
                      permissions: newPermissions
                        .map(pid => draft.normalizedData.permissions[pid])
                        .filter(Boolean) || []
                    };
                  }
                  
                  console.log('Optimistic update applied for single permission toggle');
                });
                
                // Create a single change for this permission
                const change = {
                  roleId: String(roleId), // Ensure it's a string
                  permissionId: String(permissionId), // Ensure it's a string  
                  allowed: Boolean(allowed) // Ensure it's a boolean
                };
                
                console.log('Sending single permission update to API:', change);
                console.log('Request payload:', { changes: [change] });
                
                // Validate the change object before sending
                if (!change.roleId || !change.permissionId || typeof change.allowed !== 'boolean') {
                  throw new Error('Invalid change object structure');
                }
                
                // Update via batch endpoint with single change
                const response = await api.post('/roles/role-permissions/batch', {
                  changes: [change]
                });
                
                console.log('Single permission update successful:', response.data);
                
                // Update cache timestamp
                set(draft => {
                  const now = Date.now();
                  draft.cache.rolePermissions = {
                    lastFetched: now,
                    isStale: false,
                    version: (draft.cache.rolePermissions?.version || 0) + 1,
                  };
                });
                
              } catch (error: any) {
                console.error('Failed to toggle role permission, rolling back:', error);
                
                // Rollback optimistic update
                set(draft => {
                  draft.normalizedData.rolePermissions[roleId] = originalPermissions;
                  
                  // Restore original role permissions
                  if (draft.normalizedData.roles[roleId]) {
                    draft.normalizedData.roles[roleId] = {
                      ...draft.normalizedData.roles[roleId],
                      permissions: originalPermissions
                        .map(pid => draft.normalizedData.permissions[pid])
                        .filter(Boolean) || []
                    };
                  }
                  
                  console.log('Rollback complete for permission toggle');
                });
                
                throw error;
              }
            },
            
            fetchUsers: async (options = {}) => {
              const { force = false } = options;
              const state = get();
              const now = Date.now();
              
              // Check cache validity
              const usersCache = state.cache?.users;
              if (!force && usersCache && !usersCache.isStale && 
                  (now - usersCache.lastFetched) < CACHE_TTL) {
                return;
              }
              
              set(draft => { draft.loading.users = true; });
              
              try {
                // Get tenant ID from auth context
                const tenantId = state.institution?.id || getTenantId();
                
                if (!tenantId) {
                  throw new Error('No tenant context available. Please ensure you are logged in.');
                }
                
                const response = await api.get(`/tenants/${tenantId}/users`);
                const users = response.data.users || [];
                
                set(draft => {
                  const normalizedUsers: Record<string, User> = {};
                  const usersByRole: Record<string, string[]> = {};
                  const usersByDepartment: Record<string, string[]> = {};
                  
                  users.forEach((user: User) => {
                    // Validate and safely clone user data
                    if (!validateUserData(user)) {
                      console.error('Skipping invalid user data:', user);
                      return;
                    }
                    
                    const normalizedUser = safeCloneUser(user);
                    normalizedUsers[user.id] = normalizedUser;
                    
                    // Index by role
                    normalizedUser.roles?.forEach(role => {
                      if (!usersByRole[role.id]) {
                        usersByRole[role.id] = [];
                      }
                      usersByRole[role.id].push(user.id);
                    });
                    
                    // Index by department
                    normalizedUser.userDepartmentRoles?.forEach(udr => {
                      if (!usersByDepartment[udr.departmentId]) {
                        usersByDepartment[udr.departmentId] = [];
                      }
                      usersByDepartment[udr.departmentId].push(user.id);
                    });
                  });
                  
                  draft.normalizedData.users = normalizedUsers;
                  draft.normalizedData.usersByRole = usersByRole;
                  draft.normalizedData.usersByDepartment = usersByDepartment;
                  draft.cache.users = {
                    lastFetched: now,
                    isStale: false,
                    version: (state.cache?.users?.version || 0) + 1,
                  };
                  draft.loading.users = false;
                });
              } catch (error: any) {
                set(draft => {
                  draft.loading.users = false;
                  draft.error = error.message || 'Failed to fetch users';
                });
                throw error;
              }
            },
            
            fetchDepartments: async (options = {}) => {
              const { force = false } = options;
              const state = get();
              const now = Date.now();
              
              // Check cache validity - TEMPORARILY FORCE REFRESH
              const departmentsCache = state.cache?.departments;
              const forceRefresh = true; // TEMP: Always refresh to fix HOD display
              if (!force && !forceRefresh && departmentsCache && !departmentsCache.isStale && 
                  (now - departmentsCache.lastFetched) < CACHE_TTL) {
                return;
              }
              
              set(draft => { draft.loading.departments = true; });
              
              try {
                // Use the correct endpoint for departments
                const response = await api.get('/departments');
                const departments = response.data.departments || [];
                
                // Debug logging to see what we're receiving
                console.log('FRONTEND DEBUG: Departments API response:', {
                  totalDepartments: departments.length,
                  departments: departments.map((d: Department) => ({
                    id: d.id,
                    name: d.name,
                    code: d.code,
                    hod: d.hod ? {
                      id: d.hod.id,
                      firstName: d.hod.firstName,
                      lastName: d.hod.lastName
                    } : null
                  }))
                });
                
                set(draft => {
                  const normalizedDepartments: Record<string, Department> = {};
                  departments.forEach((dept: Department) => {
                    normalizedDepartments[dept.id] = dept;
                  });
                  
                  draft.normalizedData.departments = normalizedDepartments;
                  draft.cache.departments = {
                    lastFetched: now,
                    isStale: false,
                    version: (state.cache?.departments?.version || 0) + 1,
                  };
                  draft.loading.departments = false;
                });
              } catch (error: any) {
                set(draft => {
                  draft.loading.departments = false;
                  draft.error = error.message || 'Failed to fetch departments';
                });
                throw error;
              }
            },
            
            fetchRoles: async (options = {}) => {
              const { force = false } = options;
              const state = get();
              const now = Date.now();
              
              console.log('fetchRoles called with options:', options);
              console.log('Current auth state:', useAuthStore.getState());
              
              // Check cache validity
              const rolesCache = state.cache?.roles;
              if (!force && rolesCache && !rolesCache.isStale && 
                  (now - rolesCache.lastFetched) < CACHE_TTL) {
                console.log('fetchRoles: Using cached data');
                return;
              }
              
              set(draft => { draft.loading.roles = true; });
              
              try {
                console.log('fetchRoles: Making API call to /roles/tenant/roles');
                const response = await api.get('/roles/tenant/roles');
                console.log('fetchRoles: API response:', response.data);
                const roles = response.data.roles || [];
                
                set(draft => {
                  const normalizedRoles: Record<string, Role> = {};
                  roles.forEach((role: Role) => {
                    normalizedRoles[role.id] = role;
                  });
                  
                  draft.normalizedData.roles = normalizedRoles;
                  draft.cache.roles = {
                    lastFetched: now,
                    isStale: false,
                    version: (state.cache?.roles?.version || 0) + 1,
                  };
                  draft.loading.roles = false;
                });
              } catch (error: any) {
                set(draft => {
                  draft.loading.roles = false;
                  draft.error = error.message || 'Failed to fetch roles';
                });
                throw error;
              }
            },
            
            fetchPermissions: async (options: { force?: boolean } = {}) => {
              const { force = false } = options;
              const state = get();
              const now = Date.now();
              
              console.log('fetchPermissions called with options:', options);
              console.log('Current permissions cache:', state.cache?.permissions);
              
              // Check cache validity
              const permissionsCache = state.cache?.permissions;
              if (!force && permissionsCache && !permissionsCache.isStale && 
                  (now - permissionsCache.lastFetched) < CACHE_TTL) {
                console.log('fetchPermissions: Using cached data');
                return;
              }
              
              console.log('fetchPermissions: Cache miss, fetching from API');
              set(draft => { draft.loading.permissions = true; });
              
              try {
                console.log('Fetching permissions from /roles/permissions...');
                const response = await api.get('/roles/permissions');
                console.log('Permissions API response:', response.data);
                
                const permissions = response.data.permissions || response.data || [];
                console.log('Extracted permissions:', permissions);
                
                set(draft => {
                  const normalizedPermissions: Record<string, any> = {};
                  permissions.forEach((permission: any) => {
                    normalizedPermissions[permission.id] = permission;
                  });
                  
                  console.log('Normalized permissions:', normalizedPermissions);
                  
                  draft.normalizedData.permissions = normalizedPermissions;
                  draft.cache.permissions = {
                    lastFetched: now,
                    isStale: false,
                    version: (state.cache?.permissions?.version || 0) + 1,
                  };
                  draft.loading.permissions = false;
                });
              } catch (error: any) {
                set(draft => {
                  draft.loading.permissions = false;
                  draft.error = error.message || 'Failed to fetch permissions';
                });
                throw error;
              }
            },
            
            fetchRolePermissions: async (roleId?: string, force = false) => {
              const state = get();
              const now = Date.now();
              
              console.log('fetchRolePermissions called with roleId:', roleId, 'force:', force);
              
              // Check cache validity with null safety
              const rolePermissionsCache = state.cache?.rolePermissions;
              if (!force && rolePermissionsCache && 
                  !rolePermissionsCache.isStale && 
                  (now - rolePermissionsCache.lastFetched) < CACHE_TTL) {
                console.log('fetchRolePermissions: Using cached data');
                return;
              }
              
              console.log('fetchRolePermissions: Cache miss or force refresh, fetching from API');
              set(draft => { draft.loading.rolePermissions = true; });
              
              try {
                // Get tenant ID
                const tenantId = state.institution?.id || getTenantId();
                
                if (!tenantId) {
                  throw new Error('No tenant context available. Please ensure you are logged in.');
                }
                
                console.log('Making API call to /roles/role-permissions with tenantId:', tenantId);
                const response = await api.get(`/roles/role-permissions?tenantId=${tenantId}`);
                
                console.log('Raw API response:', response);
                console.log('Response data:', response.data);
                console.log('Response data keys:', Object.keys(response.data || {}));
                
                const { roles, permissions, rolePermissions } = response.data;
                
                console.log('Destructured data:', {
                  roles: roles,
                  permissions: permissions,
                  rolePermissions: rolePermissions,
                  rolesType: typeof roles,
                  permissionsType: typeof permissions,
                  rolePermissionsType: typeof rolePermissions,
                  rolesIsArray: Array.isArray(roles),
                  permissionsIsArray: Array.isArray(permissions),
                  rolePermissionsIsArray: Array.isArray(rolePermissions)
                });
                
                console.log('fetchRolePermissions API response:', {
                  rolesCount: roles?.length || 0,
                  permissionsCount: permissions?.length || 0,
                  rolePermissionsCount: rolePermissions?.length || 0
                });
                
                // If rolePermissions is empty or undefined, try alternative approach
                if (!rolePermissions || rolePermissions.length === 0) {
                  console.warn('No role permissions returned from API, attempting to seed permissions...');
                  
                  try {
                    // Try to seed role permissions for this tenant
                    await state.actions.seedRolePermissions();
                    
                    // After seeding, try to fetch role permissions again
                    const retryResponse = await api.get(`/roles/role-permissions?tenantId=${tenantId}`);
                    const retryData = retryResponse.data;
                    
                    if (retryData.rolePermissions && retryData.rolePermissions.length > 0) {
                      console.log('Successfully seeded and retrieved role permissions:', retryData.rolePermissions.length);
                      
                      set(draft => {
                        // Build role permissions mapping from retry data
                        const rolePermissionsMap: Record<string, string[]> = {};
                        
                        retryData.roles.forEach((role: any) => {
                          rolePermissionsMap[role.id] = [];
                        });
                        
                        retryData.rolePermissions.forEach((rp: any) => {
                          if (rp.allowed && rolePermissionsMap[rp.roleId]) {
                            rolePermissionsMap[rp.roleId].push(rp.permissionId);
                          }
                        });
                        
                        draft.normalizedData.rolePermissions = rolePermissionsMap;
                        
                        // Also update permissions if we got them
                        if (retryData.permissions) {
                          const normalizedPermissions: Record<string, any> = {};
                          retryData.permissions.forEach((permission: any) => {
                            normalizedPermissions[permission.id] = permission;
                          });
                          draft.normalizedData.permissions = normalizedPermissions;
                        }
                        
                        draft.cache.rolePermissions = {
                          lastFetched: now,
                          isStale: false,
                          version: (state.cache?.rolePermissions?.version || 0) + 1,
                        };
                        draft.loading.rolePermissions = false;
                      });
                      
                      return;
                    } else {
                      console.warn('Still no role permissions after seeding attempt');
                    }
                  } catch (seedError) {
                    console.error('Failed to seed role permissions:', seedError);
                  }
                  
                  // If seeding failed, try to get role permissions from individual role endpoints
                  console.warn('Trying alternative approach - fetching permissions per role...');
                  
                  // Try to get role permissions from individual role endpoints
                  const allRoles = state.normalizedData.roles;
                  const rolePermissionsMap: Record<string, string[]> = {};
                  
                  for (const role of Object.values(allRoles)) {
                    try {
                      console.log(`Fetching permissions for role: ${role.name} (${role.id})`);
                      const roleResponse = await api.get(`/roles/roles/${role.id}/permissions`);
                      console.log(`Role ${role.name} permissions response:`, roleResponse.data);
                      
                      const rolePerms = roleResponse.data.permissions || roleResponse.data || [];
                      rolePermissionsMap[role.id] = rolePerms.map((p: any) => p.id || p);
                      
                      console.log(`Role ${role.name} has ${rolePermissionsMap[role.id].length} permissions`);
                    } catch (roleError) {
                      console.error(`Failed to fetch permissions for role ${role.name}:`, roleError);
                      rolePermissionsMap[role.id] = [];
                    }
                  }
                  
                  set(draft => {
                    draft.normalizedData.rolePermissions = rolePermissionsMap;
                    draft.cache.rolePermissions = {
                      lastFetched: now,
                      isStale: false,
                      version: (state.cache?.rolePermissions?.version || 0) + 1,
                    };
                    draft.loading.rolePermissions = false;
                  });
                  
                  return;
                }
                
                set(draft => {
                  // Build role permissions mapping
                  const rolePermissionsMap: Record<string, string[]> = {};
                  
                  roles.forEach((role: any) => {
                    rolePermissionsMap[role.id] = [];
                  });
                  
                  rolePermissions.forEach((rp: any) => {
                    if (rp.allowed && rolePermissionsMap[rp.roleId]) {
                      rolePermissionsMap[rp.roleId].push(rp.permissionId);
                    }
                  });
                  
                  console.log('Built rolePermissionsMap:', rolePermissionsMap);
                  console.log('Sample role permissions count:', 
                    Object.values(rolePermissionsMap)[0]?.length || 0);
                  
                  draft.normalizedData.rolePermissions = rolePermissionsMap;
                  
                  // Also update permissions if we got them
                  if (permissions) {
                    const normalizedPermissions: Record<string, any> = {};
                    permissions.forEach((permission: any) => {
                      normalizedPermissions[permission.id] = permission;
                    });
                    draft.normalizedData.permissions = normalizedPermissions;
                    
                    // Update permissions cache too
                    draft.cache.permissions = {
                      lastFetched: now,
                      isStale: false,
                      version: (state.cache?.permissions?.version || 0) + 1,
                    };
                  }
                  
                  draft.cache.rolePermissions = {
                    lastFetched: now,
                    isStale: false,
                    version: (state.cache?.rolePermissions?.version || 0) + 1,
                  };
                  draft.loading.rolePermissions = false;
                });
              } catch (error: any) {
                set(draft => {
                  draft.loading.rolePermissions = false;
                  draft.error = error.message || 'Failed to fetch role permissions';
                });
                throw error;
              }
            },
            
            refreshData: async (entity: 'users' | 'departments' | 'roles' | 'permissions' | 'rolePermissions' | 'all' = 'all') => {
              const actions = get().actions;
              
              if (entity === 'all' || entity === 'users') {
                await actions.fetchUsers({ force: true });
              }
              if (entity === 'all' || entity === 'departments') {
                await actions.fetchDepartments({ force: true });
              }
              if (entity === 'all' || entity === 'roles') {
                await actions.fetchRoles({ force: true });
              }
              if (entity === 'all' || entity === 'permissions') {
                await actions.fetchPermissions({ force: true });
              }
              if (entity === 'all' || entity === 'rolePermissions') {
                await actions.fetchRolePermissions();
              }
            },
            
            setFilters: (filters: Record<string, any>) => {
              set(draft => { draft.filters = filters; });
            },
            
            setSortConfig: (config: { key: string; direction: 'asc' | 'desc' }) => {
              set(draft => { draft.sortConfig = config; });
            },
            
            toggleSelection: (id: string) => {
              set(draft => {
                if (draft.selectedItems.has(id)) {
                  draft.selectedItems.delete(id);
                } else {
                  draft.selectedItems.add(id);
                }
              });
            },
            
            clearSelection: () => {
              set(draft => { draft.selectedItems.clear(); });
            },
            
            getPerformanceStats: () => {
              return get().performance;
            },
            
            // Cache management
            invalidateCache: (entity = 'all') => {
              set(draft => {
                if (entity === 'all' || entity === 'users') {
                  draft.cache.users.isStale = true;
                }
                if (entity === 'all' || entity === 'departments') {
                  draft.cache.departments.isStale = true;
                }
                if (entity === 'all' || entity === 'roles') {
                  draft.cache.roles.isStale = true;
                }
                if (entity === 'all' || entity === 'permissions') {
                  draft.cache.permissions.isStale = true;
                }
                if (entity === 'all' || entity === 'rolePermissions') {
                  draft.cache.rolePermissions.isStale = true;
                }
                if (entity === 'all') {
                  draft.cache.global.isStale = true;
                }
              });
            },

            // Tenant switching - clears all cached data when switching institutions
            clearTenantData: () => {
              set(draft => {
                // Clear institution data
                draft.institution = null;
                
                // Clear all normalized data
                draft.normalizedData = {
                  users: {},
                  departments: {},
                  roles: {},
                  permissions: {},
                  rolePermissions: {},
                  usersByDepartment: {},
                  usersByRole: {},
                  departmentsByRole: {},
                };
                
                // Reset all cache states
                const now = Date.now();
                const resetCacheState = {
                  lastFetched: 0,
                  isStale: true,
                  version: 0,
                };
                
                draft.cache.global = resetCacheState;
                draft.cache.users = resetCacheState;
                draft.cache.departments = resetCacheState;
                draft.cache.roles = resetCacheState;
                draft.cache.permissions = resetCacheState;
                draft.cache.rolePermissions = resetCacheState;
                
                // Clear UI state
                draft.selectedItems.clear();
                draft.searchQuery = '';
                draft.filters = {};
                draft.activeTab = 'overview';
                
                // Clear optimistic updates
                draft.optimisticUpdates.clear();
                
                // Reset loading states
                draft.loading = {
                  global: false,
                  users: false,
                  departments: false,
                  roles: false,
                  permissions: false,
                  rolePermissions: false,
                };
                
                draft.error = null;
                
                console.log('🧹 Cleared all tenant data from optimized institution store');
              });
            },

            // Set new tenant and clear previous data
            setTenant: (tenantId: string) => {
              const state = get();
              const currentTenantId = state.institution?.id;
              
              // Only clear if switching to a different tenant
              if (currentTenantId && currentTenantId !== tenantId) {
                console.log(`🔄 Switching from tenant ${currentTenantId} to ${tenantId}`);
                get().actions.clearTenantData();
              }
              
              // Set new institution placeholder
              set(draft => {
                draft.institution = { id: tenantId } as Institution;
              });
            },
            
            // UI actions
            setActiveTab: (tab: string) => {
              set(draft => { draft.activeTab = tab; });
            },
            
            setSearchQuery: (query: string) => {
              set(draft => { draft.searchQuery = query; });
            },
            
            // Performance tracking
            trackRender: (component: string, duration: number) => {
              set(draft => {
                draft.performance.renderCount++;
                draft.performance.lastRenderTime = duration;
                draft.performance.averageRenderTime = 
                  (draft.performance.averageRenderTime + duration) / 2;
              });
            },
            
            // Auto-refresh functionality for multi-user scenarios
            startAutoRefresh: (intervalMs = 30000) => { // Default 30 seconds
              const state = get();
              
              // Clear existing interval
              if (state.autoRefreshInterval) {
                clearInterval(state.autoRefreshInterval);
              }
              
              const interval = setInterval(async () => {
                try {
                  // Only refresh if user is active and no ongoing operations
                  if (!document.hidden && !state.loading.global) {
                    console.log('Auto-refreshing data...');
                    
                    // Get current state to check what needs refreshing
                    const currentState = get();
                    const now = Date.now();
                    
                    // Check which caches are stale and refresh accordingly
                    const refreshPromises = [];
                    
                    if (currentState.cache.roles.isStale || (now - currentState.cache.roles.lastFetched) > CACHE_TTL) {
                      refreshPromises.push(currentState.actions.fetchRoles({ force: true }));
                    }
                    
                    if (currentState.cache.permissions.isStale || (now - currentState.cache.permissions.lastFetched) > CACHE_TTL) {
                      refreshPromises.push(currentState.actions.fetchPermissions({ force: true }));
                    }
                    
                    if (currentState.cache.rolePermissions.isStale || (now - currentState.cache.rolePermissions.lastFetched) > CACHE_TTL) {
                      refreshPromises.push(currentState.actions.fetchRolePermissions());
                    }
                    
                    if (currentState.cache.users.isStale || (now - currentState.cache.users.lastFetched) > CACHE_TTL) {
                      refreshPromises.push(currentState.actions.fetchUsers({ force: true }));
                    }
                    
                    if (currentState.cache.departments.isStale || (now - currentState.cache.departments.lastFetched) > CACHE_TTL) {
                      refreshPromises.push(currentState.actions.fetchDepartments({ force: true }));
                    }
                    
                    if (refreshPromises.length > 0) {
                      console.log(`Auto-refreshing ${refreshPromises.length} stale caches...`);
                      await Promise.all(refreshPromises);
                    }
                  }
                } catch (error) {
                  console.error('Auto-refresh failed:', error);
                }
              }, intervalMs);
              
              set(draft => {
                draft.autoRefreshInterval = interval;
              });
            },
            
            stopAutoRefresh: () => {
              const state = get();
              if (state.autoRefreshInterval) {
                clearInterval(state.autoRefreshInterval);
                set(draft => {
                  draft.autoRefreshInterval = null;
                });
              }
            },
            
            forceRefreshAll: async () => {
              console.log('Force refreshing all data...');
              const actions = get().actions;
              
              // Invalidate all caches first
              actions.invalidateCache('all');
              
              // Then refresh all data
              await actions.refreshData('all');
            },
            
            // Permission matrix specific functions
            loadPermissionMatrix: async () => {
              console.log('Loading permission matrix data...');
              const actions = get().actions;
              
              try {
                // Load permissions and roles in parallel, then rolePermissions
                await Promise.all([
                  actions.fetchPermissions({ force: false }),
                  actions.fetchRoles({ force: false })
                ]);
                
                // Then load role permissions
                await actions.fetchRolePermissions();
                
                console.log('Permission matrix data loaded successfully');
              } catch (error) {
                console.error('Failed to load permission matrix data:', error);
                throw error;
              }
            },
            
            refreshPermissionMatrix: async () => {
              console.log('Refreshing permission matrix data...');
              const actions = get().actions;
              
              try {
                // Force refresh all permission-related data
                await Promise.all([
                  actions.fetchPermissions({ force: true }),
                  actions.fetchRoles({ force: true })
                ]);
                
                // Then refresh role permissions
                await actions.fetchRolePermissions();
                
                console.log('Permission matrix data refreshed successfully');
              } catch (error) {
                console.error('Failed to refresh permission matrix data:', error);
                throw error;
              }
            },
            
            // Seed role permissions for the current tenant
            seedRolePermissions: async () => {
              const state = get();
              const tenantId = state.institution?.id || getTenantId();
              
              if (!tenantId) {
                throw new Error('No tenant context available. Please ensure you are logged in.');
              }
              
              console.log('Seeding role permissions for tenant:', tenantId);
              
              try {
                // Get all roles for this tenant
                const roles = Object.values(state.normalizedData.roles);
                const permissions = Object.values(state.normalizedData.permissions);
                
                if (roles.length === 0) {
                  console.warn('No roles found for seeding permissions');
                  return;
                }
                
                if (permissions.length === 0) {
                  console.warn('No permissions found for seeding');
                  return;
                }
                
                console.log(`Found ${roles.length} roles and ${permissions.length} permissions for seeding`);
                
                // Create a mapping of permission strings to permission IDs
                const permissionMap: Record<string, string> = {};
                permissions.forEach(permission => {
                  const key = `${permission.module}:${permission.action}`;
                  permissionMap[key] = permission.id;
                });
                
                console.log('Permission mapping created:', Object.keys(permissionMap).length, 'permissions');
                
                // Define role permissions based on role names
                const rolePermissionMap: Record<string, string[]> = {
                  'SYSTEM_ADMIN': [
                    'user:create', 'user:read', 'user:update', 'user:delete', 'user:assign', 'user:approve',
                    'role:create', 'role:read', 'role:update', 'role:delete', 'role:assign',
                    'department:create', 'department:read', 'department:update', 'department:delete', 'department:assign',
                    'auditProgram:create', 'auditProgram:read', 'auditProgram:update', 'auditProgram:delete', 'auditProgram:approve', 'auditProgram:assign', 'auditProgram:submit', 'auditProgram:review', 'auditProgram:publish', 'auditProgram:export',
                    'audit:create', 'audit:read', 'audit:update', 'audit:delete', 'audit:approve', 'audit:assign', 'audit:submit', 'audit:review', 'audit:publish', 'audit:export',
                    'document:create', 'document:read', 'document:update', 'document:delete', 'document:approve', 'document:assign', 'document:submit', 'document:review', 'document:publish', 'document:archive',
                    'notification:create', 'notification:read', 'notification:update', 'notification:delete', 'notification:assign', 'notification:submit',
                    'dashboard:read', 'dashboard:export',
                    'feedback:create', 'feedback:read', 'feedback:update', 'feedback:delete', 'feedback:assign', 'feedback:submit', 'feedback:review',
                    'tenant:read', 'tenant:update'
                  ],
                  'ADMIN': [
                    'user:create', 'user:read', 'user:update', 'user:delete', 'user:assign',
                    'role:read', 'role:update',
                    'department:create', 'department:read', 'department:update', 'department:delete',
                    'auditProgram:read', 'auditProgram:update', 'auditProgram:assign',
                    'audit:read', 'audit:update', 'audit:assign',
                    'document:read', 'document:update', 'document:assign',
                    'dashboard:read'
                  ],
                  'MR': [
                    'audit:create', 'audit:read', 'audit:update', 'audit:delete', 'audit:assign', 'audit:submit', 'audit:review', 'audit:publish',
                    'auditProgram:create', 'auditProgram:read', 'auditProgram:update', 'auditProgram:delete', 'auditProgram:assign', 'auditProgram:submit', 'auditProgram:review', 'auditProgram:publish',
                    'user:read', 'user:assign',
                    'document:create', 'document:read', 'document:update', 'document:delete', 'document:assign', 'document:submit', 'document:review', 'document:publish', 'document:archive',
                    'notification:create', 'notification:read', 'notification:update', 'notification:delete', 'notification:assign', 'notification:submit',
                    'dashboard:read', 'dashboard:export',
                    'feedback:create', 'feedback:read', 'feedback:update', 'feedback:delete', 'feedback:assign', 'feedback:submit', 'feedback:review'
                  ],
                  'PRINCIPAL': [
                    'audit:read', 'audit:approve', 'audit:review', 'audit:publish',
                    'auditProgram:read', 'auditProgram:approve', 'auditProgram:review', 'auditProgram:publish',
                    'document:read', 'document:approve', 'document:review',
                    'dashboard:read', 'dashboard:export'
                  ],
                  'AUDITOR': [
                    'audit:read', 'audit:update', 'audit:submit',
                    'auditProgram:read',
                    'document:read', 'document:update', 'document:submit',
                    'dashboard:read'
                  ],
                  'HOD': [
                    'user:read', 'user:assign',
                    'department:read', 'department:update',
                    'audit:read', 'audit:update', 'audit:assign',
                    'document:read', 'document:update', 'document:assign',
                    'dashboard:read'
                  ],
                  'STAFF': [
                    'document:read', 'document:update',
                    'dashboard:read'
                  ],
                  'HOD AUDITOR': [
                    'audit:read', 'audit:update',
                    'document:read', 'document:update',
                    'dashboard:read'
                  ]
                };
                
                // Create changes array for batch update
                const changes: Array<{ roleId: string; permissionId: string; allowed: boolean }> = [];
                
                for (const role of roles) {
                  const rolePermissions = rolePermissionMap[role.name] || [];
                  console.log(`Seeding ${rolePermissions.length} permissions for role: ${role.name}`);
                  
                  for (const permissionString of rolePermissions) {
                    // Find the permission ID using the permission map
                    const permissionId = permissionMap[permissionString];
                    
                    if (permissionId) {
                      changes.push({
                        roleId: role.id,
                        permissionId: permissionId,
                        allowed: true
                      });
                      console.log(`  - ${role.name} granted: ${permissionString} (ID: ${permissionId})`);
                    } else {
                      console.warn(`Permission not found in database: ${permissionString}`);
                    }
                  }
                }
                
                if (changes.length > 0) {
                  console.log(`Seeding ${changes.length} role permissions...`);
                  
                  // Use the batch endpoint to create all role permissions
                  const response = await api.post('/roles/role-permissions/batch', {
                    changes
                  });
                  
                  console.log('Role permissions seeded successfully:', response.data);
                  
                  // Refresh the role permissions data
                  state.actions.invalidateCache('rolePermissions');
                  await state.actions.fetchRolePermissions();
                } else {
                  console.warn('No role permissions to seed');
                }
                
              } catch (error: any) {
                console.error('Failed to seed role permissions:', error);
                throw error;
              }
            },
            
            // ... other actions
          },
          
          selectors: {
            // Basic data selectors
            getUsers: () => Object.values(get().normalizedData.users),
            getDepartments: () => Object.values(get().normalizedData.departments),
            getRoles: () => Object.values(get().normalizedData.roles),
            getPermissions: () => Object.values(get().normalizedData.permissions),
            getAllPermissions: () => Object.values(get().normalizedData.permissions),
            
            getUserById: (id: string) => get().normalizedData.users[id],
            getDepartmentById: (id: string) => get().normalizedData.departments[id],
            getRoleById: (id: string) => get().normalizedData.roles[id],
            getPermissionById: (id: string) => get().normalizedData.permissions[id],
            
            // Role permissions selectors
            getRolePermissions: (roleId: string) => get().normalizedData.rolePermissions[roleId] || [],
            getAllRolePermissions: () => get().normalizedData.rolePermissions,
            hasRolePermission: (roleId: string, permissionId: string) => {
              const rolePermissions = get().normalizedData.rolePermissions[roleId] || [];
              return rolePermissions.includes(permissionId);
            },
            
            // Memoized selectors for better performance
            getAllUsers: () => {
              const state = get();
              return Object.values(state.normalizedData.users);
            },
            
            getActiveUsers: () => {
              const state = get();
              return Object.values(state.normalizedData.users)
                .filter(user => user.isActive);
            },
            
            getUsersByDepartment: (departmentId: string) => {
              const state = get();
              const userIds = state.normalizedData.usersByDepartment[departmentId] || [];
              return userIds.map(id => state.normalizedData.users[id]).filter(Boolean);
            },
            
            getUsersByRole: (roleId: string) => {
              const state = get();
              const userIds = state.normalizedData.usersByRole[roleId] || [];
              return userIds.map(id => state.normalizedData.users[id]).filter(Boolean);
            },
            
            getFilteredUsers: () => {
              const state = get();
              const { searchQuery, filters, sortConfig } = state;
              let users = Object.values(state.normalizedData.users);
              
              // Apply search
              if (searchQuery) {
                const query = searchQuery.toLowerCase();
                users = users.filter(user => 
                  user.firstName?.toLowerCase().includes(query) ||
                  user.lastName?.toLowerCase().includes(query) ||
                  user.email?.toLowerCase().includes(query)
                );
              }
              
              // Apply filters
              Object.entries(filters).forEach(([key, value]) => {
                if (value !== null && value !== undefined && value !== '') {
                  users = users.filter(user => user[key as keyof User] === value);
                }
              });
              
              // Apply sorting
              users.sort((a, b) => {
                const aVal = a[sortConfig.key as keyof User] as string;
                const bVal = b[sortConfig.key as keyof User] as string;
                const comparison = aVal?.localeCompare(bVal) || 0;
                return sortConfig.direction === 'asc' ? comparison : -comparison;
              });
              
              return users;
            },
            
            getFilteredDepartments: () => {
              const state = get();
              const { searchQuery, filters, sortConfig } = state;
              let departments = Object.values(state.normalizedData.departments);
              
              // Apply search
              if (searchQuery) {
                const query = searchQuery.toLowerCase();
                departments = departments.filter(dept => 
                  dept.name?.toLowerCase().includes(query) ||
                  dept.description?.toLowerCase().includes(query)
                );
              }
              
              // Apply filters
              Object.entries(filters).forEach(([key, value]) => {
                if (value !== null && value !== undefined && value !== '') {
                  departments = departments.filter(dept => dept[key as keyof Department] === value);
                }
              });
              
              // Apply sorting
              departments.sort((a, b) => {
                const aVal = a[sortConfig.key as keyof Department] as string;
                const bVal = b[sortConfig.key as keyof Department] as string;
                const comparison = aVal?.localeCompare(bVal) || 0;
                return sortConfig.direction === 'asc' ? comparison : -comparison;
              });
              
              return departments;
            },
            
            getFilteredRoles: () => {
              const state = get();
              const { searchQuery, filters, sortConfig } = state;
              let roles = Object.values(state.normalizedData.roles);
              
              // Apply search
              if (searchQuery) {
                const query = searchQuery.toLowerCase();
                roles = roles.filter(role => 
                  role.name?.toLowerCase().includes(query) ||
                  role.description?.toLowerCase().includes(query)
                );
              }
              
              // Apply filters
              Object.entries(filters).forEach(([key, value]) => {
                if (value !== null && value !== undefined && value !== '') {
                  roles = roles.filter(role => role[key as keyof Role] === value);
                }
              });
              
              // Apply sorting
              roles.sort((a, b) => {
                const aVal = a[sortConfig.key as keyof Role] as string;
                const bVal = b[sortConfig.key as keyof Role] as string;
                const comparison = aVal?.localeCompare(bVal) || 0;
                return sortConfig.direction === 'asc' ? comparison : -comparison;
              });
              
              return roles;
            },
            
            getAllDepartments: () => {
              const state = get();
              return Object.values(state.normalizedData.departments);
            },
            
            getActiveDepartments: () => {
              const state = get();
              return Object.values(state.normalizedData.departments)
                .filter(dept => dept.isActive);
            },
            
            getDepartmentsByRole: (roleId: string) => {
              const state = get();
              const departmentIds = state.normalizedData.departmentsByRole[roleId] || [];
              return departmentIds.map(id => state.normalizedData.departments[id]).filter(Boolean);
            },
            
            getAllRoles: () => {
              const state = get();
              return Object.values(state.normalizedData.roles);
            },
            
            getActiveRoles: () => {
              const state = get();
              return Object.values(state.normalizedData.roles)
                .filter(role => role.isActive);
            },
            
            getSystemRoles: () => {
              const state = get();
              return Object.values(state.normalizedData.roles)
                .filter(role => !role.isRemovable);
            },
            
            getCustomRoles: () => {
              const state = get();
              return Object.values(state.normalizedData.roles)
                .filter(role => role.isRemovable);
            },
            
            // Analytics
            getAnalytics: () => {
              const state = get();
              const users = Object.values(state.normalizedData.users);
              const departments = Object.values(state.normalizedData.departments);
              const roles = Object.values(state.normalizedData.roles);
              
              return {
                totalUsers: users.length,
                activeUsers: users.filter(u => u.isActive).length,
                totalDepartments: departments.length,
                activeDepartments: departments.filter(d => d.isActive).length,
                totalRoles: roles.length,
                activeRoles: roles.filter(r => r.isActive).length,
                userGrowth: 0, // Calculate based on historical data
                departmentUtilization: departments.length > 0 ? 
                  (departments.filter(d => d.isActive).length / departments.length) * 100 : 0,
              };
            },
            
            // UI selectors
            isLoading: (entity?: string) => {
              const state = get();
              if (!entity) return state.loading.global;
              return state.loading[entity as keyof typeof state.loading] || false;
            },
            
            hasError: () => {
              const state = get();
              return !!state.error;
            },
            
            isCacheStale: (entity = 'global') => {
              const state = get();
              return state.cache[entity as keyof typeof state.cache]?.isStale || true;
            },
            
            // Performance metrics selector
            getPerformanceMetrics: () => {
              const state = get();
              return state.performance;
            },
          },
        })),
        {
          name: 'optimized-institution-store',
          partialize: (state) => ({
            normalizedData: state.normalizedData,
            cache: state.cache,
            activeTab: state.activeTab,
            searchQuery: state.searchQuery,
            filters: state.filters,
            sortConfig: state.sortConfig,
            // Don't persist autoRefreshInterval
          }),
          onRehydrateStorage: () => (state) => {
            // Clean up any existing intervals on rehydration
            if (state?.autoRefreshInterval) {
              clearInterval(state.autoRefreshInterval);
              state.autoRefreshInterval = null;
            }
          },
        }
      )
    ),
    { name: 'OptimizedInstitutionStore' }
  )
);
