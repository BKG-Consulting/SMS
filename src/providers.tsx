"use client";

import { SidebarProvider } from "@/components/Layouts/sidebar/sidebar-context";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/context/auth-context";
import { AuditProgramProvider } from "@/context/audit-program-context";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children }: { readonly children: React.ReactNode }) {
  return (
    <ThemeProvider defaultTheme="light" attribute="class">
      <AuthProvider>
        <AuditProgramProvider>
          <SidebarProvider>
            <TooltipProvider>
              {children}
            </TooltipProvider>
          </SidebarProvider>
        </AuditProgramProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}