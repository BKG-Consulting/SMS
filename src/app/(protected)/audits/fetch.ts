export async function getOverviewData(token: string) {
  const res = await fetch("https://auth-mfby.onrender.com/api/audit-programs", {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to fetch audit programs: ${res.status} ${text.slice(0, 200)}`);
  }

  const data = await res.json();
  const programs = Array.isArray(data.programs) ? data.programs : [];

  const total = programs.length;
  const pending = programs.filter((p: any) => p.status === "UNDER_REVIEW").length;
  const approved = programs.filter((p: any) => p.status === "APPROVED").length;

  // Define 'active' as programs that are currently ongoing (status APPROVED and committedAt in the past)
  // Define 'upcoming' as programs that are APPROVED and committedAt in the future
  // If no committedAt, treat all APPROVED as active
  const now = new Date();
  const active = programs.filter((p: any) => p.status === "APPROVED" && (!p.committedAt || new Date(p.committedAt) <= now)).length;
  const upcoming = programs.filter((p: any) => p.status === "APPROVED" && p.committedAt && new Date(p.committedAt) > now).length;

  return {
    total: { value: total, growthRate: 0 },
    pending: { value: pending, growthRate: 0 },
    approved: { value: approved, growthRate: 0 },
    active: { value: active, growthRate: 0 },
    upcoming: { value: upcoming, growthRate: 0 },
  };
}

export async function getAuditProgramDetails(programId: string, token: string) {
  const res = await fetch(`https://auth-mfby.onrender.com/api/audit-programs/audit-programs/${programId}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to fetch audit program details");
  return res.json();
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