
"use client";

import Breadcrumb from "@/components/Breadcrumbs/Breadcrumb";

import { RequireSuperAdmin } from '@/components/RequireSuperAdmin';
import { PageTransition } from "@/components/PageTransition";
import { InstitutionCreatedNotification } from "@/components/InstitutionCreatedNotification";

import { Metadata } from "next";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ModernInstitutionsTable } from "@/components/Tables/top-channels/ModernInstitutionsTable";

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
          <ModernInstitutionsTable />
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
