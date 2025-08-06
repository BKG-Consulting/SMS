"use client";

import { SidebarProvider } from "@/components/Layouts/sidebar/sidebar-context";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/context/auth-context";
import { SessionProvider } from "@/context/session-context";
import { SocketProvider } from "@/context/SocketContext";
import { TenantProvider } from "@/context/tenant-context";
import { PermissionProvider } from "@/context/permission-context";
import { useAuthStore } from "@/store/authStore";
import { TooltipProvider } from "@/components/ui/tooltip";

function InnerProviders({ children }: { readonly children: React.ReactNode }) {
  const { accessToken } = useAuthStore();
  const url = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || "https://dualdauth.onrender.com"; // Your socket server URL
  return (
    <SocketProvider url={url} token={accessToken || ""}>
      <SidebarProvider>
        <TooltipProvider>{children}</TooltipProvider>
      </SidebarProvider>
    </SocketProvider>
  );
}

export function Providers({ children }: { readonly children: React.ReactNode }) {
  return (
    <ThemeProvider defaultTheme="light" attribute="class">
      <TenantProvider>
        <AuthProvider>
          <SessionProvider>
            <PermissionProvider>
              <InnerProviders>{children}</InnerProviders>
            </PermissionProvider>
          </SessionProvider>
        </AuthProvider>
      </TenantProvider>
    </ThemeProvider>
  );
}