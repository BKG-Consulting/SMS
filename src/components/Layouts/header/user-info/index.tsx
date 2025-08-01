"use client";

import { ChevronUpIcon } from "@/assets/icons";
import {
  Dropdown,
  DropdownContent,
  DropdownTrigger,
} from "@/components/ui/dropdown";
import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { LogOutIcon, SettingsIcon, UserIcon, DashboardIcon } from "./icons";
import { useAuth } from "@/context/auth-context";
import { getDashboardRoute } from "@/utils/institutionUtils";
import { ConfirmationModal } from "@/components/ui/confirmation-modal";

export function UserInfo() {
  const [isOpen, setIsOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const { user, logout } = useAuth();

  // Get user roles for dashboard routing
  const userRoles = user?.roles?.map((r: { name: string }) => r.name) || [];
  const dashboardRoute = getDashboardRoute(user);

  // Fallbacks if user is not loaded yet
  const name = user?.firstName && user?.lastName
    ? `${user.firstName} ${user.lastName}`
    : user?.name || "User";
  const email = user?.email || "";
  const img = user?.img || "/images/user/user-03.png";

  const handleLogoutClick = () => {
    setIsOpen(false);
    setShowLogoutConfirm(true);
  };

  const handleLogoutConfirm = () => {
    logout();
  };

  return (
    <>
      <Dropdown isOpen={isOpen} setIsOpen={setIsOpen}>
        <DropdownTrigger className="rounded align-middle outline-none ring-primary ring-offset-2 focus-visible:ring-1 dark:ring-offset-gray-dark px-2 py-1 font-medium text-dark dark:text-dark-6 max-w-full">
          <span className="sr-only">My Account</span>
          <span className="truncate max-w-[120px] sm:max-w-[160px]">{name}</span>
          <ChevronUpIcon
            aria-hidden
            className={cn(
              "rotate-180 transition-transform ml-1 flex-shrink-0",
              isOpen && "rotate-0",
            )}
            strokeWidth={1.5}
          />
        </DropdownTrigger>

        <DropdownContent
          className="border border-stroke bg-white shadow-md dark:border-dark-3 dark:bg-gray-dark w-72 max-w-[calc(100vw-2rem)] mr-2 mt-1"
          align="end"
        >
          <h2 className="sr-only">User information</h2>

          <div className="px-5 py-3.5">
            <div className="mb-2 text-base font-medium leading-none text-dark dark:text-white truncate">
              {name}
            </div>
            <div className="leading-none text-gray-6 truncate text-sm">{email}</div>
          </div>

          <hr className="border-[#E8E8E8] dark:border-dark-3" />

          <div className="p-2 text-base text-[#4B5563] dark:text-dark-6 [&>*]:cursor-pointer">
            <Link
              href={dashboardRoute}
              onClick={() => setIsOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-[9px] hover:bg-gray-200 hover:text-dark dark:hover:bg-dark-3 dark:hover:text-white"
            >
              <DashboardIcon className="flex-shrink-0" />
              <span className="mr-auto text-base font-medium truncate">Dashboard</span>
            </Link>

            <Link
              href={"/profile"}
              onClick={() => setIsOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-[9px] hover:bg-gray-200 hover:text-dark dark:hover:bg-dark-3 dark:hover:text-white"
            >
              <UserIcon className="flex-shrink-0" />
              <span className="mr-auto text-base font-medium truncate">View profile</span>
            </Link>

            <Link
              href={"/pages/settings"}
              onClick={() => setIsOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-[9px] hover:bg-gray-200 hover:text-dark dark:hover:bg-dark-3 dark:hover:text-white"
            >
              <SettingsIcon className="flex-shrink-0" />
              <span className="mr-auto text-base font-medium truncate">
                Account Settings
              </span>
            </Link>
          </div>

          <hr className="border-[#E8E8E8] dark:border-dark-3" />

          <div className="p-2 text-base text-[#4B5563] dark:text-dark-6">
            <button
              className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-[9px] hover:bg-gray-200 hover:text-dark dark:hover:bg-dark-3 dark:hover:text-white"
              onClick={handleLogoutClick}
            >
              <LogOutIcon className="flex-shrink-0" />
              <span className="text-base font-medium">Log out</span>
            </button>
          </div>
        </DropdownContent>
      </Dropdown>

      <ConfirmationModal
        isOpen={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={handleLogoutConfirm}
        title="Confirm Logout"
        description="Are you sure you want to log out? You will be redirected to the sign-in page."
        confirmText="Log Out"
        cancelText="Cancel"
        variant="warning"
      />
    </>
  );
}