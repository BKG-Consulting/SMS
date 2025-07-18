

import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import { TopChannels } from "@/components/Tables/top-channels";
import { TopChannelsSkeleton } from "@/components/Tables/top-channels/skeleton";
import { RequireSuperAdmin } from '@/components/RequireSuperAdmin';


import { Metadata } from "next";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Tables",
};

const TablesPage = () => {
  return (
    <RequireSuperAdmin>
      <>
        <Breadcrumb pageName="Institutions" />
        <div className="space-y-10">
          <Suspense fallback={<TopChannelsSkeleton />}>
            <TopChannels />
          </Suspense>
        </div>
      </>
    </RequireSuperAdmin>
  );
};

export default TablesPage;
