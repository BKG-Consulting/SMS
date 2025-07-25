"use client";

import { SidebarSkeleton } from "./SidebarSkeleton";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV_DATA } from "./data";
import { ArrowLeftIcon, ChevronUp } from "./icons";
import { MenuItem } from "./menu-item";
import { useSidebarContext } from "./sidebar-context";
import { useAuth } from "@/context/auth-context";
import { useTenant } from "@/context/tenant-context";
import { getDashboardRoute } from "@/utils/institutionUtils";
import { MessageCircle } from "lucide-react";
import { isSuperAdmin } from '@/utils/roleUtils';



export function Sidebar() {
  // Only use auth for user-specific parts
  const { user, loading } = useAuth();
  const { branding } = useTenant();
  // Sidebar structure is always rendered
  const userRoles = user?.roles?.map((r: { name: string }) => (typeof r === "string" ? r : r.name)?.trim().toUpperCase()) || [];
  const pathname = usePathname();
  const { setIsOpen, isOpen, isMobile, toggleSidebar } = useSidebarContext();
  const [expandedItems, setExpandedItems] = useState<string[]>([]);

  // Debug: Log branding.logoUrl and branding object on the client
  useEffect(() => {
    console.log('Sidebar branding:', { logoUrl: branding.logoUrl, branding });
  }, [branding.logoUrl, branding]);

  // --- Robust scroll lock for mobile sidebar ---
  useEffect(() => {
    if (isMobile && isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isMobile, isOpen]);

  const toggleExpanded = (title: string) => {
    setExpandedItems((prev) => (prev.includes(title) ? [] : [title]));
  };

  useEffect(() => {
    NAV_DATA.some((section) => {
      return section.items.some((item) => {
        return item.items?.some((subItem) => {
          if (subItem.url === pathname) {
            if (!expandedItems.includes(item.title)) {
              toggleExpanded(item.title);
            }
            return true;
          }
        });
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <>
      {/* Mobile Overlay */}
      {isMobile && isOpen && (
        <div
          className="fixed inset-0 z-[99] bg-black/50 transition-opacity duration-300"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          // Responsive sidebar width and position
          "transition-all duration-300 ease-in-out z-[100] border-r bg-white dark:bg-gray-dark",
          isMobile
            ? cn(
                "fixed inset-y-0 left-0 w-full max-w-xs transform",
                isOpen ? "translate-x-0" : "-translate-x-full"
              )
            : cn(
                "sticky top-0 h-screen",
                isOpen ? "w-64" : "w-0 overflow-hidden"
              )
        )}
        aria-label="Main navigation"
        aria-hidden={!isOpen}
      >
        <div className="flex h-full flex-col py-10 pl-[25px] pr-[7px]">
          <div className="relative pr-4.5 mb-8 flex items-center">
            <Link
              href={"/"}
              onClick={() => isMobile && toggleSidebar()}
              className="px-0 py-2.5 min-[850px]:py-0 flex items-center"
            >
              {/* Use tenant context for branding */}
              <Logo logoUrl={branding.logoUrl} tenantName={branding.name} />
              <span className="ml-2 text-xl font-bold" style={{ color: branding.primaryColor }}>
                {branding.name}
              </span>
            </Link>
            {isMobile && (
              <button
                onClick={toggleSidebar}
                className="absolute left-3/4 right-4.5 top-1/2 -translate-y-1/2 text-right"
              >
                <span className="sr-only">Close Menu</span>
                <ArrowLeftIcon className="ml-auto size-7" />
              </button>
            )}
          </div>
          {/* Navigation */}
          <div className="custom-scrollbar mt-6 flex-1 overflow-y-auto pr-3 min-[850px]:mt-10">
            {NAV_DATA.map((section) => (
              <div key={section.label} className="mb-6">
                <h2 className="mb-5 text-xs font-semibold text-gray-400 uppercase tracking-wider dark:text-dark-6">
                  {section.label}
                </h2>
                <nav role="navigation" aria-label={section.label}>
                  <ul className="space-y-2">
                    {section.items
                      .map((item) => (
                        <li key={item.title}>
                          {item.items && item.items.length > 0 ? (
                            <div>
                              <MenuItem
                                isActive={item.items.some(
                                  ({ url }) => url === pathname,
                                )}
                                onClick={() => toggleExpanded(item.title)}
                              >
                                <item.icon
                                  className="w-6 h-6 shrink-0"
                                  aria-hidden="true"
                                  sidebar
                                  style={{ color: branding.primaryColor }}
                                />
                                <span>{item.title}</span>
                                <ChevronUp
                                  className={cn(
                                    "ml-auto rotate-180 transition-transform duration-200",
                                    expandedItems.includes(item.title) &&
                                      "rotate-0",
                                  )}
                                  aria-hidden="true"
                                />
                              </MenuItem>
                              {expandedItems.includes(item.title) && (
                                <ul
                                  className="ml-9 mr-0 space-y-1.5 pb-[15px] pr-0 pt-2"
                                  role="menu"
                                >
                                  {item.items.map((subItem) => (
                                        <li key={subItem.title} role="none">
                                          <MenuItem
                                            as="link"
                                            href={subItem.url}
                                            isActive={pathname === subItem.url}
                                          >
                                            <span>{subItem.title}</span>
                                          </MenuItem>
                                        </li>
                                      ))}
                                </ul>
                              )}
                            </div>
                          ) : (
                            (() => {
                              let href =
                                "url" in item
                                  ? item.url + ""
                                  : "/" +
                                    item.title
                                      .toLowerCase()
                                      .split(" ")
                                      .join("-");
                              if (item.title === "Dashboard") {
                                // You can use user for role-based routing if needed
                                if (isSuperAdmin(user)) {
                                  href = "/admin";
                                } else if (!item.url || item.url === "") {
                                  href = getDashboardRoute(user);
                                }
                              }
                              // Enhanced: Prevent non-SUPER_ADMIN from routing to SUPER_ADMIN-only routes
                              const isSuperAdminOnly = item.roles && item.roles.length === 1 && item.roles[0] === "SUPER_ADMIN";
                              const isUserSuperAdmin = userRoles.includes("SUPER_ADMIN");
                              if (isSuperAdminOnly && !isUserSuperAdmin) {
                                href = getDashboardRoute(user);
                              }
                              return (
                                <MenuItem
                                  className="flex items-center gap-3 py-3"
                                  as="link"
                                  href={href}
                                  isActive={pathname === href}
                                >                                    <item.icon
                                      className="w-6 h-6 shrink-0"
                                      aria-hidden="true"
                                      sidebar
                                      style={{ color: branding.primaryColor }}
                                    />
                                  <span>{item.title}</span>
                                </MenuItem>
                              );
                            })()
                          )}
                        </li>
                      ))}
                  </ul>
                </nav>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </>
  );
}