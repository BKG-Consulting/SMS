// src/utils/programActions.ts
import { toast } from "react-toastify";
import { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

export async function submitForApproval(id: string, token: string) {
  try {
    const res = await fetch(`https://dualdauth.onrender.com/api/audit-programs/${id}/commit`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Failed to submit for approval");
    }
    toast.success("Audit program submitted for approval! System Admins have been notified.");
    return { status: "UNDER_REVIEW" };
  } catch (err: any) {
    toast.error(err.message || "Failed to submit for approval");
    throw err;
  }
}

export async function archiveProgram(id: string, token: string) {
  try {
    const res = await fetch(`https://dualdauth.onrender.com/api/audit-programs/${id}/archive`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Failed to archive program");
    }
    toast.success("Audit program archived.");
    return { status: "REJECTED" };
  } catch (err: any) {
    toast.error(err.message || "Failed to archive program");
    throw err;
  }
}

export function handleView(id: string, router: AppRouterInstance) {
  router.push(`/audits/${id}`);
}

export async function createProgram(title: string, objectives: string, token: string) {
  try {
    const res = await fetch("https://dualdauth.onrender.com/api/audit-programs", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title, objectives }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Failed to create audit program");
    }
    const data = await res.json();
    toast.success("Audit program created successfully");
    return data.program; // Ensure this matches your API response structure
  } catch (err: any) {
    toast.error(err.message || "Creation failed");
    throw err;
  }
}