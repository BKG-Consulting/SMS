"use client";

import { SidebarProvider } from "@/components/Layouts/sidebar/sidebar-context";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/context/auth-context";
import { TenantProvider } from "@/context/tenant-context";
import { PermissionProvider } from "@/context/permission-context";
import { SessionProvider } from "@/context/session-context";
import { TooltipProvider } from "@/components/ui/tooltip";
import { usePathname } from "next/navigation";

// Conditional wrapper for permission provider
function ConditionalPermissionProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAuthPage = pathname?.startsWith('/sign-in') || pathname?.startsWith('/sign-up');
  
  // Only render PermissionProvider for non-auth pages
  if (isAuthPage) {
    return <>{children}</>;
  }
  
  return <PermissionProvider>{children}</PermissionProvider>;
}

export function Providers({ children }: { readonly children: React.ReactNode }) {
  return (
    <ThemeProvider defaultTheme="light" attribute="class">
      <AuthProvider>
        <TenantProvider>
          <ConditionalPermissionProvider>
            <SessionProvider>
              <SidebarProvider>
                <TooltipProvider>
                  {children}
                </TooltipProvider>
              </SidebarProvider>
            </SessionProvider>
          </ConditionalPermissionProvider>
        </TenantProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}