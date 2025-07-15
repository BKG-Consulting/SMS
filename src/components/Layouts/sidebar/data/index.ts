import { SidebarNavSection } from "@/types/sidebar";
import * as Icons from "../icons";

export const NAV_DATA: SidebarNavSection[] = [
  {
    label: "MAIN MENU",
    items: [
      {
        title: "Dashboard",
        icon: Icons.HomeIcon,
        url: "", // Will be set dynamically in the sidebar component based on user role
        roles: ["SUPER_ADMIN", "SYSTEM_ADMIN", "HOD", "MR", "Principal", "AUDITOR"],
        items: [],
      },
      {
        title: "Audit",
        icon: Icons.PieChart,
        roles: ["SYSTEM_ADMIN", "MR", "Principal", "AUDITOR"],
        url: "/audits",
        items: [],
      },
      {
        title: "Document",
        icon: Icons.Folder,
        roles: ["SYSTEM_ADMIN", "MR", "Principal", "AUDITOR", "HOD"],
        url: "/documents",
        items: [],
      },
 
      {
        title: "Feedback",
        icon: Icons.Message,
        roles: ["SYSTEM_ADMIN", "MR", "Principal", "HOD"],
        url: "/feedback",
        items: [],
      },
      {
        title: "Risk Management",
        icon: Icons.Shield,
        roles: ["SYSTEM_ADMIN", "MR", "Principal", "HOD"],
        items: [
          {
            title: "Risk Management",
            url: "/risk-management",
            roles: ["SYSTEM_ADMIN", "MR", "Principal", "HOD"],
          },
        ],
      },
      {
        title: "Profile",
        icon: Icons.User,
        url: "/profile",
        roles: ["SYSTEM_ADMIN", "HOD", "MR", "Principal"],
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
        roles: ["SYSTEM_ADMIN",  "Principal", "HOD"],
        items: [],
      }
    ],
  },
 
];
