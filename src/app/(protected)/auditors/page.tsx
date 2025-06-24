import { createTimeFrameExtractor } from "@/utils/timeframe-extractor";
import { Suspense } from "react";
import { ChatsCard } from "./_components/chats-card";
import { MrOverviewCardsClient } from "./_components/MrOverviewCardsClient";
import { OverviewCardsSkeleton } from "./_components/overview-cards/skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, ClipboardList, ArrowRight } from "lucide-react";
import Link from "next/link";

type PropsType = {
  searchParams: Promise<{
    selected_time_frame?: string;
  }>;
};

export default async function MrDashboard({ searchParams }: PropsType) {
  const { selected_time_frame } = await searchParams;
  const extractTimeFrame = createTimeFrameExtractor(selected_time_frame);

  return (
    <>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          MR Dashboard
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-2">
          Manage your documents and audit programs from one central location
        </p>
      </div>

      {/* Overview Cards */}
      <div className="mb-8">
        <Suspense fallback={<OverviewCardsSkeleton />}>
          <MrOverviewCardsClient />
        </Suspense>
      </div>

      {/* Quick Actions */}
      <div className="mb-8 grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-blue-600" />
              Document Management
            </CardTitle>
            <CardDescription>
              Upload, review, and manage your institution's documents
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Access document upload, change requests, approvals, and document analytics.
              </p>
              <Link href="/documents">
                <Button className="w-full">
                  Go to Documents
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-green-600" />
              Audit Management
            </CardTitle>
            <CardDescription>
              Create and manage audit programs and conduct audits
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Access audit programs, schedule audits, and view audit analytics.
              </p>
              <Link href="/audits">
                <Button className="w-full">
                  Go to Audits
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* MR-Specific Charts Section */}
      <div className="mt-4 grid grid-cols-12 gap-4 md:mt-6 md:gap-6 2xl:mt-9 2xl:gap-7.5">
        {/* Placeholder for MR-specific charts - will be added later */}
        <div className="col-span-12">
          <Card>
            <CardHeader>
              <CardTitle>Audit & Document Analytics</CardTitle>
              <CardDescription>
                MR-specific charts and analytics will be displayed here
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-64 flex items-center justify-center text-gray-500">
                Charts coming soon...
              </div>
            </CardContent>
          </Card>
        </div>

        <Suspense fallback={null}>
          <ChatsCard />
        </Suspense>
      </div>
    </>
  );
}
