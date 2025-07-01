"use client";

import { Input } from "@/components/ui/input";

function safeDateString(date: any) {
  return typeof date === 'string' && date ? new Date(date).toLocaleDateString() : '';
}

function AuditHeader({ tenant, program, auditPlan, notificationDate, audit }: any) {
  const auditTypeStr = audit?.type ? audit.type.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase()) : "Audit";
  const programTitle = program?.title || "";
  const auditPlanTitle = auditPlan?.title || `Audit Plan for the ${auditTypeStr} - ${programTitle}`;
  const auditDateFromStr = safeDateString(audit?.auditDateFrom ?? undefined);
  const auditDateToValue = typeof audit?.auditDateTo === 'string' && audit.auditDateTo ? audit.auditDateTo : undefined;
  const auditDateToStr = auditDateToValue ? `- ${safeDateString(audit.auditDateTo)}` : '';

  return (
    <div className="bg-white rounded-2xl shadow-sm p-8 border border-gray-100 mb-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Audit Timetable</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block font-medium text-gray-700 mb-1">Organization</label>
          <Input value={tenant?.name ?? "Not available"} readOnly className="w-full bg-gray-100 cursor-not-allowed" />
        </div>
        <div>
          <label className="block font-medium text-gray-700 mb-1">Audit Programme</label>
          <Input value={programTitle} readOnly className="w-full bg-gray-100 cursor-not-allowed" />
        </div>
        <div>
          <label className="block font-medium text-gray-700 mb-1">Audit Schedule</label>
          <Input value={auditPlanTitle} readOnly className="w-full bg-gray-100 cursor-not-allowed" />
        </div>
        <div>
          <label className="block font-medium text-gray-700 mb-1">Notification Date</label>
          <Input value={notificationDate ?? "Not available"} readOnly className="w-full bg-gray-100 cursor-not-allowed" />
        </div>
        <div className="md:col-span-2">
          <label className="block font-medium text-gray-700 mb-1">Audit Dates</label>
          <Input value={audit?.auditDateFrom ? `${auditDateFromStr}${audit?.auditDateTo ? ` - ${safeDateString(audit.auditDateTo)}` : ''}` : 'Not available'} readOnly className="w-full bg-gray-100 cursor-not-allowed" />
        </div>
      </div>
    </div>
  );
}

export default AuditHeader; 