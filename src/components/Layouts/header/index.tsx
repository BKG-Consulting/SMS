"use client";

import Image from "next/image";
import Link from "next/link";
import { Notification } from "./notification";
import { MessageDropdown } from "./messages";
import { UserInfo } from "./user-info";
import { useAuth } from "@/context/auth-context";
import { useTenant } from "@/context/tenant-context";
import { useEffect, useState } from "react";
import { getDashboardRoute } from "@/utils/institutionUtils";
import { NAV_DATA } from "../sidebar/data";
import { isSuperAdmin } from "@/utils/roleUtils";
import { Logo } from "@/components/logo";

export function Header() {
  const { user } = useAuth();
  const { branding } = useTenant();
  const [navOpen, setNavOpen] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const userRoles = user?.roles?.map((r: any) => (typeof r === "string" ? r : r.name)?.trim().toUpperCase()) || [];

  // Helper: check if user can see a nav item
  const canAccess = (roles?: string[]) => {
    if (!roles || roles.length === 0) return true;
    return roles.some(role => userRoles.includes(role.toUpperCase()));
  };

  // Helper: get nav href (dashboard is dynamic)
  const getNavHref = (item: any) => {
    if (item.title === "Dashboard") {
      if (isSuperAdmin(user)) return "/admin";
      if (!item.url || item.url === "") return getDashboardRoute(user);
    }
    return item.url || "/" + item.title.toLowerCase().replace(/ /g, "-");
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest('.nav-dropdown') && !target.closest('.mobile-menu-container')) {
        setNavOpen(null);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-gray-200/80 bg-white/95 backdrop-blur-md supports-[backdrop-filter]:bg-white/75 shadow-sm dark:border-gray-800/40 dark:bg-gray-900/95 dark:supports-[backdrop-filter]:bg-gray-900/75">
        <div className="mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            
            {/* Left: Logo and Brand */}
            <div className="flex items-center min-w-0 flex-1 lg:flex-none">
              <Link href="/" className="flex items-center space-x-3 mr-4 lg:mr-8 min-w-0">
                <div className="flex-shrink-0">
                  <Logo logoUrl={branding.logoUrl} tenantName={branding.name} />
                </div>
                <div className="hidden sm:block min-w-0">
                  <span 
                    className="text-lg font-bold tracking-tight truncate" 
                    style={{ color: branding.primaryColor || '#2563eb' }}
                  >
                    {branding.name}
                  </span>
                </div>
              </Link>

              {/* Mobile menu button */}
              <button
                className="lg:hidden inline-flex items-center justify-center p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:bg-gray-800 dark:focus:ring-offset-gray-900 transition-all duration-200"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-expanded={mobileMenuOpen}
              >
                <span className="sr-only">Open main menu</span>
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                </svg>
              </button>
            </div>

            {/* Center: Desktop Navigation */}
            <nav className="hidden lg:flex items-center space-x-1 flex-1 justify-center">
              {NAV_DATA.flatMap(section =>
                section.items.filter(item => canAccess(item.roles)).map(item => {
                  if (item.items && item.items.length > 0) {
                    // Dropdown for subitems
                    return (
                      <div key={item.title} className="relative nav-dropdown">
                        <button
                          className="inline-flex items-center px-4 py-2.5 text-sm font-medium text-gray-700 rounded-lg hover:text-gray-900 hover:bg-gray-50/80 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-blue-50/50 dark:text-gray-300 dark:hover:text-white dark:hover:bg-gray-800/60 dark:focus:bg-gray-800/40 transition-all duration-200"
                          onClick={() => setNavOpen(navOpen === item.title ? null : item.title)}
                          onBlur={() => setTimeout(() => setNavOpen(null), 150)}
                        >
                          <span className="font-medium">{item.title}</span>
                          <svg 
                            className={`ml-2 h-4 w-4 transition-transform duration-200 ${navOpen === item.title ? 'rotate-180' : ''}`} 
                            fill="none" 
                            stroke="currentColor" 
                            strokeWidth="2" 
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                          </svg>
                        </button>
                        {navOpen === item.title && (
                          <div className="absolute left-0 z-50 mt-2 w-56 origin-top-left rounded-xl bg-white shadow-lg ring-1 ring-black/5 focus:outline-none dark:bg-gray-800 dark:ring-white/10 border border-gray-100 dark:border-gray-700">
                            <div className="py-2">
                              {item.items.filter(sub => canAccess(sub.roles)).map(sub => (
                                <Link
                                  key={sub.title}
                                  href={sub.url}
                                  className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-700/50 dark:hover:text-white transition-colors duration-150 first:rounded-t-lg last:rounded-b-lg"
                                  onClick={() => setNavOpen(null)}
                                >
                                  {sub.title}
                                </Link>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  }
                  
                  // Single nav item
                  return (
                    <Link
                      key={item.title}
                      href={getNavHref(item)}
                      className="inline-flex items-center px-4 py-2.5 text-sm font-medium text-gray-700 rounded-lg hover:text-gray-900 hover:bg-gray-50/80 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:bg-blue-50/50 dark:text-gray-300 dark:hover:text-white dark:hover:bg-gray-800/60 dark:focus:bg-gray-800/40 transition-all duration-200"
                    >
                      <span className="font-medium">{item.title}</span>
                    </Link>
                  );
                })
              )}
            </nav>

            {/* Right: Action Items */}
            <div className="flex items-center justify-end space-x-1 sm:space-x-2 min-w-0 flex-1 lg:flex-none">
              {/* Notifications - using your existing component */}
              <div className="relative">
                <Notification />
              </div>

              {/* Messages - using your existing component */}
              <div className="relative">
                <MessageDropdown />
              </div>

              {/* Divider */}
              <div className="hidden sm:block w-px h-6 bg-gray-300 dark:bg-gray-600 mx-2"></div>

              {/* User Info - using your existing component */}
              <div className="relative">
                <UserInfo />
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden mobile-menu-container">
            <div className="border-t border-gray-200/80 bg-white/95 backdrop-blur-md px-4 py-4 shadow-lg dark:border-gray-700/50 dark:bg-gray-900/95">
              <div className="space-y-2">
                {NAV_DATA.flatMap(section =>
                  section.items.filter(item => canAccess(item.roles)).map(item => {
                    if (item.items && item.items.length > 0) {
                      return (
                        <div key={item.title} className="space-y-1">
                          <button
                            className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-base font-medium text-gray-700 hover:bg-gray-50/80 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:text-gray-300 dark:hover:bg-gray-800/60 dark:hover:text-white transition-all duration-200"
                            onClick={() => setNavOpen(navOpen === item.title ? null : item.title)}
                          >
                            <span>{item.title}</span>
                            <svg 
                              className={`h-4 w-4 transition-transform duration-200 ${navOpen === item.title ? 'rotate-180' : ''}`} 
                              fill="none" 
                              stroke="currentColor" 
                              strokeWidth="2" 
                              viewBox="0 0 24 24"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                          {navOpen === item.title && (
                            <div className="ml-4 space-y-1 border-l-2 border-gray-200 dark:border-gray-700 pl-4">
                              {item.items.filter(sub => canAccess(sub.roles)).map(sub => (
                                <Link
                                  key={sub.title}
                                  href={sub.url}
                                  className="block rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-gray-50/80 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-800/60 dark:hover:text-white transition-all duration-200"
                                  onClick={() => {
                                    setMobileMenuOpen(false);
                                    setNavOpen(null);
                                  }}
                                >
                                  {sub.title}
                                </Link>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    }
                    
                    return (
                      <Link
                        key={item.title}
                        href={getNavHref(item)}
                        className="block rounded-lg px-3 py-2.5 text-base font-medium text-gray-700 hover:bg-gray-50/80 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:text-gray-300 dark:hover:bg-gray-800/60 dark:hover:text-white transition-all duration-200"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {item.title}
                      </Link>
                    );
                  })
                )}
              </div>

              {/* Mobile action items - removed search */}
              <div className="mt-4 pt-4 border-t border-gray-200/80 dark:border-gray-700/50">
                <div className="text-center text-sm text-gray-500 dark:text-gray-400">
                  All actions available above
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Mobile menu backdrop */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 z-30 bg-black/20 backdrop-blur-sm lg:hidden" 
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
    </>
  );
}