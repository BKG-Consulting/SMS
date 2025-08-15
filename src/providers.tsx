"use client";

import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/context/auth-context";
import { TenantProvider } from "@/context/tenant-context";
import { PermissionProvider } from "@/context/permission-context";
import { SessionProvider } from "@/context/session-context";
import { SidebarProvider } from "@/components/Layouts/sidebar/sidebar-context";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "react-hot-toast";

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
                  <Toaster 
                    position="top-right"
                    toastOptions={{
                      duration: 4000,
                      style: {
                        background: '#363636',
                        color: '#fff',
                      },
                    }}
                  />
                </TooltipProvider>
              </SidebarProvider>
            </SessionProvider>
          </PermissionProvider>
        </TenantProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}