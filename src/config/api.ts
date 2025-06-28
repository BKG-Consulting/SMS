// API Configuration
export const API_CONFIG = {
  // Base URL for the auth service
  BASE_URL: process.env.NEXT_PUBLIC_API_URL || "https://auth-mfby.onrender.com/api",
  
  // Timeout for API requests (in milliseconds)
  TIMEOUT: 10000,
  
  // Retry configuration
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000,
  
  // Dashboard endpoints
  ENDPOINTS: {
    DASHBOARD_METRICS: "/dashboard/metrics",
    TENANT_DETAILS: "/dashboard/tenants",
    TENANTS_WITH_STATS: "/tenants/with-stats",
    TENANT_ANALYTICS: "/tenants",
    ALL_TENANTS: "/tenants",
  },
} as const;

// Helper function to build API URLs
export const buildApiUrl = (endpoint: string): string => {
  return `${API_CONFIG.BASE_URL}${endpoint}`;
};

// Helper function to get full endpoint URL
export const getEndpointUrl = (endpoint: keyof typeof API_CONFIG.ENDPOINTS): string => {
  return buildApiUrl(API_CONFIG.ENDPOINTS[endpoint]);
}; 