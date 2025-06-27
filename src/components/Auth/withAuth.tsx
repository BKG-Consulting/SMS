"use client";

import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Loader from "@/components/ui/loader";
import { useAuthStore } from "@/store/authStore";

export default function withAuth<P extends object>(
  WrappedComponent: React.ComponentType<P>
) {
  const WithAuthComponent = (props: P) => {
    const { isAuthenticated, loading } = useAuth();
    const hydrated = useAuthStore((state) => state.hydrated);
    const router = useRouter();

    useEffect(() => {
      // Only run redirect logic if hydrated is true
      if (hydrated && !loading && !isAuthenticated) {
        router.replace("/sign-in");
      }
    }, [hydrated, loading, isAuthenticated, router]);

    // While hydrating or loading, show a loader.
    if (!hydrated || loading) {
      return (
        <div className="flex h-screen items-center justify-center">
          <Loader />
        </div>
      );
    }

    // If authenticated, render the component.
    return <WrappedComponent {...props} />;
  };

  WithAuthComponent.displayName = `withAuth(${(WrappedComponent.displayName || WrappedComponent.name || 'Component')})`;

  return WithAuthComponent;
} 