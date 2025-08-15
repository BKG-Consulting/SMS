"use client";

import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";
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
  const { accessToken, setAccessToken, logout: logoutStore, hydrated } = useAuthStore();

  // Helper functions
  const isSuperAdmin = (user: User | null): boolean => {
    if (!user) return false;
    return user.roles.some(role => role.name === 'SUPER_ADMIN');
  };

  const isAdmin = (user: User | null): boolean => {
    if (!user) return false;
    return user.roles.some(role => 
      role.name === 'ADMIN' || 
      role.name === 'SUPER_ADMIN' ||
      role.name === 'TENANT_ADMIN'
    );
  };

  const isUser = (user: User | null): boolean => {
    if (!user) return false;
    return user.roles.some(role => 
      role.name === 'USER' || 
      role.name === 'AUDITOR' ||
      role.name === 'HOD' ||
      role.name === 'MR'
    );
  };

  const hasRole = (roleName: string): boolean => {
    if (!user) return false;
    return user.roles.some(role => role.name === roleName);
  };

  const hasAnyRole = (roleNames: string[]): boolean => {
    if (!user) return false;
    return roleNames.some(roleName => hasRole(roleName));
  };

  const hasAllRoles = (roleNames: string[]): boolean => {
    if (!user) return false;
    return roleNames.every(roleName => hasRole(roleName));
  };

  const getLoginDestination = (): string => {
    if (!user) return '/dashboard';
    
    console.log('getLoginDestination - Full user object:', user);
    console.log('getLoginDestination - User roles:', user.roles?.map(r => r.name));
    console.log('getLoginDestination - Default role:', user.defaultRole);
    console.log('getLoginDestination - User roles:', user.userRoles);
    console.log('getLoginDestination - Primary role:', user.primaryRole);
    console.log('getLoginDestination - User department roles:', user.userDepartmentRoles);
    
    // Backend-driven routing: Use the default role's loginDestination as single source of truth
    const defaultRole = user.defaultRole;
    if (defaultRole?.loginDestination) {
      console.log('Using default role loginDestination:', defaultRole.loginDestination);
      // For SUPER_ADMIN, if loginDestination is /dashboard, use /admin instead
      if (isSuperAdmin(user) && defaultRole.loginDestination === '/dashboard') {
        console.log('SUPER_ADMIN with /dashboard loginDestination - overriding to /admin');
        return '/admin';
      }
      
      // For SYSTEM_ADMIN, if loginDestination is /dashboard, use /system_admin instead
      if (hasRole('SYSTEM_ADMIN') && defaultRole.loginDestination === '/dashboard') {
        console.log('SYSTEM_ADMIN with /dashboard loginDestination - overriding to /system_admin');
        return '/system_admin';
      }
      return defaultRole.loginDestination;
    }
    
    // Fallback: Check userRoles for default role with loginDestination
    if (user.userRoles && Array.isArray(user.userRoles)) {
      const defaultUserRole = user.userRoles.find(ur => ur.isDefault);
      if (defaultUserRole?.role?.loginDestination) {
        console.log('Using default userRole loginDestination:', defaultUserRole.role.loginDestination);
        return defaultUserRole.role.loginDestination;
      }
    }
    
    // Fallback: Check userDepartmentRoles for default role with loginDestination
    if (user.userDepartmentRoles && Array.isArray(user.userDepartmentRoles)) {
      const defaultDeptRole = user.userDepartmentRoles.find(udr => udr.isDefault);
      if (defaultDeptRole?.role?.loginDestination) {
        console.log('Using default department role loginDestination:', defaultDeptRole.role.loginDestination);
        return defaultDeptRole.role.loginDestination;
      }
    }
    
    // Legacy fallback: Check primaryRole
    if (user.primaryRole?.loginDestination) {
      console.log('Using primaryRole loginDestination:', user.primaryRole.loginDestination);
      return user.primaryRole.loginDestination;
    }
    
    // Special case: SUPER_ADMIN fallback (only for seeded users without loginDestination)
    if (isSuperAdmin(user)) {
      console.log('SUPER_ADMIN fallback - routing to /admin');
      return '/admin';
    }
    
    // Special case: SYSTEM_ADMIN fallback (for users without proper loginDestination)
    if (hasRole('SYSTEM_ADMIN')) {
      console.log('SYSTEM_ADMIN fallback - routing to /system_admin');
      return '/system_admin';
    }
    
    // Final fallback: Default dashboard
    console.log('No loginDestination found, using default /dashboard');
    return '/dashboard';
  };

  // Normalize user data from different API responses
  const normalizeUserData = (data: any): User => {
    // Handle both login response and getMe response formats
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
  };

  // Fetch current user data
  const fetchCurrentUser = async (): Promise<User | null> => {
    try {
      console.log('Calling getMeApi...');
      const response = await getMeApi();
      console.log('getMeApi response:', response);
      const userData = normalizeUserData(response.data);
      console.log('Normalized user data:', userData);
      return userData;
    } catch (error) {
      console.error('Error fetching current user:', error);
      return null;
    }
  };

  // Initialize auth state
  const initializeAuth = async () => {
    if (initialized) return;
    
    console.log('initializeAuth called:', { accessToken: !!accessToken, hydrated });
    
    // Don't set loading if we don't have a token - this prevents unnecessary loading states
    if (!accessToken) {
      setLoading(false);
      setInitialized(true);
      return;
    }
    
    setLoading(true);
    try {
      if (accessToken) {
        console.log('Fetching current user with token...');
        const userData = await fetchCurrentUser();
        if (userData) {
          console.log('User data fetched successfully:', userData);
          setUser((prevUser) => {
            console.log('setUser callback - prevUser:', prevUser, 'newUser:', userData);
            return userData;
          });
          console.log('setUser called with:', userData);
        } else {
          console.log('Failed to fetch user data, clearing auth state');
          // Invalid token, clear auth state
          logoutStore();
          setUser(null);
        }
      } else {
        console.log('No access token available');
        setUser(null);
      }
    } catch (error) {
      console.error('Auth initialization error:', error);
      logoutStore();
      setUser(null);
    } finally {
      setLoading(false);
      setInitialized(true);
      console.log('Auth initialization completed');
    }
  };

  // Login function
  const login = async (email: string, password: string): Promise<void> => {
    try {
      const response = await loginApi(email, password);
      const { accessToken: newToken, user: userData } = response.data;
      
      // Set token in store
      setAccessToken(newToken);
      
      // Normalize and set user data
      const normalizedUser = normalizeUserData(userData);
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
  };

  // Logout function
  const logout = async (): Promise<void> => {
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
  };

  // Refresh user data
  const refreshUser = async (): Promise<void> => {
    if (!accessToken) return;
    
    try {
      const userData = await fetchCurrentUser();
      if (userData) {
        setUser(userData);
      }
    } catch (error) {
      console.error('Error refreshing user:', error);
    }
  };

  // Initialize auth on mount
  useEffect(() => {
    if (accessToken && !initialized) {
      console.log('Calling initializeAuth from useEffect');
      initializeAuth();
    } else if (!accessToken && !initialized) {
      // No token available, mark as initialized to stop loading
      console.log('No access token, marking auth as initialized');
      setLoading(false);
      setInitialized(true);
    }
  }, [accessToken, initialized]);

  // Debug user state changes
  useEffect(() => {
    console.log('User state changed:', { 
      user: !!user, 
      userId: user?.id, 
      userRoles: user?.roles?.length,
      userObject: user 
    });
  }, [user]);

  // Debug loading state changes
  useEffect(() => {
    console.log('Auth loading state changed:', { 
      loading, 
      initialized, 
      hasAccessToken: !!accessToken,
      hydrated 
    });
  }, [loading, initialized, accessToken, hydrated]);

  // Handle authentication redirects only (no route protection)
  useEffect(() => {
    if (!initialized || loading || !hydrated) return;

    const isAuthPage = pathname?.startsWith('/sign-in') || pathname?.startsWith('/sign-up');
    
    console.log('Auth redirect check:', {
      initialized,
      loading,
      hydrated,
      hasAccessToken: !!accessToken,
      isAuthPage,
      pathname
    });
    
    if (!accessToken && !isAuthPage) {
      // Not authenticated, redirect to login
      console.log('No access token, redirecting to sign-in');
      router.push('/sign-in');
      return;
    }

    if (accessToken && user && isAuthPage) {
      // Already authenticated with user data, redirect to appropriate page
      const destination = getLoginDestination();
      console.log('Auth page redirect - destination:', destination, 'user roles:', user?.roles?.map(r => r.name));
      router.push(destination);
      return;
    }
  }, [initialized, loading, hydrated, accessToken, user?.id, pathname, router]);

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