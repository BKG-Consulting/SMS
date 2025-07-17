// src/hooks/useFetchPrograms.ts
import { useState, useEffect } from "react";
import { useAuth } from "@/context/auth-context";
import { toast } from "react-toastify";

export function useFetchPrograms() {
  const { token } = useAuth();
  const [programs, setPrograms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPrograms = async () => {
      try {
        setLoading(true);
        const res = await fetch("https://dualdauth.onrender.com/api/audit-programs", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("Failed to fetch programs");
        const data = await res.json();
        setPrograms(data.auditPrograms || []);
      } catch (error) {
        console.error("Error fetching programs:", error);
        setError(error instanceof Error ? error.message : "Failed to fetch programs");
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchPrograms();
  }, [token]);

  return { programs, loading, error };
}