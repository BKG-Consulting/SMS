"use client";
import { useAuth } from "@/context/auth-context";
import { useAuthStore } from "@/store/authStore";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Loader from "@/components/ui/loader";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  const hydrated = useAuthStore((state) => state.hydrated);
  const router = useRouter();

  useEffect(() => {
    if (hydrated && !loading && !isAuthenticated) {
      router.replace("/sign-in");
    }
  }, [hydrated, loading, isAuthenticated, router]);

  if (!hydrated || loading) {
    return <Loader />;
  }

  if (!isAuthenticated) {
    // Don't render anything while redirecting
    return null;
  }

  return <>{children}</>;
} 