
"use client";

import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";
import { TopChannels } from "@/components/Tables/top-channels";
import { TopChannelsSkeleton } from "@/components/Tables/top-channels/skeleton";
import { RequireSuperAdmin } from '@/components/RequireSuperAdmin';
import { PageTransition } from "@/components/PageTransition";
import { InstitutionCreatedNotification } from "@/components/InstitutionCreatedNotification";

import { Metadata } from "next";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

const TablesPage = () => {
  const [showCreatedNotification, setShowCreatedNotification] = useState(false);
  const [createdInstitutionName, setCreatedInstitutionName] = useState("");
  const searchParams = useSearchParams();

  useEffect(() => {
    // Check if we just came from institution creation
    const justCreated = searchParams.get('created');
    const institutionName = searchParams.get('name');
    
    if (justCreated === 'true') {
      setShowCreatedNotification(true);
      setCreatedInstitutionName(institutionName || 'New Institution');
      
      // Clean up URL parameters
      window.history.replaceState({}, '', '/tables');
    }
  }, [searchParams]);

  return (
    <RequireSuperAdmin>
      <PageTransition>
        <Breadcrumb pageName="Institutions" />
        <div className="space-y-10">
          <Suspense fallback={<TopChannelsSkeleton />}>
            <TopChannels />
          </Suspense>
        </div>
        
        {/* Success notification */}
        <InstitutionCreatedNotification
          isVisible={showCreatedNotification}
          onClose={() => setShowCreatedNotification(false)}
          institutionName={createdInstitutionName}
        />
      </PageTransition>
    </RequireSuperAdmin>
  );
};

export default TablesPage;
