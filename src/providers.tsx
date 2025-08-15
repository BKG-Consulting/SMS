"use client";

import { SidebarProvider } from "@/components/Layouts/sidebar/sidebar-context";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/context/auth-context";
import { TenantProvider } from "@/context/tenant-context";
import { PermissionProvider } from "@/context/permission-context";
import { SessionProvider } from "@/context/session-context";
import { TooltipProvider } from "@/components/ui/tooltip";


export function Providers({ children }: { readonly children: React.ReactNode }) {
  return (
    <ThemeProvider defaultTheme="light" attribute="class">
      <AuthProvider>
        <TenantProvider>
          <PermissionProvider>
            <SessionProvider>
              <SidebarProvider>
                <TooltipProvider>
                  {children}
                </TooltipProvider>
              </SidebarProvider>
            </SessionProvider>
          </PermissionProvider>
        </TenantProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}