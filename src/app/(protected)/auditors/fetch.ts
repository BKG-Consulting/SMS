const API_BASE_URL = "https://auth-mfby.onrender.com/api";

export async function getAuditorDashboardData(token: string) {
  try {
    const res = await fetch(`${API_BASE_URL}/dashboard/auditor`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (!res.ok) {
      const text = await res.text();
      console.error(`Failed to fetch auditor dashboard data: ${res.status} ${text.slice(0, 200)}`);
      return getDefaultAuditorData();
    }

    const data = await res.json();
    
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
    const res = await fetch(`${API_BASE_URL}/dashboard/auditor/assignments`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (!res.ok) throw new Error("Failed to fetch auditor assignments");
    const data = await res.json();
    return data.data || [];
  } catch (error) {
    console.error('Error fetching auditor assignments:', error);
    return [];
  }
}

export async function getAuditorFindings(token: string) {
  try {
    const res = await fetch(`${API_BASE_URL}/dashboard/auditor/findings`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (!res.ok) throw new Error("Failed to fetch auditor findings");
    const data = await res.json();
    return data.data || [];
  } catch (error) {
    console.error('Error fetching auditor findings:', error);
    return [];
  }
}

export async function getAuditorCorrectiveActions(token: string) {
  try {
    const res = await fetch(`${API_BASE_URL}/dashboard/auditor/corrective-actions`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (!res.ok) throw new Error("Failed to fetch auditor corrective actions");
    const data = await res.json();
    return data.data || [];
  } catch (error) {
    console.error('Error fetching auditor corrective actions:', error);
    return [];
  }
}

export async function getAuditorChecklists(token: string) {
  try {
    const res = await fetch(`${API_BASE_URL}/dashboard/auditor/checklists`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (!res.ok) throw new Error("Failed to fetch auditor checklists");
    const data = await res.json();
    return data.data || [];
  } catch (error) {
    console.error('Error fetching auditor checklists:', error);
    return [];
  }
}

export async function getAuditorPlanningMeetings(token: string) {
  try {
    const response = await fetch(`${API_BASE_URL}/auditor/planning-meetings`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch planning meetings');
    }

    const data = await response.json();
    return data.meetings || [];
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