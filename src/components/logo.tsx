import darkLogo from "@/assets/logos/dark.svg";
import logo from "@/assets/logos/logo1.jpg";
import Image from "next/image";
import { useState } from "react";

function getInitials(name?: string) {
  if (!name) return "?";
  const words = name.split(" ").filter(Boolean);
  if (words.length === 1) return words[0][0]?.toUpperCase() || "?";
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

export function Logo({ logoUrl, tenantName }: { logoUrl?: string | null; tenantName?: string | null }) {
  const [loading, setLoading] = useState(!!logoUrl);
  const [error, setError] = useState(false);

  // Determine the logo to use
  let finalLogoUrl = logoUrl;
  if (!finalLogoUrl || finalLogoUrl === '/images/default-logo.png' || finalLogoUrl === '' || error) {
    finalLogoUrl = '/images/default-logo.png';
  }

  // Debug: Log the logo URLs
  console.log('Logo component:', { logoUrl, finalLogoUrl, error });

  // Show initials if logo is missing or image fails to load
  if (!finalLogoUrl || error) {
    return (
      <div className="h-8 w-8 flex items-center justify-center rounded bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-bold text-lg border border-gray-200 dark:border-gray-700 select-none">
        {getInitials(tenantName || undefined)}
      </div>
    );
  }

  return (
    <div className="h-8 w-8 flex items-center justify-center rounded bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 overflow-hidden">
      {loading && (
        <div className="absolute h-8 w-8 flex items-center justify-center animate-pulse bg-gray-100 dark:bg-gray-800 z-10">
          <svg className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
          </svg>
        </div>
      )}
      <Image
        src={finalLogoUrl}
        width={40}
        height={40}
        className="object-contain"
        alt={tenantName ? `${tenantName} logo` : "Tenant logo"}
        role="presentation"
        quality={100}
        onLoadingComplete={() => setLoading(false)}
        onError={() => { setError(true); setLoading(false); }}
        style={{ display: loading ? 'none' : 'block' }}
      />
      {/* Fallback to initials if image fails */}
      {error && (
        <div className="absolute h-8 w-8 flex items-center justify-center bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-bold text-lg border border-gray-200 dark:border-gray-700 select-none">
          {getInitials(tenantName || undefined)}
        </div>
      )}
    </div>
  );
}