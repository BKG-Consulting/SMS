import { DotIcon } from "@/assets/icons";
import { formatMessageTime } from "@/lib/format-message-time";
import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { dashboardService } from "@/api/dashboardService";

export async function RecentTenantsCard() {
  try {
    const metrics = await dashboardService.getDashboardMetrics();
    const recentTenants = metrics.recentTenants.slice(0, 5);

    return (
      <div className="col-span-12 rounded-[10px] bg-white py-6 shadow-1 dark:bg-gray-dark dark:shadow-card xl:col-span-4">
        <h2 className="mb-5.5 px-7.5 text-body-2xlg font-bold text-dark dark:text-white">
          Recent Clients
        </h2>

        <ul>
          {recentTenants.map((tenant, key) => (
            <li key={key}>
              <Link
                href={`/admin/tenants/${tenant.id}`}
                className="flex items-center gap-4.5 px-7.5 py-3 outline-none hover:bg-gray-2 focus-visible:bg-gray-2 dark:hover:bg-dark-2 dark:focus-visible:bg-dark-2"
              >
                <div className="relative shrink-0">
                  <Image
                    src={tenant.logoUrl || `/images/user/user-0${(key % 5) + 1}.png`}
                    width={56}
                    height={56}
                    className="size-14 rounded-full object-cover"
                    alt={`Logo for ${tenant.name}`}
                  />

                  <span
                    className={cn(
                      "absolute bottom-0 right-0 size-3.5 rounded-full ring-2 ring-white dark:ring-dark-2",
                      tenant.status === "ACTIVE" ? "bg-green" : "bg-orange-light",
                    )}
                  />
                </div>

                <div className="relative flex-grow">
                  <h3 className="font-medium text-dark dark:text-white">
                    {tenant.name}
                  </h3>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-medium dark:text-dark-5 xl:max-w-[8rem]">
                      {tenant._count.users} users • {tenant.type}
                    </span>

                    <DotIcon />

                    <time
                      className="text-xs"
                      dateTime={tenant.createdAt}
                    >
                      {formatMessageTime(tenant.createdAt)}
                    </time>
                  </div>

                  <div className="pointer-events-none absolute right-0 top-1/2 aspect-square max-w-fit -translate-y-1/2 select-none rounded-full bg-primary px-2 py-0.5 text-sm font-medium text-white">
                    {tenant.status}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        {recentTenants.length === 0 && (
          <div className="px-7.5 py-8 text-center text-sm text-dark-4 dark:text-dark-6">
            No recent clients found
          </div>
        )}
      </div>
    );
  } catch (error) {
    console.error("Error fetching recent tenants:", error);
    
    return (
      <div className="col-span-12 rounded-[10px] bg-white py-6 shadow-1 dark:bg-gray-dark dark:shadow-card xl:col-span-4">
        <h2 className="mb-5.5 px-7.5 text-body-2xlg font-bold text-dark dark:text-white">
          Recent Clients
        </h2>
        
        <div className="px-7.5 py-8 text-center text-sm text-dark-4 dark:text-dark-6">
          Unable to load recent clients
        </div>
      </div>
    );
  }
} 