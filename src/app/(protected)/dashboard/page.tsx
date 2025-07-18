"use client";
import React from "react";
import { MrDocumentTable } from "../documents/_components/MrDocumentTable";
import { AuditProgramTable } from "../audits/_components/AuditProgramTable";
import { useAuth } from "@/context/auth-context";

export default function DashboardPage() {
  const { user } = useAuth();
  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <header className="mb-8 flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Welcome, {user?.firstName || "User"}!</h1>
        <p className="text-gray-600 dark:text-gray-400">This is your dashboard. You can view published documents and raise change requests.</p>
      </header>
      <section className="mb-10">
        <h2 className="text-xl font-semibold mb-2">Published Documents</h2>
        {/* Reuse MrDocumentTable, but hide upload and admin actions for non-MR users */}
        <MrDocumentTable uploadOpen={false} setUploadOpen={() => {}} />
      </section>
      <section>
        <h2 className="text-xl font-semibold mb-2">Audit Programs</h2>
        {/* Minimal audit programs table */}
        {/* <AuditProgramTable /> */}
      </section>
    </div>
  );
}
