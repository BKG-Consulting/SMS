import "@/css/satoshi.css";
import "@/css/style.css";
import '@syncfusion/ej2-react-documenteditor/styles/material.css';
import { Toaster } from "@/components/ui/sonner"
import { Sidebar } from "@/components/Layouts/sidebar";
import { SidebarProvider } from "@/components/Layouts/sidebar/sidebar-context";

import "flatpickr/dist/flatpickr.min.css";
import "jsvectormap/dist/jsvectormap.css";

import { Header } from "@/components/Layouts/header";
import type { Metadata } from "next";
import NextTopLoader from "nextjs-toploader";
import type { PropsWithChildren } from "react";
import { Providers } from "../../providers";
import ProtectedRoute from "./ProtectedRoute";
import SessionManager from "@/components/Auth/SessionManager";
import { TenantBrandingProvider } from "./TenantBrandingProvider";


export const metadata: Metadata = {
  title: {
    template: "Dual Dimension Consulting | %s",
    default: "Dual Dimension Consulting",
  },
  description:
    "Dual Dimension Consulting is a leading consulting firm specializing in Quality Management Systems and ISMS implementation. We help businesses achieve ISO certifications and enhance their operational efficiency.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <Providers>
      <ProtectedRoute>
        <TenantBrandingProvider>
          <SidebarProvider>
            <NextTopLoader color="#5750F1" showSpinner={false} />

            <Toaster
              position="top-right"
              toastOptions={{
                className: "bg-white dark:bg-gray-200",
                style: {
                  color: "#000",
                  fontSize: "14px",
                  fontFamily: "Satoshi, sans-serif",
                },
              }}
            />
            <div className="flex min-h-screen">
              <Sidebar />
              <div className="w-full bg-gray-200 dark:bg-[#020d1a] flex flex-col min-h-screen">
                <Header />
                <main className="flex-1 mx-auto w-full max-w-screen-2xl overflow-hidden p-2 md:p-4 xl:p-6">
                  {children}
                </main>
              </div>
            </div>
            <SessionManager />
          </SidebarProvider>
        </TenantBrandingProvider>
      </ProtectedRoute>
    </Providers>
  );
}
