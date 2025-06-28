'use client';
import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Document } from "@/store/documentsStore";
import { useRouter } from "next/navigation";

interface DocumentOverviewProps {
  document: Document | null;
  loading: boolean;
}

export function DocumentOverview({ document, loading }: DocumentOverviewProps) {
  const router = useRouter();

  const handleViewDocument = () => {
    if (document?.id) {
      router.push(`/documents/${document.id}/view`);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row gap-4 md:gap-8">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-6 w-24 rounded" />
            <Skeleton className="h-20 w-full rounded" />
            <Skeleton className="h-4 w-32 rounded" />
            <Skeleton className="h-4 w-48 rounded" />
          </div>
          <div className="flex-1">
            <Skeleton className="h-6 w-32 rounded mb-2" />
            <Skeleton className="h-32 w-full rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (!document) {
    return null;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-4 md:gap-8">
        <div className="flex-1 space-y-2">
          <div className="text-lg font-semibold">Description</div>
          <div className="text-gray-700 dark:text-gray-300 min-h-[40px]">
            {document.description || <span className="italic text-gray-400">No description</span>}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Type: {document.type}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            Last updated: {document.updatedAt && new Date(document.updatedAt).toLocaleString()}
          </div>
        </div>
        <div className="flex-1">
          <div className="text-lg font-semibold mb-2">Current Version</div>
          <div className="rounded border bg-white dark:bg-gray-900 p-4 min-h-[120px] flex items-center justify-center">
            {document.currentVersion?.id ? (
              <Button
                onClick={handleViewDocument}
                className="text-blue-600 hover:underline font-medium"
              >
                View Document
              </Button>
            ) : (
              <span className="italic text-gray-400">No file</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
} 