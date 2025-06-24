"use client";

import { SearchIcon } from "@/assets/icons";
import Image from "next/image";
import Link from "next/link";
import { useSidebarContext } from "../sidebar/sidebar-context";
import { MenuIcon, MessageIcon } from "./icons";
import { Notification } from "./notification";

import { UserInfo } from "./user-info";
import { useAuth } from "@/context/auth-context"; // <-- import useAuth
import { useEffect, useState } from "react";

export function Header() {
  const { toggleSidebar, isMobile } = useSidebarContext();
  const { user, logout, accessToken } = useAuth(); // <-- get user, logout, and accessToken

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
        <h1 className="mb-0.5 text-heading-5 font-bold text-dark dark:text-white">
          Dashboard
        </h1>
        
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

        {/* Messages Icon with badge */}
        <Link href="/messages" className="relative grid size-12 place-items-center rounded-full border bg-gray-200 text-dark outline-none hover:text-primary focus-visible:border-primary focus-visible:text-primary dark:border-dark-4 dark:bg-dark-3 dark:text-white dark:focus-visible:border-primary">
          <span className="relative">
            <MessageIcon />
            {unreadCount > 0 && (
              <span
                className="absolute right-0 top-0 z-1 size-2 rounded-full bg-blue-600 ring-2 ring-gray-2 dark:ring-dark-3"
              >
                <span className="absolute inset-0 -z-1 animate-ping rounded-full bg-blue-600 opacity-75" />
              </span>
            )}
          </span>
          <span className="sr-only">View Messages</span>
        </Link>

        <div className="shrink-0 flex items-center gap-2">
          <UserInfo />
          {/* Logout Button */}
          <button
            onClick={logout}
            className="ml-2 rounded px-3 py-1 text-sm font-medium text-white bg-primary hover:bg-primary/80"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}