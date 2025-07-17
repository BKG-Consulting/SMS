import "@/css/satoshi.css";
import "@/css/style.css";
import '@syncfusion/ej2-react-documenteditor/styles/material.css';
import { Toaster } from "@/components/ui/sonner"
import { Sidebar } from "@/components/Layouts/sidebar";

import "flatpickr/dist/flatpickr.min.css";
import "jsvectormap/dist/jsvectormap.css";

import { Header } from "@/components/Layouts/header";
import type { Metadata } from "next";
import NextTopLoader from "nextjs-toploader";
import type { PropsWithChildren } from "react";
import { Providers } from "../../providers";
import ProtectedRoute from "./ProtectedRoute";
import SessionManager from "@/components/Auth/SessionManager";
import { getBranding } from "@/lib/getBranding";

export const metadata: Metadata = {
  title: {
    template: "Dual Dimension Consulting | %s",
    default: "Dual Dimension Consulting",
  },
  description:
    "Dual Dimension Consulting is a leading consulting firm specializing in Quality Management Systems and ISMS implementation. We help businesses achieve ISO certifications and enhance their operational efficiency.",
};

export default async function RootLayout({ children }: PropsWithChildren) {
  const branding = await getBranding();
  return (
    <Providers>
      <ProtectedRoute>
        <NextTopLoader color="#5750F1" showSpinner={false} />
        <header className="flex items-center justify-center py-6">
          {branding.logoUrl && (
            <img src={branding.logoUrl} alt={branding.name} className="h-12" />
          )}
          <span className="ml-4 text-2xl font-bold">{branding.name}</span>
        </header>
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
          <div className="w-full bg-gray-200 dark:bg-[#020d1a]">
            <Header />
            <main className="isolate mx-auto w-full max-w-screen-2xl overflow-hidden p-4 md:p-6 2xl:p-10">
              {children}
            </main>
          </div>
        </div>
        <SessionManager />
      </ProtectedRoute>
    </Providers>
  );
}
