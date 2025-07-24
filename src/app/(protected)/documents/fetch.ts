export async function getOverviewData(token: string) {
  const res = await fetch("https://dualdauth.onrender.com/api/documents", {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  // Defensive: check for a successful response
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to fetch documents: ${res.status} ${text.slice(0, 200)}`);
  }

  // Defensive: fallback to empty array if documents is missing
  const data = await res.json();
  const documents = Array.isArray(data.documents) ? data.documents : [];

  const total = documents.length;
  const pending = documents.filter((d: any) => d.status === "UNDER_REVIEW").length;
  const approved = documents.filter((d: any) => d.status === "APPROVED").length;
  const obsolete = documents.filter((d: any) => d.status === "OBSOLETE").length;

  // TODO: Calculate real growth rates if you have historical data
  return {
    total: { value: total, growthRate: 0 },
    pending: { value: pending, growthRate: 0 },
    approved: { value: approved, growthRate: 0 },
    obsolete: { value: obsolete, growthRate: 0 },
  };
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

export async function fetchDocuments(token: string) {
  const res = await fetch("https://dualdauth.onrender.com/api/documents", {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to fetch documents");
  const data = await res.json();
  return data.documents;
}