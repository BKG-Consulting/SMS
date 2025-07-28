export async function fetchAuditsDashboard(token: string) {
  const res = await fetch("https://dualdauth.onrender.com/api/dashboard/mr", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to fetch audits dashboard");
  return res.json();
}

export async function getOverviewData(token: string) {
  try {
    const res = await fetch("https://dualdauth.onrender.com/api/dashboard/mr", {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    // Defensive: check for a successful response
    if (!res.ok) {
      const text = await res.text();
      // Only log as warning for 403 errors since this is expected for non-MR users
      if (res.status === 403) {
        console.warn(`User doesn't have MR permissions - using default dashboard data`);
      } else {
        console.error(`Failed to fetch MR dashboard data: ${res.status} ${text.slice(0, 200)}`);
      }
      // Return default values instead of throwing
      return {
        totalAuditPrograms: { value: 0, growthRate: 0 },
        activeAuditPrograms: { value: 0, growthRate: 0 },
        totalAudits: { value: 0, growthRate: 0 },
        completedAudits: { value: 0, growthRate: 0 },
        pendingAudits: { value: 0, growthRate: 0 },
        totalDocuments: { value: 0, growthRate: 0 },
        documentsUnderReview: { value: 0, growthRate: 0 },
        changeRequests: { value: 0, growthRate: 0 },
        pendingChangeRequests: { value: 0, growthRate: 0 },
      };
    }

    const data = await res.json();
    
    if (!data.success || !data.data) {
      console.error('Invalid response format from MR dashboard API');
      return {
        totalAuditPrograms: { value: 0, growthRate: 0 },
        activeAuditPrograms: { value: 0, growthRate: 0 },
        totalAudits: { value: 0, growthRate: 0 },
        completedAudits: { value: 0, growthRate: 0 },
        pendingAudits: { value: 0, growthRate: 0 },
        totalDocuments: { value: 0, growthRate: 0 },
        documentsUnderReview: { value: 0, growthRate: 0 },
        changeRequests: { value: 0, growthRate: 0 },
        pendingChangeRequests: { value: 0, growthRate: 0 },
      };
    }

    const dashboardData = data.data;

    // Return MR-specific metrics with proper structure
    return {
      totalAuditPrograms: { value: dashboardData.totalAuditPrograms || 0, growthRate: 0 },
      activeAuditPrograms: { value: dashboardData.activeAuditPrograms || 0, growthRate: 0 },
      totalAudits: { value: dashboardData.totalAudits || 0, growthRate: 0 },
      completedAudits: { value: dashboardData.completedAudits || 0, growthRate: 0 },
      pendingAudits: { value: dashboardData.pendingAudits || 0, growthRate: 0 },
      totalDocuments: { value: dashboardData.totalDocuments || 0, growthRate: 0 },
      documentsUnderReview: { value: dashboardData.documentsUnderReview || 0, growthRate: 0 },
      changeRequests: { value: dashboardData.changeRequests || 0, growthRate: 0 },
      pendingChangeRequests: { value: dashboardData.pendingChangeRequests || 0, growthRate: 0 },
    };
  } catch (error) {
    console.error('Error fetching MR dashboard data:', error);
    // Return default values on error
    return {
      totalAuditPrograms: { value: 0, growthRate: 0 },
      activeAuditPrograms: { value: 0, growthRate: 0 },
      totalAudits: { value: 0, growthRate: 0 },
      completedAudits: { value: 0, growthRate: 0 },
      pendingAudits: { value: 0, growthRate: 0 },
      totalDocuments: { value: 0, growthRate: 0 },
      documentsUnderReview: { value: 0, growthRate: 0 },
      changeRequests: { value: 0, growthRate: 0 },
      pendingChangeRequests: { value: 0, growthRate: 0 },
    };
  }
}

export async function fetchAuditProgram(programId: string, token: string) {
  const res = await fetch(`https://dualdauth.onrender.com/api/audit-programs/${programId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to fetch audit program");
  return res.json();
}

export async function getAuditProgramDetails(programId: string, token: string) {
  const res = await fetch(`https://dualdauth.onrender.com/api/audit-programs/${programId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to fetch audit program details");
  const data = await res.json();
  return { program: data.auditProgram };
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