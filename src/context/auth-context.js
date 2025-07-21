"use client";
import React, { createContext, useState, useEffect, useContext } from "react";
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
        // Always use all roles as objects and include primaryRole/primaryDepartment
        const userObj = {
          ...response.data,
          // Ensure roles are properly set from userRoles if roles is empty
          roles: response.data.roles || response.data.userRoles || [],
          userRoles: response.data.userRoles || response.data.roles || [],
          primaryRole: response.data.primaryRole || null,
          primaryDepartment: response.data.primaryDepartment || null,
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
      // Always use all roles as objects and include primaryRole/primaryDepartment
      const userObj = {
        ...userData,
        // Ensure roles are properly set from userRoles if roles is empty
        roles: userData.roles || userData.userRoles || [],
        userRoles: userData.userRoles || userData.roles || [],
        primaryRole: userData.primaryRole || null,
        primaryDepartment: userData.primaryDepartment || null,
      };
      // Debug logs for routing
      console.log("[DEBUG] Routing with user object:", userObj);
      console.log("[DEBUG] Default role:", userObj.defaultRole);
      console.log("[DEBUG] Dashboard route:", getRedirectRoute(userObj));
      console.log('Login successful - token:', token.substring(0, 20) + '...', 'role:', userObj.primaryRole);
      setAccessToken(token);
      setAuthUser(userObj);
      setCookie("accessToken", token, { httpOnly: false, secure: true, sameSite: "strict" });
      setUser(userObj); // <-- Set user context directly from login response
      if (sessionInfo) {
        console.log('Session info:', sessionInfo);
        if (sessionInfo.currentSessions >= sessionInfo.maxSessions) {
          toast.warning(`You have ${sessionInfo.currentSessions} active sessions (max: ${sessionInfo.maxSessions}). Consider logging out from other devices.`);
        }
      }
      // Use primaryRole for routing
      router.push(getRedirectRoute(userObj));
    } catch (error) {
      console.error("Login failed:", error);
      const errorMessage = error.response?.data?.error?.message || error.message || "Login failed. Please check your credentials.";
      toast.error(errorMessage);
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
      isAuthenticated 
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