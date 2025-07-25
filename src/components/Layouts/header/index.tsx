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
import { useTenant } from "@/context/tenant-context";
import { useEffect, useState } from "react";
import { getDashboardRoute } from "@/utils/institutionUtils";

export function Header() {
  const { toggleSidebar, isMobile, isOpen } = useSidebarContext();
  const { user, loading } = useAuth(); // <-- get user and accessToken
  const { branding } = useTenant();

  // Always render the header structure
  // Only use user/loading for user-specific elements below
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-stroke bg-white px-4 py-3 shadow-1 dark:border-stroke-dark dark:bg-gray-dark md:px-5 xl:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          className="rounded-lg border px-2 py-1.5 dark:border-stroke-dark dark:bg-[#020D1A] hover:dark:bg-[#FFFFFF1A] hover:bg-gray-50 transition-colors xl:hidden"
          title={isOpen ? "Close sidebar" : "Open sidebar"}
        >
          <MenuIcon />
          <span className="sr-only">Toggle Sidebar</span>
        </button>

        {isMobile && (
          <Link href={"/"} className="ml-1">
            {branding.logoUrl && branding.logoUrl !== '/images/default-logo.png' ? (
              <Image
                src={branding.logoUrl}
                width={28}
                height={28}
                alt={`${branding.name} logo`}
                className="object-contain rounded"
              />
            ) : (
              <Image
                src={"/images/user/user-03.png"} // Path relative to public/
                width={28}
                height={28}
                alt="User avatar"
                role="presentation"
              />
            )}
          </Link>
        )}
      </div>

      <div className="hidden lg:block">
        <Link 
          href={getDashboardRoute(user)}
          className="text-lg font-bold text-dark dark:text-white hover:text-primary transition-colors cursor-pointer"
          style={{ color: branding.primaryColor }}
        >
          {branding.name} Dashboard
        </Link>
      </div>

      <div className="flex flex-1 items-center justify-end gap-2 min-[375px]:gap-3">
        <div className="relative w-full max-w-[250px] lg:max-w-[300px]">
          <input
            type="search"
            placeholder="Search"
            className="flex w-full items-center gap-3.5 rounded-full border bg-gray-200 py-2 pl-[45px] pr-4 text-sm outline-none transition-colors focus-visible:border-primary dark:border-dark-3 dark:bg-dark-2 dark:hover:border-dark-4 dark:hover:bg-dark-3 dark:hover:text-dark-6 dark:focus-visible:border-primary"
          />

          <SearchIcon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4" />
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