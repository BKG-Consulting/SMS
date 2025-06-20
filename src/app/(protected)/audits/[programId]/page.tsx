import { getAuditProgramDetails } from "../fetch";
import AuditProgramDetailsClient from "./AuditProgramDetailsClient";
import { cookies } from "next/headers";

export default async function AuditProgramDetailsPage({ params }: { params: Promise<{ programId: string }> }) {
  const { programId } = await params;
  // Get the token from cookies (Next.js app directory API)
  const cookieStore = await cookies();
  const token = cookieStore.get("accessToken")?.value || "";
  let data, error;
  try {
    data = await getAuditProgramDetails(programId, token);
  } catch (e) {
    error = e;
  }

  if (error) {
    return <div className="text-red-500">Failed to load audit program details.</div>;
  }
  if (!data) {
    return <div>Loading...</div>;
  }
  const { program } = data;

  if (!program) {
    return <div className="text-red-500">Audit program not found.</div>;
  }

  // Defensive: Ensure audits is always an array
  const safeProgram = {
    ...program,
    audits: Array.isArray(program.audits) ? program.audits : [],
  };

  // Log the fetched data for debugging
  console.log('Fetched program details:', safeProgram);

  return <AuditProgramDetailsClient program={safeProgram} />;
}