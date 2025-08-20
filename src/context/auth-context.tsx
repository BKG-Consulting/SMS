"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { loginApi, logoutApi, getMeApi } from "@/api/authService";
import { toast } from "react-hot-toast";

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  tenantId: string;
  tenantName?: string;
  tenantLogoUrl?: string;
  primaryRole?: {
    id: string;
    name: string;
    loginDestination?: string;
  };
  roles: Array<{
    id: string;
    name: string;
    type: string;
    loginDestination?: string;
  }>;
  departments: Array<any>;
  userRoles: Array<{
    id: string;
    roleId: string;
    role: {
      id: string;
      name: string;
      loginDestination?: string;
    };
    isDefault: boolean;
  }>;
  userDepartmentRoles: Array<{
    id: string;
    userId: string;
    departmentId: string;
    roleId: string;
    role: {
      id: string;
      name: string;
      loginDestination?: string;
    };
    department: any;
    isPrimaryRole: boolean;
    isDefault: boolean;
  }>;
  defaultRole?: {
    id: string;
    name: string;
    isDefault: boolean;
    loginDestination?: string;
  };
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isUser: boolean;
  hasRole: (roleName: string) => boolean;
  hasAnyRole: (roleNames: string[]) => boolean;
  hasAllRoles: (roleNames: string[]) => boolean;
  getLoginDestination: () => string;
  accessToken: string | null;
  token: string | null; // Alias for accessToken for backward compatibility
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);
  
  const router = useRouter();
  const pathname = usePathname();
  const { 
    accessToken, 
    setAccessToken, 
    logout: logoutStore, 
    hydrated,
    setUser: setStoreUser,
    login: loginStore
  } = useAuthStore();

  // Helper functions
  const isSuperAdmin = useCallback((user: User | null): boolean => {
    if (!user) return false;
    return user.roles.some(role => role.name === 'SUPER_ADMIN');
  }, []);

  const isAdmin = useCallback((user: User | null): boolean => {
    if (!user) return false;
    return user.roles.some(role => 
      role.name === 'ADMIN' || 
      role.name === 'SUPER_ADMIN' ||
      role.name === 'TENANT_ADMIN'
    );
  }, []);

  const isUser = useCallback((user: User | null): boolean => {
    if (!user) return false;
    return user.roles.some(role => 
      role.name === 'USER' || 
      role.name === 'AUDITOR' ||
      role.name === 'HOD' ||
      role.name === 'MR'
    );
  }, []);

  const hasRole = useCallback((roleName: string): boolean => {
    if (!user) return false;
    return user.roles.some(role => role.name === roleName);
  }, [user]);

  const hasAnyRole = useCallback((roleNames: string[]): boolean => {
    if (!user) return false;
    return roleNames.some(roleName => hasRole(roleName));
  }, [user, hasRole]);

  const hasAllRoles = useCallback((roleNames: string[]): boolean => {
    if (!user) return false;
    return roleNames.every(roleName => hasRole(roleName));
  }, [user, hasRole]);

  // Route all users to dashboard except SUPER_ADMIN who retains initial routing
  const getLoginDestination = useCallback((): string => {
    if (!user) return '/dashboard';
    
    // Check if user is SUPER_ADMIN
    const isSuperAdminUser = user.roles.some(role => role.name === 'SUPER_ADMIN');
    
    // If SUPER_ADMIN, use the original login destination logic
    if (isSuperAdminUser) {
      // Use the default role's loginDestination from backend
      if (user.defaultRole?.loginDestination) {
        return user.defaultRole.loginDestination;
      }
      
      // Fallback: Check userRoles for default role with loginDestination
      if (user.userRoles && Array.isArray(user.userRoles)) {
        const defaultUserRole = user.userRoles.find(ur => ur.isDefault);
        if (defaultUserRole?.role?.loginDestination) {
          return defaultUserRole.role.loginDestination;
        }
      }
      
      // Fallback: Check userDepartmentRoles for default role with loginDestination
      if (user.userDepartmentRoles && Array.isArray(user.userDepartmentRoles)) {
        const defaultDeptRole = user.userDepartmentRoles.find(udr => udr.isDefault);
        if (defaultDeptRole?.role?.loginDestination) {
          return defaultDeptRole.role.loginDestination;
        }
      }
      
      // Legacy fallback: Check primaryRole
      if (user.primaryRole?.loginDestination) {
        return user.primaryRole.loginDestination;
      }
    }
    
    // For all other users (including SUPER_ADMIN if no loginDestination found), route to dashboard
    return '/dashboard';
  }, [user]);

  // Normalize user data from different API responses
  const normalizeUserData = useCallback((data: any): User => {
    const userData = data.user || data;
    
    return {
      id: userData.id,
      email: userData.email,
      firstName: userData.firstName,
      lastName: userData.lastName,
      tenantId: userData.tenantId,
      tenantName: userData.tenantName || userData.tenant?.name,
      tenantLogoUrl: userData.tenantLogoUrl || userData.tenant?.logoUrl,
      primaryRole: userData.primaryRole || userData.defaultRole,
      roles: userData.roles || userData.userRoles?.map((ur: any) => ur.role) || [],
      departments: userData.departments || [],
      userRoles: userData.userRoles || [],
      userDepartmentRoles: userData.userDepartmentRoles || [],
      defaultRole: userData.defaultRole,
    };
  }, []);

  // Fetch current user data
  const fetchCurrentUser = useCallback(async (): Promise<User | null> => {
    try {
      const response = await getMeApi();
      const userData = normalizeUserData(response.data);
      return userData;
    } catch (error) {
      console.error('Error fetching current user:', error);
      return null;
    }
  }, [normalizeUserData]);

  // Initialize auth state - simplified and more reliable
  const initializeAuth = useCallback(async () => {
    if (initialized) return;
    
    // If no token, mark as initialized and stop loading
    if (!accessToken) {
      setLoading(false);
      setInitialized(true);
      return;
    }
    
    setLoading(true);
    try {
      const userData = await fetchCurrentUser();
      
      if (userData) {
        // Use store's login method to ensure proper state synchronization
        loginStore(accessToken, userData);
        setUser(userData);
      } else {
        // Invalid token, clear auth state
        logoutStore();
        setUser(null);
      }
    } catch (error) {
      console.error('Auth initialization error:', error);
      logoutStore();
      setUser(null);
    } finally {
      setLoading(false);
      setInitialized(true);
    }
  }, [accessToken, initialized, fetchCurrentUser, logoutStore, loginStore, setUser]);

  // Login function
  const login = useCallback(async (email: string, password: string): Promise<void> => {
    try {
      const response = await loginApi(email, password);
      const { accessToken: newToken, user: userData } = response.data;
      
      // Normalize user data
      const normalizedUser = normalizeUserData(userData);
      
      // Use store's login method to set both token and user atomically
      loginStore(newToken, normalizedUser);
      
      // Also set in context state for immediate access
      setUser(normalizedUser);
      
      // Determine login destination
      const destination = getLoginDestination();
      
      // Show success message
      toast.success(`Welcome back, ${normalizedUser.firstName}!`);
      
      // Navigate to appropriate destination
      router.push(destination);
      
    } catch (error: any) {
      console.error('Login error:', error);
      throw error;
    }
  }, [normalizeUserData, loginStore, setUser, getLoginDestination, router]);

  // Logout function
  const logout = useCallback(async (): Promise<void> => {
    try {
      await logoutApi();
    } catch (error) {
      console.error('Logout API error:', error);
    } finally {
      // Clear local state
      logoutStore();
      setUser(null);
      
      // Navigate to login
      router.push('/sign-in');
      
      toast.success('Logged out successfully');
    }
  }, [logoutStore, router]);

  // Refresh user data
  const refreshUser = useCallback(async (): Promise<void> => {
    if (!accessToken) return;
    
    try {
      const userData = await fetchCurrentUser();
      if (userData) {
        // Use store's login method to ensure proper state synchronization
        loginStore(accessToken, userData);
        setUser(userData);
      }
    } catch (error) {
      console.error('Error refreshing user:', error);
    }
  }, [accessToken, fetchCurrentUser, loginStore, setUser]);

  // Initialize auth on mount - improved reliability
  useEffect(() => {
    if (hydrated && !initialized) {
      initializeAuth();
    }
  }, [hydrated, initialized, initializeAuth]);

  // Handle authentication redirects - simplified and more reliable
  useEffect(() => {
    if (!initialized || loading || !hydrated) return;

    const isAuthPage = pathname?.startsWith('/sign-in') || pathname?.startsWith('/sign-up');
    
    if (!accessToken && !isAuthPage) {
      // Not authenticated, redirect to login
      router.push('/sign-in');
      return;
    }

    if (accessToken && user && isAuthPage) {
      // Already authenticated with user data, redirect to appropriate page
      const destination = getLoginDestination();
      router.push(destination);
      return;
    }
  }, [initialized, loading, hydrated, accessToken, user?.id, pathname, router, getLoginDestination]);

  const value: AuthContextType = {
    user,
    loading,
    login,
    logout,
    refreshUser,
    isAuthenticated: !!accessToken && !!user,
    isSuperAdmin: isSuperAdmin(user),
    isAdmin: isAdmin(user),
    isUser: isUser(user),
    hasRole,
    hasAnyRole,
    hasAllRoles,
    getLoginDestination,
    accessToken,
    token: accessToken, // Alias for backward compatibility
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
} 