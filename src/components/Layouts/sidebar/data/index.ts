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
        title: "Audit Management",
        icon: Icons.PieChart,
        roles: ["SYSTEM_ADMIN", "MR", "Principal", "AUDITOR", "HOD", "HOD AUDITOR"],
        url: "/audit-management",
        items: [],
      },
      {
        title: "Audit Programs",
        icon: Icons.ClipboardList,
        roles: ["MR", "Principal"],
        url: "/audit-management/audit-programs",
        items: [
          {
            title: "My Programs",
            url: "/audit-management/audit-programs",
            roles: ["MR", "Principal"],
          },
          {
            title: "Create New Program",
            url: "/audit-management/audit-programs/create",
            roles: ["MR"],
          },
          {
            title: "Pending Approvals",
            url: "/audit-management/audit-programs/pending",
            roles: ["Principal"],
          },
          {
            title: "Program Analytics",
            url: "/audit-management/audit-programs/analytics",
            roles: ["MR", "Principal"],
          },
        ],
      },
      {
        title: "Audits",
        icon: Icons.PieChart,
        roles: ["SYSTEM_ADMIN", "MR", "Principal", "AUDITOR", "HOD", "HOD AUDITOR"],
        url: "/audit-management/audits",
        items: [
          {
            title: "All Audits",
            url: "/audit-management/audits",
            roles: ["SYSTEM_ADMIN", "MR", "Principal"],
          },
          {
            title: "My Team Audits",
            url: "/audit-management/audits/my-team",
            roles: ["MR"],
          },
          {
            title: "My Assignments",
            url: "/audit-management/audits/my-assignments",
            roles: ["AUDITOR", "HOD AUDITOR"],
          },
          {
            title: "Team Management",
            url: "/audit-management/audits/team-management",
            roles: ["MR"],
          },
          {
            title: "Audit Plan",
            url: "/audit-management/audits/create-plan",
            roles: ["MR", "AUDITOR", "HOD AUDITOR"],
          },
          {
            title: "Execution",
            url: "/audit-management/audits/execution",
            roles: ["AUDITOR", "HOD AUDITOR"],
          },
          {
            title: "Findings",
            url: "/audit-management/audits/findings",
            roles: ["AUDITOR", "HOD AUDITOR", "HOD"],
          },
          {
            title: "Analysis",
            url: "/audit-management/audits/analysis",
            roles: ["AUDITOR", "HOD AUDITOR"],
          },
          {
            title: "Reports",
            url: "/audit-management/audits/reports",
            roles: ["AUDITOR", "HOD AUDITOR", "MR"],
          },
          {
            title: "Audit Analytics",
            url: "/audit-management/audits/analytics",
            roles: ["MR", "Principal"],
          },
          {
            title: "Checklist",
            url: "/audit-management/audits/checklist",
            roles: ["MR", "AUDITOR", "HOD AUDITOR"],
          },
        ],
      },
      {
        title: "Meetings",
        icon: Icons.Calendar,
        roles: ["SYSTEM_ADMIN", "MR", "Principal", "AUDITOR", "HOD", "HOD AUDITOR"],
        url: "/audit-management/meetings",
        items: [],
      },
      {
        title: "Documents",
        icon: Icons.Folder,
        roles: ["SYSTEM_ADMIN", "MR", "Principal", "AUDITOR", "HOD", "HOD AUDITOR"],
        url: "/documents",
        permissions: ["document:read"], // Permission-based access
        items: [
          {
            title: "Document Library",
            url: "/documents",
            permissions: ["document:read"], // Anyone with read permission can access
          },
          {
            title: "Upload Document",
            url: "/documents/upload",
            permissions: ["document:create"], // Only users with create permission
          },
          {
            title: "Pending Approvals",
            url: "/documents/pending",
            permissions: ["documentApproval:read"], // Only users who can view approvals
          },
        ],
      },
      {
        title: "Change Requests",
        icon: Icons.Message,
        roles: ["SYSTEM_ADMIN", "MR", "Principal", "AUDITOR", "HOD", "HOD AUDITOR"],
        url: "/change-requests",
        permissions: ["documentChangeRequest:read"], // Permission-based access
        items: [
          {
            title: "All Change Requests",
            url: "/change-requests",
            permissions: ["documentChangeRequest:read"],
          },
          {
            title: "Submit New Request",
            url: "/change-request",
            permissions: ["documentChangeRequest:create"],
          },
          {
            title: "My Requests",
            url: "/change-requests?filter=my-requests",
            permissions: ["documentChangeRequest:read"],
          },
          {
            title: "Pending Review",
            url: "/change-requests?filter=pending",
            permissions: ["documentChangeRequest:approve"], // Only users who can approve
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
      },
      {
        title: "Permission Management",
        icon: Icons.Shield,
        url: "/admin/permission-management",
        roles: ["SYSTEM_ADMIN"],
        permissions: ["permission:manage"],
        items: [],
      }
    ],
  },
 
];
