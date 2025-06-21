import { formatMessageTime } from "@/lib/format-message-time";
import { cn } from "@/lib/utils";
import { getRecentUsers } from "../fetch";
import { CheckCircle, XCircle } from "lucide-react";

interface RecentUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  verified: boolean;
  createdAt: string;
  department?: {
    name: string;
  };
}

export async function RecentUsersCard() {
  const users = await getRecentUsers();

  return (
    <div className="col-span-12 rounded-[10px] bg-white py-6 shadow-1 dark:bg-gray-dark dark:shadow-card xl:col-span-4">
      <h2 className="mb-5.5 px-7.5 text-body-2xlg font-bold text-dark dark:text-white">
        Recent Users
      </h2>

      <ul>
        {users.map((user: RecentUser, key: number) => (
          <li key={key}>
            <div className="flex items-center gap-4.5 px-7.5 py-3">
              <div className="relative shrink-0">
                <div className="size-14 rounded-full bg-gray-2 flex items-center justify-center dark:bg-dark-2">
                  <span className="text-lg font-semibold text-dark dark:text-white">
                    {user.firstName?.[0]}{user.lastName?.[0]}
                  </span>
                </div>

                <span
                  className={cn(
                    "absolute bottom-0 right-0 size-3.5 rounded-full ring-2 ring-white dark:ring-dark-2",
                    user.verified ? "bg-green" : "bg-orange-light",
                  )}
                />
              </div>

              <div className="relative flex-grow">
                <h3 className="font-medium text-dark dark:text-white">
                  {user.firstName} {user.lastName}
                </h3>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-medium text-dark-4 dark:text-dark-6 xl:max-w-[8rem]">
                    {user.email}
                  </span>

                  <span className="text-xs text-dark-4 dark:text-dark-6">
                    {user.department?.name || 'No Department'}
                  </span>
                </div>

                <div className="flex items-center gap-2 mt-1">
                  {user.verified ? (
                    <CheckCircle className="size-4 text-green" />
                  ) : (
                    <XCircle className="size-4 text-orange-light" />
                  )}
                  <span className="text-xs text-dark-4 dark:text-dark-6">
                    {user.verified ? 'Verified' : 'Pending'}
                  </span>
                </div>

                <time
                  className="text-xs text-dark-4 dark:text-dark-6"
                  dateTime={user.createdAt}
                >
                  Joined {formatMessageTime(user.createdAt)}
                </time>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {users.length === 0 && (
        <div className="px-7.5 py-8 text-center text-dark-4 dark:text-dark-6">
          No recent users found
        </div>
      )}
    </div>
  );
} 