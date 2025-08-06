import { IconProps } from "./icon-props"; // adjust import if needed
import type { ReactNode } from "react";

export type SidebarNavSubItem = {
  title: string;
  url: string;
  roles?: string[];
  permissions?: string[]; // Array of permission strings (e.g., ["document:read", "document:create"])
};

export type SidebarNavItem = {
  title: string;
  icon: (props: IconProps) => ReactNode;
  url?: string;
  roles?: string[];
  permissions?: string[]; // Array of permission strings (e.g., ["document:read", "document:create"])
  items: SidebarNavSubItem[];
};

export type SidebarNavSection = {
  label: string;
  items: SidebarNavItem[];
};