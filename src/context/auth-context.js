"use client";
import React, { createContext, useState, useEffect, useContext, useMemo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-toastify";
import OtpVerificationModal from "@/components/Auth/OtpVerificationModal";
import { verifyOtpApi, resendOtpApi } from "@/api/authOtp";
import { loginApi, logoutApi, getMeApi } from "@/api/authService";
import { useAuthStore } from "@/store/authStore";
import { setCookie } from "cookies-next";
import { deleteCookie } from "cookies-next";
import { getDashboardRoute } from "@/utils/institutionUtils";

// Import session context
let sessionContext = null;
try {
  sessionContext = require("@/context/session-context");
} catch (error) {
  console.log("Session context not available");
}

const AuthContext = createContext();

const getRedirectRoute = (user) => {
  if (!user) return "/sign-in";
  return getDashboardRoute(user);
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpEmail, setOtpEmail] = useState("");
  const router = useRouter();
  
  // Get Zustand store methods
  const { accessToken, setAccessToken, setUser: setAuthUser, logout: logoutStore, isAuthenticated } = useAuthStore();

  // Enhanced role management
  const userRoles = useMemo(() => {
    if (!user) return [];
    
    const roles = [];
    
    // Extract from userRoles
    if (user.userRoles && Array.isArray(user.userRoles)) {
      user.userRoles.forEach(userRole => {
        if (userRole.role && userRole.role.name) {
          roles.push({
            id: userRole.roleId,
            name: userRole.role.name,
            scope: userRole.role.roleScope || 'tenant',
            isDefault: userRole.isDefault,
            type: 'tenant'
          });
        }
      });
    }
    
    // Extract from userDepartmentRoles
    if (user.userDepartmentRoles && Array.isArray(user.userDepartmentRoles)) {
      user.userDepartmentRoles.forEach(userDeptRole => {
        if (userDeptRole.role && userDeptRole.role.name) {
          roles.push({
            id: userDeptRole.roleId,
            name: userDeptRole.role.name,
            scope: userDeptRole.role.roleScope || 'department',
            isDefault: userDeptRole.isDefault,
            type: 'department',
            departmentId: userDeptRole.departmentId,
            department: userDeptRole.department
          });
        }
      });
    }
    
    return roles;
  }, [user]);

  // Get default role for routing
  const defaultRole = useMemo(() => {
    return userRoles.find(role => role.isDefault) || userRoles[0] || null;
  }, [userRoles]);

  // Get primary department
  const primaryDepartment = useMemo(() => {
    if (!user) return null;
    
    const primaryDeptRole = user.userDepartmentRoles?.find(udr => udr.isPrimaryDepartment);
    return primaryDeptRole?.department || null;
  }, [user]);

  // Role checking methods
  const hasRole = (roleName) => {
    return userRoles.some(role => role.name.toUpperCase() === roleName.toUpperCase());
  };

  const hasAnyRole = (roleNames) => {
    return roleNames.some(roleName => hasRole(roleName));
  };

  const hasAllRoles = (roleNames) => {
    return roleNames.every(roleName => hasRole(roleName));
  };

  const isSuperAdmin = () => hasRole('SUPER_ADMIN');
  const isSystemAdmin = () => hasRole('SYSTEM_ADMIN');
  const isPrincipal = () => hasRole('PRINCIPAL');
  const isMR = () => hasRole('MR');
  const isHOD = () => hasRole('HOD');
  const isHODAuditor = () => hasRole('HOD_AUDITOR');
  const isAuditor = () => hasRole('AUDITOR');
  const isStaff = () => hasRole('STAFF');

  const checkUserLoggedIn = async () => {
    try {
      console.log('Auth check - accessToken from Zustand:', accessToken);
      
      // Use token from Zustand store
      if (!accessToken) {
        console.log('Auth check - no access token found');
        setLoading(false);
        return;
      }

      console.log('Auth check - calling getMeApi with token:', accessToken.substring(0, 20) + '...');
      const response = await getMeApi();
      console.log('Auth check - getMeApi response:', response);
      
      if (response.data) {
        // Process user data with enhanced role management
        const userObj = {
          ...response.data,
          // Don't include permissions here - they'll be handled by PermissionContext
          userRoles: response.data.userRoles || [],
          userDepartmentRoles: response.data.userDepartmentRoles || [],
        };
        console.log('Auth check - processed user object:', userObj);
        setUser(userObj);
        setAuthUser(userObj);
      }
    } catch (error) {
      console.error("Auth check failed:", error);
      toast.error(error.response?.data?.error?.message || "Failed to verify session");
      logoutStore();
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      console.log('Login attempt for:', email);
      const response = await loginApi(email, password);
      console.log('Login response:', response);
      if (response.data.requiresVerification) {
        setOtpEmail(email);
        setShowOtpModal(true);
        toast.info("Please verify your email with the OTP sent.");
        return;
      }
      const { accessToken: token, user: userData, sessionInfo } = response.data;
      
      // Process user data with enhanced role management
      const userObj = {
        ...userData,
        userRoles: userData.userRoles || [],
        userDepartmentRoles: userData.userDepartmentRoles || [],
      };
      
      // Debug logs for routing
      console.log("[DEBUG] Routing with user object:", userObj);
      console.log("[DEBUG] User roles:", userRoles);
      console.log("[DEBUG] Default role:", defaultRole);
      console.log("[DEBUG] Dashboard route:", getRedirectRoute(userObj));
      
      setAccessToken(token);
      setUser(userObj);
      setAuthUser(userObj);
      
      // Set session cookie if sessionInfo is provided
      if (sessionInfo && sessionInfo.sessionId) {
        setCookie('sessionId', sessionInfo.sessionId, {
          maxAge: 60 * 60 * 24 * 7, // 7 days
          path: '/',
        });
      }
      
      // Redirect based on default role
      const redirectRoute = getRedirectRoute(userObj);
      console.log("[DEBUG] Redirecting to:", redirectRoute);
      router.push(redirectRoute);
      
    } catch (error) {
      console.error("Login failed:", error);
      toast.error(error.response?.data?.error?.message || "Login failed");
      throw error;
    }
  };

  const logout = async () => {
    setLoading(true);
    try {
      await logoutApi();
    } catch (error) {
      // Log the error but proceed with client-side logout regardless
      console.error("Logout API call failed, proceeding with client-side logout:", error);
    } finally {
      router.replace("/sign-in");
      setTimeout(() => {
        logoutStore();
        setUser(null); // Clear local context user
        deleteCookie("accessToken");
        
        // Clear other stores on logout
        try {
          // Dynamically import and clear MR dashboard store
          import("@/store/mrDashboardStore").then(({ useMRDashboardStore }) => {
            useMRDashboardStore.getState().clearData();
          });
        } catch (error) {
          console.log('MR dashboard store not available for cleanup');
        }
        
        try {
          // Dynamically import and clear audit store
          import("@/store/auditStore").then(({ useAuditStore }) => {
            useAuditStore.getState().clearOverviewData();
          });
        } catch (error) {
          console.log('Audit store not available for cleanup');
        }
        
        setLoading(false);
      }, 100);
    }
  };

  const handleOtpVerified = () => {
    setShowOtpModal(false);
    setOtpEmail("");
    toast.success("Email verified! Please log in.");
  };

  const handleOtpClose = () => {
    setShowOtpModal(false);
    setOtpEmail("");
  };

  // On mount or token change, only fetch /me if we have a token but no user context
  useEffect(() => {
    console.log('[AuthContext] accessToken:', accessToken, 'loading:', loading);
    // Skip auth check on auth-related pages
    const authPages = ["/sign-in", "/login", "/signup"];
    if (!authPages.includes(window.location.pathname)) {
      if (accessToken && !user) {
        checkUserLoggedIn(); // Only fetch /me if we have a token but no user context
      } else {
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, [accessToken, loading]);

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      login, 
      logout, 
      checkUserLoggedIn, 
      setUser, 
      token: accessToken,
      isAuthenticated,
      userRoles,
      defaultRole,
      primaryDepartment,
      hasRole,
      hasAnyRole,
      hasAllRoles,
      isSuperAdmin,
      isSystemAdmin,
      isPrincipal,
      isMR,
      isHOD,
      isHODAuditor,
      isAuditor,
      isStaff
    }}>
      {children}
      {showOtpModal && (
        <OtpVerificationModal
          email={otpEmail}
          onVerified={handleOtpVerified}
          onClose={handleOtpClose}
          verifyOtpApi={verifyOtpApi}
          resendOtpApi={resendOtpApi}
        />
      )}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};