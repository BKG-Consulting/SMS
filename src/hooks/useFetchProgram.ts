// src/hooks/useFetchPrograms.ts
import { useState, useEffect } from "react";
import { useAuth } from "@/context/auth-context";
import { toast } from "react-toastify";

export function useFetchPrograms() {
  const { token } = useAuth();
  const [programs, setPrograms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPrograms = async () => {
      try {
        const res = await fetch("http://localhost:4000/api/audit-programs", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("Failed to fetch audit programs");
        const data = await res.json();
        setPrograms(Array.isArray(data.programs) ? data.programs : []);
      } catch (err: any) {
        toast.error(err.message || "Failed to load audit programs");
      } finally {
        setLoading(false);
      }
    };
    if (token) fetchPrograms();
  }, [token]);

  return { programs, loading };
}