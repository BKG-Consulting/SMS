import { SidebarNavSection } from "@/types/sidebar";
import * as Icons from "../icons";

export const NAV_DATA: SidebarNavSection[] = [
  {
    label: "MAIN MENU",
    items: [
      {
        title: "Dashboard",
        icon: Icons.HomeIcon,
        roles: ["SUPER_ADMIN", "SYSTEM_ADMIN", "USER", "MR", "Principal"],
        items: [
          {
            title: "Analytics",
            url: "", // Will be set dynamically in the sidebar component based on user role
            roles: ["SUPER_ADMIN", "SYSTEM_ADMIN", "MR", "USER", "Principal", "AUDITOR"],
          },
        ],
      },
      {
        title: "Audit",
        icon: Icons.PieChart,
        roles: ["SYSTEM_ADMIN", "MR", "Principal", "AUDITOR"],
        items: [
          {
            title: "Audit Programs",
            url: "/audits",
            roles: ["SYSTEM_ADMIN", "MR", "Principal", "AUDITOR"],
          },
          {
            title: "Planning Meetings",
            url: "/auditors/planning-meetings",
            roles: ["AUDITOR"],
          },
        ],
      },
      {
        title: "Document",
        icon: Icons.Folder,
        roles: ["SYSTEM_ADMIN", "MR", "Principal", "AUDITOR"],
        items: [
          {
            title: "Document",
            url: "/documents",
            roles: ["SYSTEM_ADMIN", "MR", "Principal", "AUDITOR"],
          },
        ],
      },
 
      {
        title: "Feedback",
        icon: Icons.Message,
        roles: ["SYSTEM_ADMIN", "MR", "Principal"],
        items: [
          {
            title: "Feedback",
            url: "/feedback",
            roles: ["SYSTEM_ADMIN", "MR", "Principal"],
          },
        ],
      },
      {
        title: "Risk Management",
        icon: Icons.Shield,
        roles: ["SYSTEM_ADMIN", "MR", "Principal"],
        items: [
          {
            title: "Risk Management",
            url: "/risk-management",
            roles: ["SYSTEM_ADMIN", "MR", "Principal"],
          },
        ],
      },

      {
        title: "Reports",
        icon: Icons.BarChart,
        roles: ["SYSTEM_ADMIN", "MR", "Principal", "AUDITOR"],
        items: [
          {
            title: "Reports",
            url: "/reports",
            roles: ["SYSTEM_ADMIN", "MR", "Principal", "AUDITOR"],
          },
        ],
      },
      {
        title: "Help",
        icon: Icons.HelpCircle,
        roles: ["SYSTEM_ADMIN", "MR", "Principal"],
        items: [
          {
            title: "Help",
            url: "/help",
            roles: ["SYSTEM_ADMIN", "MR", "Principal"],
          },
        ],
      },
      {
        title: "Calendar",
        icon: Icons.Calendar,
        url: "/calendar",
        roles: ["SUPER_ADMIN","SYSTEM_ADMIN", "USER", "MR", "Principal"],
        items: [],
      },
      {
        title: "Profile",
        icon: Icons.User,
        url: "/profile",
        roles: ["SYSTEM_ADMIN", "USER", "MR", "Principal"],
        items: [],
      },
      {
        title: "Users",
        icon: Icons.Alphabet,
        url: "/admin/users",
        roles: ["SUPER_ADMIN"],
        items: [],
      },
      {
        title: "Institutions",
        icon: Icons.Table,
        url: "/tables",
        roles: ["SUPER_ADMIN"],
        items: [
          {
            title: "Institution List",
            url: "/tables",
            roles: ["SUPER_ADMIN"],
          },
          {
            title: "Add Institution",
            url: "/tables/add-institution",
            roles: ["SUPER_ADMIN"],
          },
        ],
      },
      {
        title: "Manage Institution",
        icon: Icons.Table, // Or choose a more appropriate icon if you have one
        url: "/manage-institution",
        roles: ["SYSTEM_ADMIN",  "Principal"],
        items: [],
      }
    ],
  },
 
];
