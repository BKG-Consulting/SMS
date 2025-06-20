"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/context/auth-context";
import AuditObjectiveInput from "../../../_components/AuditObjectiveInput";
import { getAuditProgramDetails } from "../../../fetch";
import { useParams, useRouter } from "next/navigation";

export default function EditAuditPage() {
  const { token } = useAuth();
  const params = useParams();
  const programId = params?.programId as string;
  const auditNo = params?.auditNo as string;
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [program, setProgram] = useState<any>(null);
  const [audit, setAudit] = useState<any>(null);

  // Local state for each field
  const [scope, setScope] = useState("");
  const [objectives, setObjectives] = useState("");
  const [criteria, setCriteria] = useState("");
  const [methods, setMethods] = useState("");

  useEffect(() => {
    if (!token || !programId || !auditNo) return;
    setLoading(true);
    getAuditProgramDetails(programId, token)
      .then((data) => {
        if (!data || !data.program) {
          setError("Audit program not found.");
          setLoading(false);
          return;
        }
        setProgram(data.program);
        const auditIndex = parseInt(auditNo, 10) - 1;
        const auditObj = Array.isArray(data.program.audits) ? data.program.audits[auditIndex] : null;
        if (!auditObj) {
          setError("Audit not found.");
        } else {
          setAudit(auditObj);
          setScope(auditObj.scope || "");
          setObjectives(auditObj.objectives || "");
          setCriteria(auditObj.criteria || "");
          setMethods(auditObj.methods || "");
        }
        setLoading(false);
      })
      .catch(() => {
        setError("Failed to load audit program details.");
        setLoading(false);
      });
  }, [token, programId, auditNo]);

  if (loading) {
    return <div className="py-8 text-center text-gray-500 dark:text-gray-400">Loading audit details...</div>;
  }
  if (error) {
    return <div className="text-red-500">{error}</div>;
  }
  if (!program || !audit) {
    return <div className="text-red-500">Audit not found.</div>;
  }

  return (
    <div className="container mx-auto py-8 max-w-2xl">
      <h2 className="text-xl font-bold text-primary mb-2">
        Edit Audit #{auditNo} for Program: {program.title}
      </h2>
      <hr className="mb-4" />
      <form className="space-y-6">
        <div>
          <label className="block mb-1 font-medium">Scope</label>
          <AuditObjectiveInput value={scope} onChange={setScope} />
        </div>
        <div>
          <label className="block mb-1 font-medium">Objectives</label>
          <AuditObjectiveInput value={objectives} onChange={setObjectives} />
        </div>
        <div>
          <label className="block mb-1 font-medium">Criteria</label>
          <AuditObjectiveInput value={criteria} onChange={setCriteria} />
        </div>
        <div>
          <label className="block mb-1 font-medium">Methods</label>
          <AuditObjectiveInput value={methods} onChange={setMethods} />
        </div>
        <div className="flex gap-4">
          <button
            type="button"
            className="bg-gray-300 text-gray-800 px-6 py-2 rounded"
            onClick={() => router.back()}
          >
            Cancel
          </button>
          <button
            type="button"
            className="bg-primary text-white px-6 py-2 rounded"
            disabled
          >
            Save (not implemented)
          </button>
        </div>
      </form>
    </div>
  );
} 