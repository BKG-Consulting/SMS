import { Toaster } from "react-hot-toast";
import type { Metadata } from "next";
import { getBranding } from "@/lib/getBranding";

export const metadata: Metadata = {
  title: {
    template: "Dual Dimension Consulting | %s",
    default: "Dual Dimension Consulting - Authentication",
  },
  description: "Dual Dimension Consulting - Login or Signup to access our services.",
};

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const branding = await getBranding();
  return (
    <>
      <header className="flex items-center justify-center py-6">
        {branding.logoUrl && (
          <img src={branding.logoUrl} alt={branding.name} className="h-12" />
        )}
        <span className="ml-4 text-2xl font-bold">{branding.name}</span>
      </header>
      <Toaster
        position="top-right"
        toastOptions={{
          className: "bg-white dark:bg-gray-2",
          style: {
            color: "#000",
            fontSize: "14px",
            fontFamily: "Satoshi, sans-serif",
          },
        }}
      />
      <main className="min-h-screen">{children}</main>
    </>
  );
}