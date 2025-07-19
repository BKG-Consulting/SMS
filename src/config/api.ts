// API Configuration
export const API_CONFIG = {
  // Base URL for the auth service (includes /api)
  BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL || "https://dualdauth.onrender.com/api",
  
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
  // Remove leading /api if endpoint starts with it, since BASE_URL already includes /api
  const cleanEndpoint = endpoint.startsWith('/api/') ? endpoint.substring(4) : endpoint;
  return `${API_CONFIG.BASE_URL}${cleanEndpoint}`;
};

// Helper function to get full endpoint URL
export const getEndpointUrl = (endpoint: keyof typeof API_CONFIG.ENDPOINTS): string => {
  return buildApiUrl(API_CONFIG.ENDPOINTS[endpoint]);
}; 