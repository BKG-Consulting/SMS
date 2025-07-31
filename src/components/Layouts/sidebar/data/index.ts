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
        roles: ["SUPER_ADMIN", "SYSTEM_ADMIN", "HOD", "MR", "Principal", "AUDITOR", "HOD AUDITOR"],
        items: [],
      },
      {
        title: "Audit",
        icon: Icons.PieChart,
        roles: ["SYSTEM_ADMIN", "MR", "Principal", "AUDITOR", "HOD", "HOD AUDITOR"],
        url: "/audits",
        items: [],
      },
      {
        title: "Documents",
        icon: Icons.Folder,
        roles: ["SYSTEM_ADMIN", "MR", "Principal", "AUDITOR", "HOD", "HOD AUDITOR"],
        url: "/documents",
        items: [
          {
            title: "Document Library",
            url: "/documents",
            roles: ["SYSTEM_ADMIN", "MR", "Principal", "AUDITOR", "HOD", "HOD AUDITOR"],
          },
          {
            title: "Upload Document",
            url: "/documents/upload",
            roles: ["MR"],
          },
          {
            title: "Change Requests",
            url: "/change-requests",
            roles: ["SYSTEM_ADMIN", "MR", "Principal", "AUDITOR", "HOD", "HOD AUDITOR"],
          },
          {
            title: "Pending Approvals",
            url: "/documents/pending",
            roles: ["MR", "Principal", "HOD"],
          },
          {
            title: "Document Templates",
            url: "/documents/templates",
            roles: ["MR"],
          },
          {
            title: "Document Analytics",
            url: "/documents/analytics",
            roles: ["MR", "Principal"],
          },
        ],
      },
 
      {
        title: "Feedback",
        icon: Icons.Message,
        roles: ["SYSTEM_ADMIN", "MR", "Principal", "HOD", "HOD AUDITOR"],
        url: "/feedback",
        items: [],
      },
      {
        title: "Risk",
        icon: Icons.Shield,
        roles: ["SYSTEM_ADMIN", "MR", "Principal", "HOD", "HOD AUDITOR"],
        items: [
          {
            title: "Risk Management",
            url: "/risk-management",
            roles: ["SYSTEM_ADMIN", "MR", "Principal", "HOD", "HOD AUDITOR"],
          },
        ],
      },
      {
        title: "Profile",
        icon: Icons.User,
        url: "/profile",
        roles: ["SYSTEM_ADMIN", "HOD", "MR", "Principal", "HOD AUDITOR"],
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
        title: "Institution",
        icon: Icons.Table, // Or choose a more appropriate icon if you have one
        url: "/manage-institution",
        roles: ["SYSTEM_ADMIN",  "Principal", "HOD"],
        items: [],
      }
    ],
  },
 
];
