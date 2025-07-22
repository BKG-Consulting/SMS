"use client";
import React from "react";
import { MrDocumentTable } from "../documents/_components/MrDocumentTable";
import { AuditProgramTable } from "../audits/_components/AuditProgramTable";
import { useAuth } from "@/context/auth-context";
import { useTenant } from "@/context/tenant-context";
import { PageHeader } from "@/components/ui/page-header";
import { BrandedHeading } from "@/components/ui/branded-heading";

export default function DashboardPage() {
  const { user } = useAuth();
  const { branding } = useTenant();
  
  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <PageHeader
        title={`Welcome, ${user?.firstName || "User"}!`}
        subtitle={`${branding.name} Dashboard`}
        description={branding.tagline || "Access your documents, audit programs, and quality management tools."}
        useTagline={false}
      />
      
      <section className="mb-10">
        <BrandedHeading level={2} className="mb-6">
          Published Documents
        </BrandedHeading>
        {/* Reuse MrDocumentTable, but hide upload and admin actions for non-MR users */}
        <MrDocumentTable uploadOpen={false} setUploadOpen={() => {}} />
      </section>
      
      <section>
        <BrandedHeading level={2} className="mb-6">
          Audit Programs
        </BrandedHeading>
        {/* Minimal audit programs table */}
        {/* <AuditProgramTable /> */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <p className="text-gray-500 dark:text-gray-400 text-center">
            Audit programs will be displayed here
          </p>
        </div>
      </section>
    </div>
  );
}
