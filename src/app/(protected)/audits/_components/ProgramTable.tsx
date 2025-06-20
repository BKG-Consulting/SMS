// src/components/ProgramTable.tsx
"use client";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ProgramActions } from "./ProgramActions";
import { ArchiveConfirmation } from "./ArchiveConfirmation";

interface ProgramTableProps {
  programs: any[];
  onArchive: (id: string) => void;
  confirmArchive: string | null;
  setConfirmArchive: (id: string | null) => void;
}

export function ProgramTable({ programs, onArchive, confirmArchive, setConfirmArchive }: ProgramTableProps) {
  if (!programs.length) {
    return <div className="py-8 text-center text-gray-500 dark:text-gray-400">No audit programs found.</div>;
  }

  return (
    <div className="rounded-lg border bg-white dark:bg-gray-900 shadow-sm overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="bg-gray-50 dark:bg-gray-800">
            <TableHead className="px-6 py-3 text-left text-sm font-medium text-gray-900 dark:text-gray-100">Title</TableHead>
            <TableHead className="px-6 py-3 text-left text-sm font-medium text-gray-900 dark:text-gray-100">Objectives</TableHead>
            <TableHead className="px-6 py-3 text-left text-sm font-medium text-gray-900 dark:text-gray-100">Status</TableHead>
            <TableHead className="px-6 py-3 text-left text-sm font-medium text-gray-900 dark:text-gray-100">Created By</TableHead>
            <TableHead className="px-6 py-3 text-left text-sm font-medium text-gray-900 dark:text-gray-100">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {programs.map((program, index) => (
            <TableRow
              key={program.id}
              className={`${index % 2 === 0 ? "bg-white dark:bg-gray-900" : "bg-gray-50 dark:bg-gray-800"} hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors`}
            >
              <TableCell className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{program.title}</TableCell>
              <TableCell className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100 max-w-xs">
                <div
                  className="prose prose-sm sm:prose-base prose-ul:list-disc prose-ol:list-decimal prose-li:ml-6"
                  dangerouslySetInnerHTML={{ __html: program.objectives }}
                />
              </TableCell>
              <TableCell className="px-6 py-4 text-sm">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    program.status === "APPROVED"
                      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                      : program.status === "DRAFT"
                      ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                      : program.status === "UNDER_REVIEW"
                      ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                      : program.status === "REJECTED"
                      ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                      : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200"
                  }`}
                >
                  {program.status}
                </span>
              </TableCell>
              <TableCell className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
                {program.createdBy?.firstName} {program.createdBy?.lastName}
              </TableCell>
              <TableCell className="px-6 py-4">
                <ProgramActions
                  programId={program.id}
                  status={program.status}
                  onArchive={onArchive}
                  setConfirmArchive={setConfirmArchive}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <ArchiveConfirmation open={!!confirmArchive} onOpenChange={() => setConfirmArchive(null)} onConfirm={() => onArchive(confirmArchive!)} />
    </div>
  );
}