"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Play } from "lucide-react";
import type { Audit, AuditProgram } from "@/types/common";
import { useAuthStore } from "@/store/authStore";

interface AuditPageHeaderProps {
  audit: Audit;
  program: AuditProgram;
  programId: string;
  auditId: string;
  accessToken?: string;
}

export function AuditPageHeader({ audit, program, programId, auditId }: AuditPageHeaderProps) {
  const router = useRouter();
  const { user } = useAuthStore();

  const isTeamLeader = user?.roles?.some((role: any) => role.name === 'TEAM_LEADER');

  return (
    <div className="flex items-center justify-between mb-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.back()}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Program
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Audit #{String(audit.auditNo || '')}
          </h1>
          <p className="text-gray-500">{audit.type.replace(/_/g, ' ')}</p>
        </div>
      </div>
      
      {/* Add Execution Button for Team Leaders */}
      {isTeamLeader && audit.status === 'OPEN' && (
        <Button
          onClick={() => router.push(`/audits/${programId}/${auditId}/execution`)}
          className="flex items-center gap-2"
        >
          <Play className="h-4 w-4" />
          Start Execution
        </Button>
      )}
    </div>
  );
} 