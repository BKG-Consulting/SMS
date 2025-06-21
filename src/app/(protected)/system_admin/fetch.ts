import { dashboardService } from "@/api/dashboardService";

export async function getOverviewData() {
  try {
    const response = await dashboardService.getSystemAdminDashboard();
    const { data } = response;
    
    return {
      totalUsers: {
        value: data.totalUsers,
        growthRate: 0, // We can calculate this later if needed
      },
      activeUsers: {
        value: data.activeUsers,
        growthRate: 0,
      },
      totalDepartments: {
        value: data.totalDepartments,
        growthRate: 0,
      },
      totalCampuses: {
        value: data.totalCampuses,
        growthRate: 0,
      },
    };
  } catch (error) {
    console.error('Error fetching system admin overview data:', error);
    // Fallback to mock data if API fails
    return {
      totalUsers: {
        value: 0,
        growthRate: 0,
      },
      activeUsers: {
        value: 0,
        growthRate: 0,
      },
      totalDepartments: {
        value: 0,
        growthRate: 0,
      },
      totalCampuses: {
        value: 0,
        growthRate: 0,
      },
    };
  }
}

export async function getRecentUsers() {
  try {
    const response = await dashboardService.getSystemAdminDashboard();
    const { data } = response;
    
    return data.recentUsers || [];
  } catch (error) {
    console.error('Error fetching recent users:', error);
    return [];
  }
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