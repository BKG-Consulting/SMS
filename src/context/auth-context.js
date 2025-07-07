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

// Import session context
let sessionContext = null;
try {
  sessionContext = require("@/context/session-context");
} catch (error) {
  console.log("Session context not available");
}

const AuthContext = createContext();

const roleRoutes = {
  SUPER_ADMIN: "/admin",
  STAFF: "/lecturer/dashboard",
  HOD: "/system_admin",
  ADMIN: "/admin",
  Principal: "/system_admin",
  SYSTEM_ADMIN: "/system_admin",
  TRAINER: "/lecturer/dashboard",
  TRAINEE: "/student/dashboard",
  AUDITOR: "/auditors",
  MR: "/mr",
  default: "/dashboard",
};

const getRedirectRoute = (role) => roleRoutes[role] || roleRoutes.default;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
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
        const primaryRole = response.data.roles?.[0]?.name || "default";
        console.log('Auth check - user authenticated, role:', primaryRole);
        setUser({ ...response.data, primaryRole });
        setAuthUser(response.data);
      }
    } catch (error) {
      console.error("Auth check failed:", error);
      toast.error(error.response?.data?.error?.message || "Failed to verify session");
      logoutStore();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Skip auth check on auth-related pages
    const authPages = ["/sign-in", "/login", "/signup"];
    if (!authPages.includes(window.location.pathname)) {
      checkUserLoggedIn();
    } else {
      setLoading(false);
    }
  }, [accessToken]);

  const login = async (email, password) => {
    setLoading(true);
    try {
      console.log('Login attempt for:', email);
      const response = await loginApi(email, password);
      console.log('Login response:', response);
      
      if (response.data.requiresVerification) {
        setOtpEmail(email);
        setShowOtpModal(true);
        toast.info("Please verify your email with the OTP sent.");
        setLoading(false);
        return;
      }
      
      const { accessToken: token, user: userData, sessionInfo } = response.data;
      const primaryRole = userData.roles?.[0]?.name || "default";
      
      console.log('Login successful - token:', token.substring(0, 20) + '...', 'role:', primaryRole);
      
      // Store in Zustand
      setAccessToken(token);
      setAuthUser(userData);
      
      // Also set cookie for compatibility
      setCookie("accessToken", token, { httpOnly: false, secure: true, sameSite: "strict" });
      
      setUser({ ...userData, primaryRole });
      
      // Show session info if available
      if (sessionInfo) {
        console.log('Session info:', sessionInfo);
        if (sessionInfo.currentSessions >= sessionInfo.maxSessions) {
          toast.warning(`You have ${sessionInfo.currentSessions} active sessions (max: ${sessionInfo.maxSessions}). Consider logging out from other devices.`);
        }
      }
      
      router.push(getRedirectRoute(primaryRole));
      // Only set loading to false after navigation
      // Use a timeout to ensure the navigation has started
      setTimeout(() => setLoading(false), 300);
    } catch (error) {
      console.error("Login failed:", error);
      const errorMessage = error.response?.data?.error?.message || error.message || "Login failed. Please check your credentials.";
      toast.error(errorMessage);
      setLoading(false);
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