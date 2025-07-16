import darkLogo from "@/assets/logos/dark.svg";
import logo from "@/assets/logos/logo1.jpg";
import Image from "next/image";

function getInitials(name?: string) {
  if (!name) return "?";
  const words = name.split(" ").filter(Boolean);
  if (words.length === 1) return words[0][0]?.toUpperCase() || "?";
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

export function Logo({ logoUrl, tenantName }: { logoUrl?: string | null; tenantName?: string | null }) {
  if (logoUrl) {
    return (
      <div className="h-8 w-8 flex items-center justify-center rounded bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 overflow-hidden">
        <Image
          src={logoUrl}
          width={40}
          height={40}
          className="object-contain"
          alt={tenantName ? `${tenantName} logo` : "Tenant logo"}
          role="presentation"
          quality={100}
        />
      </div>
    );
  }
  // Placeholder with initials
  return (
    <div className="h-8 w-8 flex items-center justify-center rounded bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-bold text-lg border border-gray-200 dark:border-gray-700 select-none">
      {getInitials(tenantName || undefined)}
    </div>
  );
}