"use client";
import withAuth from "@/components/Auth/withAuth";

function ProtectedShell({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export default withAuth(ProtectedShell); 