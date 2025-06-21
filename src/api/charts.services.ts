import { api } from './authService';

export async function getDevicesUsedData(
  timeFrame?: "monthly" | "yearly" | (string & {}),
) {
  // Fake delay
  await new Promise((resolve) => setTimeout(resolve, 1000));

  const data = [
    {
      name: "Desktop",
      percentage: 0.65,
      amount: 1625,
    },
    {
      name: "Tablet",
      percentage: 0.1,
      amount: 250,
    },
    {
      name: "Mobile",
      percentage: 0.2,
      amount: 500,
    },
    {
      name: "Unknown",
      percentage: 0.05,
      amount: 125,
    },
  ];

  if (timeFrame === "yearly") {
    data[0].amount = 19500;
    data[1].amount = 3000;
    data[2].amount = 6000;
    data[3].amount = 1500;
  }

  return data;
}

// New real data functions
export async function getPaymentsOverviewData(
  timeFrame?: "monthly" | "yearly" | (string & {}),
) {
  try {
    console.log('=== PAYMENTS OVERVIEW API CALL ===');
    console.log('Fetching real user growth data for timeFrame:', timeFrame);
    console.log('API URL:', `/dashboard/user-growth?timeFrame=${timeFrame || 'monthly'}`);
    
    const response = await api.get(`/dashboard/user-growth?timeFrame=${timeFrame || 'monthly'}`);
    console.log('User growth data response:', response);
    console.log('Response data:', response.data);
    
    // Transform the data to match the expected format
    const { data } = response.data;
    console.log('Transformed data:', {
      received: data.totalUsers || [],
      due: data.activeUsers || []
    });
    
    return {
      received: data.totalUsers || [],
      due: data.activeUsers || []
    };
  } catch (error: any) {
    console.error('=== PAYMENTS OVERVIEW API ERROR ===');
    console.error('Error fetching user growth data:', error);
    console.error('Error response:', error.response);
    console.error('Error message:', error.message);
    // Fallback to placeholder data
    console.log('Falling back to placeholder data');
    return getFallbackPaymentsData(timeFrame);
  }
}

// New system admin chart data functions
export async function getSystemAdminPaymentsOverviewData(
  timeFrame?: "monthly" | "yearly" | (string & {}),
) {
  try {
    console.log('=== SYSTEM ADMIN PAYMENTS OVERVIEW API CALL ===');
    console.log('Fetching system admin user growth data for timeFrame:', timeFrame);
    console.log('API URL:', `/dashboard/system-admin/user-growth?timeFrame=${timeFrame || 'monthly'}`);
    
    const response = await api.get(`/dashboard/system-admin/user-growth?timeFrame=${timeFrame || 'monthly'}`);
    console.log('System admin user growth data response:', response);
    console.log('Response data:', response.data);
    
    // Transform the data to match the expected format
    const { data } = response.data;
    console.log('Transformed data:', {
      received: data.totalUsers || [],
      due: data.activeUsers || []
    });
    
    return {
      received: data.totalUsers || [],
      due: data.activeUsers || []
    };
  } catch (error: any) {
    console.error('=== SYSTEM ADMIN PAYMENTS OVERVIEW API ERROR ===');
    console.error('Error fetching system admin user growth data:', error);
    console.error('Error response:', error.response);
    console.error('Error message:', error.message);
    // Fallback to placeholder data
    console.log('Falling back to placeholder data');
    return getFallbackPaymentsData(timeFrame);
  }
}

export async function getWeeksProfitData(timeFrame?: string) {
  try {
    console.log('=== WEEKS PROFIT API CALL ===');
    console.log('Fetching real tenant activity data for timeFrame:', timeFrame);
    console.log('API URL:', `/dashboard/tenant-activity?timeFrame=${timeFrame || 'this week'}`);
    
    const response = await api.get(`/dashboard/tenant-activity?timeFrame=${timeFrame || 'this week'}`);
    console.log('Tenant activity data response:', response);
    console.log('Response data:', response.data);
    
    // Transform the data to match the expected format
    const { data } = response.data;
    console.log('Transformed data:', {
      sales: data.newTenants || [],
      revenue: data.activeTenants || []
    });
    
    return {
      sales: data.newTenants || [],
      revenue: data.activeTenants || []
    };
  } catch (error: any) {
    console.error('=== WEEKS PROFIT API ERROR ===');
    console.error('Error fetching tenant activity data:', error);
    console.error('Error response:', error.response);
    console.error('Error message:', error.message);
    // Fallback to placeholder data
    console.log('Falling back to placeholder data');
    return getFallbackWeeksProfitData(timeFrame);
  }
}

export async function getSystemAdminWeeksProfitData(timeFrame?: string) {
  try {
    console.log('=== SYSTEM ADMIN WEEKS PROFIT API CALL ===');
    console.log('Fetching system admin department activity data for timeFrame:', timeFrame);
    console.log('API URL:', `/dashboard/system-admin/department-activity?timeFrame=${timeFrame || 'this week'}`);
    
    const response = await api.get(`/dashboard/system-admin/department-activity?timeFrame=${timeFrame || 'this week'}`);
    console.log('System admin department activity data response:', response);
    console.log('Response data:', response.data);
    
    // Transform the data to match the expected format
    const { data } = response.data;
    console.log('Transformed data:', {
      sales: data.departments || [],
      revenue: data.campuses || []
    });
    
    return {
      sales: data.departments || [],
      revenue: data.campuses || []
    };
  } catch (error: any) {
    console.error('=== SYSTEM ADMIN WEEKS PROFIT API ERROR ===');
    console.error('Error fetching system admin department activity data:', error);
    console.error('Error response:', error.response);
    console.error('Error message:', error.message);
    // Fallback to placeholder data
    console.log('Falling back to placeholder data');
    return getFallbackWeeksProfitData(timeFrame);
  }
}

// Fallback functions for placeholder data
function getFallbackPaymentsData(timeFrame?: "monthly" | "yearly" | (string & {})) {
  console.log('Using fallback payments data for timeFrame:', timeFrame);
  
  if (timeFrame === "yearly") {
    return {
      received: [
        { x: 2020, y: 450 },
        { x: 2021, y: 620 },
        { x: 2022, y: 780 },
        { x: 2023, y: 920 },
        { x: 2024, y: 1080 },
      ],
      due: [
        { x: 2020, y: 1480 },
        { x: 2021, y: 1720 },
        { x: 2022, y: 1950 },
        { x: 2023, y: 2300 },
        { x: 2024, y: 1200 },
      ],
    };
  }

  return {
    received: [
      { x: "Jan", y: 0 },
      { x: "Feb", y: 20 },
      { x: "Mar", y: 35 },
      { x: "Apr", y: 45 },
      { x: "May", y: 35 },
      { x: "Jun", y: 55 },
      { x: "Jul", y: 65 },
      { x: "Aug", y: 50 },
      { x: "Sep", y: 65 },
      { x: "Oct", y: 75 },
      { x: "Nov", y: 60 },
      { x: "Dec", y: 75 },
    ],
    due: [
      { x: "Jan", y: 15 },
      { x: "Feb", y: 9 },
      { x: "Mar", y: 17 },
      { x: "Apr", y: 32 },
      { x: "May", y: 25 },
      { x: "Jun", y: 68 },
      { x: "Jul", y: 80 },
      { x: "Aug", y: 68 },
      { x: "Sep", y: 84 },
      { x: "Oct", y: 94 },
      { x: "Nov", y: 74 },
      { x: "Dec", y: 62 },
    ],
  };
}

function getFallbackWeeksProfitData(timeFrame?: string) {
  console.log('Using fallback weeks profit data for timeFrame:', timeFrame);
  
  if (timeFrame === "last week") {
    return {
      sales: [
        { x: "Sat", y: 33 },
        { x: "Sun", y: 44 },
        { x: "Mon", y: 31 },
        { x: "Tue", y: 57 },
        { x: "Wed", y: 12 },
        { x: "Thu", y: 33 },
        { x: "Fri", y: 55 },
      ],
      revenue: [
        { x: "Sat", y: 10 },
        { x: "Sun", y: 20 },
        { x: "Mon", y: 17 },
        { x: "Tue", y: 7 },
        { x: "Wed", y: 10 },
        { x: "Thu", y: 23 },
        { x: "Fri", y: 13 },
      ],
    };
  }

  return {
    sales: [
      { x: "Sat", y: 44 },
      { x: "Sun", y: 55 },
      { x: "Mon", y: 41 },
      { x: "Tue", y: 67 },
      { x: "Wed", y: 22 },
      { x: "Thu", y: 43 },
      { x: "Fri", y: 65 },
    ],
    revenue: [
      { x: "Sat", y: 13 },
      { x: "Sun", y: 23 },
      { x: "Mon", y: 20 },
      { x: "Tue", y: 8 },
      { x: "Wed", y: 13 },
      { x: "Thu", y: 27 },
      { x: "Fri", y: 15 },
    ],
  };
}

export async function getCampaignVisitorsData() {
  // Fake delay
  await new Promise((resolve) => setTimeout(resolve, 1000));

  return {
    total_visitors: 784_000,
    performance: -1.5,
    chart: [
      { x: "S", y: 168 },
      { x: "S", y: 385 },
      { x: "M", y: 201 },
      { x: "T", y: 298 },
      { x: "W", y: 187 },
      { x: "T", y: 195 },
      { x: "F", y: 291 },
    ],
  };
}

export async function getVisitorsAnalyticsData() {
  // Fake delay
  await new Promise((resolve) => setTimeout(resolve, 1000));

  return [
    168, 385, 201, 298, 187, 195, 291, 110, 215, 390, 280, 112, 123, 212, 270,
    190, 310, 115, 90, 380, 112, 223, 292, 170, 290, 110, 115, 290, 380, 312,
  ].map((value, index) => ({ x: index + 1 + "", y: value }));
}

export async function getCostsPerInteractionData() {
  return {
    avg_cost: 560.93,
    growth: 2.5,
    chart: [
      {
        name: "Google Ads",
        data: [
          { x: "Sep", y: 15 },
          { x: "Oct", y: 82 },
          { x: "Nov", y: 131 },
          { x: "Dec", y: 188 },
          { x: "Jan", y: 138 },
          { x: "Feb", y: 185 },
          { x: "Mar", y: 225 },
          { x: "Apr", y: 121 },
          { x: "May", y: 243 },
          { x: "Jun", y: 298 },
          { x: "Jul", y: 297 },
          { x: "Aug", y: 295 },
        ],
      },
      {
        name: "Facebook Ads",
        data: [
          { x: "Sep", y: 75 },
          { x: "Oct", y: 82 },
          { x: "Nov", y: 131 },
          { x: "Dec", y: 188 },
          { x: "Jan", y: 138 },
          { x: "Feb", y: 185 },
          { x: "Mar", y: 225 },
          { x: "Apr", y: 121 },
          { x: "May", y: 243 },
          { x: "Jun", y: 298 },
          { x: "Jul", y: 297 },
          { x: "Aug", y: 295 },
        ],
      },
    ],
  };
}