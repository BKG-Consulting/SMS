// src/components/MrDocumentTable.tsx
"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth-context";
import { toast } from "react-toastify";
import { CreateProgramForm } from "./CreateProgramForm";
import { ProgramTable } from "./ProgramTable";
import { createProgram } from "@/utils/programActions";

export function MrDocumentTable() {
  const { token } = useAuth();
  const [programs, setPrograms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState<string | null>(null);

  useEffect(() => {
    const fetchPrograms = async () => {
      try {
        const res = await fetch("https://dualdauth.onrender.com/api/audit-programs", {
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

  const handleArchive = (id: string) => {
    setPrograms((prev) => prev.map((p) => p.id === id ? { ...p, status: "REJECTED" } : p));
    setConfirmArchive(null);
  };

  const handleCreate = async (title: string, objectives: string) => {
    if (!token) {
      toast.error("Authentication token not available");
      return;
    }
    
    setCreating(true);
    try {
      const res = await createProgram(title, objectives, token);
      setPrograms((prev) => [res, ...prev]);
      toast.success("Audit program created successfully");
    } catch (err: any) {
      toast.error(err.message || "Creation failed");
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return <div className="py-8 text-center text-gray-500 dark:text-gray-400">Loading audit programs...</div>;
  }

  return (
    <div className="w-full space-y-4">
      <div className="flex justify-end">
        <Button
          onClick={() => setCreateOpen(true)}
          className="bg-primary hover:bg-primary/90 text-white"
        >
          Create Program
        </Button>
      </div>
      <ProgramTable programs={programs} onArchive={handleArchive} confirmArchive={confirmArchive} setConfirmArchive={setConfirmArchive} />
      <CreateProgramForm open={createOpen} onOpenChange={setCreateOpen} onCreate={handleCreate} creating={creating} />
    </div>
  );
}