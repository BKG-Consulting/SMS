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
        title: "Audit Programs",
        icon: Icons.PieChart,
        roles: ["SYSTEM_ADMIN", "MR", "Principal"],
        url: "/audit-management/audit-programs",
        permissions: ["auditProgram:read"],
        items: [
          {
            title: "All Programs",
            url: "/audit-management/audit-programs",
            permissions: ["auditProgram:read"],
          },
          {
            title: "Create Program",
            url: "/audit-management/audit-programs/create",
            permissions: ["auditProgram:create"],
          },
          {
            title: "Pending Approvals",
            url: "/audit-management/audit-programs/pending",
            permissions: ["auditProgram:approve"],
          },
        ],
      },
      {
        title: "Audits",
        icon: Icons.ClipboardList,
        roles: ["SYSTEM_ADMIN", "MR", "Principal", "AUDITOR", "HOD", "HOD AUDITOR"],
        url: "/audit-management/audits",
        permissions: ["audit:read"],
        items: [
          {
            title: "Overview",
            url: "/audit-management",
            permissions: ["audit:read"],
          },
          {
            title: "My Team Audits",
            url: "/audit-management/audits/my-team",
            permissions: ["audit:read"],
          },
          {
            title: "My Assignments",
            url: "/audit-management/audits/my-assignments",
            permissions: ["audit:read"],
          },
          {
            title: "Team Management",
            url: "/audit-management/audits/team-management",
            permissions: ["audit:assign"],
          },
          {
            title: "Audit Plans",
            url: "/audit-management/audits/create-plan",
            permissions: ["auditPlan:create"],
          },
          {
            title: "Execution",
            url: "/audit-management/audits/execution",
            permissions: ["audit:read"],
          },
          {
            title: "Findings",
            url: "/audit-management/audits/findings",
            permissions: ["audit:read"],
          },
          {
            title: "Analysis",
            url: "/audit-management/audits/analysis",
            permissions: ["audit:read"],
          },
          {
            title: "Reports",
            url: "/audit-management/audits/reports",
            permissions: ["audit:read"],
          },
          {
            title: "Checklist",
            url: "/audit-management/audits/checklist",
            permissions: ["audit:read"],
          },
          {
            title: "Meetings",
            url: "/meetings",
            permissions: ["audit:read"],
          },
        ],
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
          {
            title: "All Change Requests",
            url: "/change-requests",
            permissions: ["documentChangeRequest:read"],
          },
          {
            title: "Submit Change Request",
            url: "/change-request",
            permissions: ["documentChangeRequest:create"],
          },
          {
            title: "My Change Requests",
            url: "/change-requests?filter=my-requests",
            permissions: ["documentChangeRequest:read"],
          },
          {
            title: "Pending Change Reviews",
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
        permissions: ["feedback:read"],
        items: [],
      },
      {
        title: "Risk Management",
        icon: Icons.Shield,
        roles: ["SYSTEM_ADMIN", "MR", "Principal", "HOD", "HOD AUDITOR"],
        url: "/risk-management",
        permissions: ["risk:read"],
        items: [],
      },
      {
        title: "Profile",
        icon: Icons.User,
        url: "/profile",
        roles: ["SYSTEM_ADMIN", "HOD", "MR", "Principal", "HOD AUDITOR"],
        items: [],
      },
      {
        title: "Admin",
        icon: Icons.Settings,
        roles: ["SUPER_ADMIN", "SYSTEM_ADMIN"],
        items: [
          {
            title: "Users",
            url: "/admin/users",
            roles: ["SUPER_ADMIN"],
          },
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
          {
            title: "Institution Management",
            url: "/manage-institution",
            roles: ["SYSTEM_ADMIN", "Principal", "HOD"],
          },
          {
            title: "Permission Management",
            url: "/admin/permission-management",
            roles: ["SYSTEM_ADMIN"],
            permissions: ["permission:manage"],
          },
        ],
      },
    ],
  },
];
