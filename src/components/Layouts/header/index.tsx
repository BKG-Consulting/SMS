"use client";

import { SearchIcon } from "@/assets/icons";
import Image from "next/image";
import Link from "next/link";
import { useSidebarContext } from "../sidebar/sidebar-context";
import { MenuIcon } from "./icons";
import { Notification } from "./notification";
import { MessageDropdown } from "./messages";

import { UserInfo } from "./user-info";
import { useAuth } from "@/context/auth-context"; // <-- import useAuth for user and accessToken
import { useEffect, useState } from "react";
import { getDashboardRoute } from "@/utils/institutionUtils";

export function Header() {
  const { toggleSidebar, isMobile } = useSidebarContext();
  const { user, accessToken } = useAuth(); // <-- get user and accessToken

  // Get user roles for dashboard routing
  const userRoles = user?.roles?.map((r: { name: string }) => r.name) || [];
  const dashboardRoute = getDashboardRoute(userRoles);

  // Helper to format role name
  const getRoleLabel = () => {
    if (!user?.primaryRole) return "";
    // Format: SUPER_ADMIN -> Super Admin
    return user.primaryRole
      .toLowerCase()
      .split("_")
      .map((s: string) => s.charAt(0).toUpperCase() + s.slice(1))
      .join(" ");
  };

  // Unread message count state
  const [unreadCount, setUnreadCount] = useState(0);

  // Fetch unread message count
  useEffect(() => {
    let interval: NodeJS.Timeout;
    const fetchUnread = async () => {
      if (!accessToken) return;
      try {
        const res = await fetch("/api/messages?folder=unread", {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!res.ok) throw new Error("Failed to fetch unread messages");
        const data = await res.json();
        setUnreadCount(Array.isArray(data.messages) ? data.messages.length : 0);
      } catch (e) {
        setUnreadCount(0);
      }
    };
    fetchUnread();
    interval = setInterval(fetchUnread, 30000); // Poll every 30s
    return () => clearInterval(interval);
  }, [accessToken]);

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-stroke bg-white px-4 py-5 shadow-1 dark:border-stroke-dark dark:bg-gray-dark md:px-5 2xl:px-10">
      <button
        onClick={toggleSidebar}
        className="rounded-lg border px-1.5 py-1 dark:border-stroke-dark dark:bg-[#020D1A] hover:dark:bg-[#FFFFFF1A] lg:hidden"
      >
        <MenuIcon />
        <span className="sr-only">Toggle Sidebar</span>
      </button>

      {isMobile && (
        <Link href={"/"} className="ml-2 max-[430px]:hidden min-[375px]:ml-4">
          <Image
            src={"/images/user/user-03.png"} // Path relative to public/
            width={32}
            height={32}
            alt="User avatar"
            role="presentation"
          />
        </Link>
      )}

      <div className="max-xl:hidden">
        <Link 
          href={dashboardRoute}
          className="mb-0.5 text-heading-5 font-bold text-dark dark:text-white hover:text-primary transition-colors cursor-pointer"
        >
          Dashboard
        </Link>
      </div>

      <div className="flex flex-1 items-center justify-end gap-2 min-[375px]:gap-4">
        <div className="relative w-full max-w-[300px]">
          <input
            type="search"
            placeholder="Search"
            className="flex w-full items-center gap-3.5 rounded-full border bg-gray-200 py-3 pl-[53px] pr-5 outline-none transition-colors focus-visible:border-primary dark:border-dark-3 dark:bg-dark-2 dark:hover:border-dark-4 dark:hover:bg-dark-3 dark:hover:text-dark-6 dark:focus-visible:border-primary"
          />

          <SearchIcon className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 max-[1015px]:size-5" />
        </div>



        <Notification />

        <MessageDropdown />

        <div className="shrink-0 flex items-center gap-2">
          <UserInfo />
        </div>
      </div>
    </header>
  );
}