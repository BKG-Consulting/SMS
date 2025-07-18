const API_BASE_URL = "https://dualdauth.onrender.com/api";

// Request deduplication cache
const pendingRequests = new Map<string, Promise<any>>();

// Retry configuration
const RETRY_CONFIG = {
  maxRetries: 3,
  baseDelay: 1000,
  maxDelay: 10000,
};

// Helper to generate request key for deduplication
const getRequestKey = (url: string, options: RequestInit) => {
  return `${url}_${JSON.stringify(options)}`;
};

// Helper to calculate exponential backoff delay
const calculateDelay = (attempt: number) => {
  const delay = RETRY_CONFIG.baseDelay * Math.pow(2, attempt);
  return Math.min(delay, RETRY_CONFIG.maxDelay);
};

// Enhanced fetch with retry logic
async function fetchWithRetry(url: string, options: RequestInit, retryCount = 0): Promise<Response> {
  try {
    const response = await fetch(url, options);
    
    // If successful, return immediately
    if (response.ok) {
      return response;
    }
    
    // If we've exhausted retries, throw the error
    if (retryCount >= RETRY_CONFIG.maxRetries) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    // Don't retry on client errors (4xx) except for 429 (rate limit)
    if (response.status >= 400 && response.status < 500 && response.status !== 429) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    // Wait before retrying
    await new Promise(resolve => setTimeout(resolve, calculateDelay(retryCount)));
    
    // Retry the request
    return fetchWithRetry(url, options, retryCount + 1);
  } catch (error) {
    // If we've exhausted retries, throw the error
    if (retryCount >= RETRY_CONFIG.maxRetries) {
      throw error;
    }
    
    // Wait before retrying network errors
    await new Promise(resolve => setTimeout(resolve, calculateDelay(retryCount)));
    
    // Retry the request
    return fetchWithRetry(url, options, retryCount + 1);
  }
}

// Generic fetch wrapper with deduplication
async function fetchWithDeduplication(url: string, options: RequestInit): Promise<any> {
  const requestKey = getRequestKey(url, options);
  
  // If there's already a pending request for this key, return it
  if (pendingRequests.has(requestKey)) {
    return pendingRequests.get(requestKey);
  }
  
  // Create new request promise
  const requestPromise = fetchWithRetry(url, options)
    .then(async (response) => {
      const text = await response.text();
      
      // Try to parse as JSON, fallback to text
      let data;
      try {
        data = JSON.parse(text);
      } catch {
        throw new Error(`Invalid JSON response: ${text.slice(0, 200)}`);
      }
      
      if (!data.success && data.message) {
        throw new Error(data.message);
      }
      
      return data;
    })
    .finally(() => {
      // Clean up the pending request
      pendingRequests.delete(requestKey);
    });
  
  // Store the pending request
  pendingRequests.set(requestKey, requestPromise);
  
  return requestPromise;
}

export async function getAuditorDashboardData(token: string) {
  try {
    const data = await fetchWithDeduplication(`${API_BASE_URL}/dashboard/auditor`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (!data.success || !data.data) {
      console.error('Invalid response format from auditor dashboard API');
      return getDefaultAuditorData();
    }

    return data.data;
  } catch (error) {
    console.error('Error fetching auditor dashboard data:', error);
    return getDefaultAuditorData();
  }
}

export async function getAuditorAssignments(token: string) {
  try {
    const data = await fetchWithDeduplication(`${API_BASE_URL}/dashboard/auditor/assignments`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    return data.data || [];
  } catch (error) {
    console.error('Error fetching auditor assignments:', error);
    return [];
  }
}

export async function getAuditorFindings(token: string) {
  try {
    const data = await fetchWithDeduplication(`${API_BASE_URL}/dashboard/auditor/findings`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    return data.data || [];
  } catch (error) {
    console.error('Error fetching auditor findings:', error);
    return [];
  }
}

export async function getAuditorCorrectiveActions(token: string) {
  try {
    const data = await fetchWithDeduplication(`${API_BASE_URL}/dashboard/auditor/corrective-actions`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    return data.data || [];
  } catch (error) {
    console.error('Error fetching auditor corrective actions:', error);
    return [];
  }
}

export async function getAuditorChecklists(token: string) {
  try {
    const data = await fetchWithDeduplication(`${API_BASE_URL}/dashboard/auditor/checklists`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    return data.data || [];
  } catch (error) {
    console.error('Error fetching auditor checklists:', error);
    return [];
  }
}

export async function getAuditorPlanningMeetings(token: string) {
  try {
    // Fetch all meetings for the user from the dashboard endpoint
    const data = await fetchWithDeduplication(`${API_BASE_URL}/dashboard/auditor`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
    });
    // Return all planning meetings (of any type)
    return data.data?.planningMeetings || [];
  } catch (error) {
    console.error('Error fetching planning meetings:', error);
    throw error;
  }
}

// Helper function to provide default data structure
function getDefaultAuditorData() {
  return {
    // Overview metrics
    totalAssignments: { value: 0, growthRate: 0 },
    activeAssignments: { value: 0, growthRate: 0 },
    totalFindings: { value: 0, growthRate: 0 },
    openFindings: { value: 0, growthRate: 0 },
    criticalFindings: { value: 0, growthRate: 0 },
    totalCorrectiveActions: { value: 0, growthRate: 0 },
    openActions: { value: 0, growthRate: 0 },
    overdueActions: { value: 0, growthRate: 0 },
    totalChecklists: { value: 0, growthRate: 0 },
    completedChecklists: { value: 0, growthRate: 0 },
    upcomingMeetings: { value: 0, growthRate: 0 },
    unreadNotifications: { value: 0, growthRate: 0 },

    // Detailed data
    auditAssignments: [],
    planningMeetings: [],
    auditPlans: [],
    findings: [],
    correctiveActions: [],
    checklists: [],
    notifications: []
  };
}

// Legacy function for backward compatibility
export async function getOverviewData(token: string) {
  return getAuditorDashboardData(token);
}

export async function getChatsData() {
  // Fake delay
  await new Promise((resolve) => setTimeout(resolve, 1000));

  return [
    {
      name: "Jacob Jones",
      profile: "/images/user/user-01.png",
      isActive: true,
      lastMessage: {
        content: "See you tomorrow at the meeting!",
        type: "text",
        timestamp: "2024-12-19T14:30:00Z",
        isRead: false,
      },
      unreadCount: 3,
    },
    {
      name: "Wilium Smith",
      profile: "/images/user/user-03.png",
      isActive: true,
      lastMessage: {
        content: "Thanks for the update",
        type: "text",
        timestamp: "2024-12-19T10:15:00Z",
        isRead: true,
      },
      unreadCount: 0,
    },
    {
      name: "Johurul Haque",
      profile: "/images/user/user-04.png",
      isActive: false,
      lastMessage: {
        content: "What's up?",
        type: "text",
        timestamp: "2024-12-19T10:15:00Z",
        isRead: true,
      },
      unreadCount: 0,
    },
    {
      name: "M. Chowdhury",
      profile: "/images/user/user-05.png",
      isActive: false,
      lastMessage: {
        content: "Where are you now?",
        type: "text",
        timestamp: "2024-12-19T10:15:00Z",
        isRead: true,
      },
      unreadCount: 2,
    },
    {
      name: "Akagami",
      profile: "/images/user/user-07.png",
      isActive: false,
      lastMessage: {
        content: "Hey, how are you?",
        type: "text",
        timestamp: "2024-12-19T10:15:00Z",
        isRead: true,
      },
      unreadCount: 0,
    },
  ];
}

export async function fetchAuditorsDashboard(token: string) {
  return getAuditorDashboardData(token);
}