'use client';
import { PaymentsOverview } from "@/components/Charts/payments-overview";
import { UsedDevices } from "@/components/Charts/used-devices";
import { WeeksProfit } from "@/components/Charts/weeks-profit";
import { createTimeFrameExtractor } from "@/utils/timeframe-extractor";
import { Suspense, useState } from "react";
import { ChatsCard } from "./_components/chats-card";
import { MrOverviewCardsClient } from "./_components/MrOverviewCardsClient";
import { MrDocumentTable } from "./_components/MrDocumentTable";
import { OverviewCardsSkeleton } from "./_components/overview-cards/skeleton";
import { RegionLabels } from "./_components/region-labels";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Upload, Search, Filter } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { submitDocumentForApproval, approveDocument, rejectDocument } from '@/api/document';
import { useAuditStore } from '@/store/auditStore';
import { toast } from 'sonner';
import { useDocumentsStore } from '@/store/documentsStore';
import { useAuthStore } from '@/store/authStore';
import { Document as BaseDocument } from '@/store/documentsStore';
import { RequireNotSuperAdmin } from '@/components/RequireNotSuperAdmin';
import { roleCheck } from '@/utils/roleUtils';

type AuditReportDocument = BaseDocument & { auditId?: string };

function isAuditReportDocument(doc: BaseDocument): doc is AuditReportDocument {
  return doc.type === 'AUDIT_REPORT';
}

export default function DocumentsPage() {
  const searchParams = useSearchParams();
  const selected_time_frame = searchParams.get("selected_time_frame") || undefined;
  const extractTimeFrame = createTimeFrameExtractor(selected_time_frame);

  // Upload modal state
  const [uploadOpen, setUploadOpen] = useState(false);
  const { documents, setDocuments } = useDocumentsStore();
  const { accessToken, user } = useAuthStore();
  const { currentAudit } = useAuditStore(); // for audit context
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [comment, setComment] = useState('');

  // Helper: is current user Team Leader for this audit?
  function isTeamLeaderForAudit(document: BaseDocument) {
    if (!isAuditReportDocument(document)) return false;
    if (!user || !document.auditId || !currentAudit) return false;
    return (
      user.id === currentAudit.teamMembers?.find(tm => tm.role === 'TEAM_LEADER')?.userId &&
      document.auditId === currentAudit.id
    );
  }

  // Helper: is current user MR?
  function isMR() {
    return roleCheck(user, 'MR');
  }

  return (
    <RequireNotSuperAdmin>
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Document Management
            </h1>
            <p className="text-gray-600 dark:text-gray-400 mt-2">
              Upload, review, and manage your institution's documents
            </p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" size="sm">
              <Search className="mr-2 h-4 w-4" />
              Search
            </Button>
            <Button variant="outline" size="sm">
              <Filter className="mr-2 h-4 w-4" />
              Filter
            </Button>
            {/* Only show upload if user is present (optional) */}
            {isMR() && (
              <Button size="sm" onClick={() => setUploadOpen(true)} disabled={!user}>
                <Upload className="mr-2 h-4 w-4" />
                Upload Document
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Document Overview Cards */}
      <div className="mb-8">
        <Suspense fallback={<OverviewCardsSkeleton />}>
          <MrOverviewCardsClient />
        </Suspense>
      </div>

      {/* Document Management Section */}
      <div className="mb-8">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-600" />
              Documents
            </CardTitle>
            <CardDescription>
              View and manage all documents in your institution
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MrDocumentTable uploadOpen={uploadOpen} setUploadOpen={setUploadOpen} />
          </CardContent>
        </Card>
      </div>

      {/* Document Analytics Charts */}
      <div className="mt-4 grid grid-cols-12 gap-4 md:mt-6 md:gap-6 2xl:mt-9 2xl:gap-7.5">
        {/* <PaymentsOverview
          className="col-span-12 xl:col-span-7"
          key={extractTimeFrame("payments_overview")}
          timeFrame={extractTimeFrame("payments_overview")?.split(":")[1]}
        />

        <WeeksProfit
          key={extractTimeFrame("weeks_profit")}
          timeFrame={extractTimeFrame("weeks_profit")?.split(":")[1]}
          className="col-span-12 xl:col-span-5"
        />

        <UsedDevices
          className="col-span-12 xl:col-span-5"
          key={extractTimeFrame("used_devices")}
          timeFrame={extractTimeFrame("used_devices")?.split(":")[1]}
        />

        <RegionLabels /> */}

        {/* <div className="col-span-12 grid xl:col-span-8">
          <Suspense fallback={<TopChannelsSkeleton />}>
            <TopChannels />
          </Suspense>
        </div> */}

        {/* <Suspense fallback={null}>
          <ChatsCard />
        </Suspense> */}
      </div>
    </RequireNotSuperAdmin>
  );
}
