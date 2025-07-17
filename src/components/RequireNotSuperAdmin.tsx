import { useAuth } from "@/context/auth-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { isSuperAdmin } from "@/utils/roleUtils";

export function RequireNotSuperAdmin({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isSuperAdmin(user)) {
      router.replace("/admin");
    }
  }, [user, router]);

  if (isSuperAdmin(user)) return null;

  return <>{children}</>;
} 