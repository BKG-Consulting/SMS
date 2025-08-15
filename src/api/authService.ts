import axios from "axios";
import { useAuthStore } from "@/store/authStore";

const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api";
console.log('🔧 API Base URL Configuration:');
console.log('  - NEXT_PUBLIC_API_BASE_URL:', process.env.NEXT_PUBLIC_API_BASE_URL);
console.log('  - Final baseURL:', baseURL);
console.log('  - Environment:', process.env.NODE_ENV);

// Separate API instance for login/logout without interceptors
export const authApi = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

export const api = axios.create({
  baseURL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    // Get token from Zustand store
    const accessToken = useAuthStore.getState().accessToken;
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
      console.log('API Request - Adding Authorization header:', accessToken.substring(0, 20) + '...');
    } else {
      console.log('API Request - No access token found');
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    console.log('API Response Error:', error.response?.status, error.response?.data);
    
    // Only attempt token refresh if we have an existing token and it's a 401 error
    if (error.response?.status === 401 && !originalRequest._retry) {
      const currentToken = useAuthStore.getState().accessToken;
      
      // Don't attempt refresh if we don't have a token to begin with
      if (!currentToken) {
        console.log('API - No token to refresh, skipping refresh attempt');
        return Promise.reject(error);
      }
      
      originalRequest._retry = true;
      console.log('API - Attempting token refresh...');
      try {
        const response = await authApi.post("/auth/refresh-token", {}, { withCredentials: true });
        console.log('API - Token refresh successful:', response.data);
        const { accessToken } = response.data;
        
        // Update Zustand store
        useAuthStore.getState().setAccessToken(accessToken);
        
        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError: any) {
        console.error('API - Token refresh failed:', refreshError.response?.data);
        // Clear auth state on refresh failure
        useAuthStore.getState().logout();
        
        // Redirect to login if in browser
        if (typeof window !== 'undefined' && window.location.pathname !== "/sign-in") {
          window.location.href = "/sign-in";
        }
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

export const loginApi = async (email: string, password: string) => {
  console.log('Login API call to:', `${baseURL}/auth/login`);
  return authApi.post("/auth/login", { email, password }, { withCredentials: true });
};

export const logoutApi = async () => {
  console.log('Logout API call to:', `${baseURL}/auth/logout`);
  return authApi.post("/auth/logout", {}, { withCredentials: true });
};

export const getMeApi = async () => {
  console.log('GetMe API call to:', `${baseURL}/users/me`);
  return api.get("/users/me", { withCredentials: true });
};
