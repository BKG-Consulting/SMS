"use client";

import Image from "next/image";
import Link from "next/link";
import { Notification } from "./notification";
import { MessageDropdown } from "./messages";
import { UserInfo } from "./user-info";
import { useAuth } from "@/context/auth-context";
import { usePermissions } from "@/context/permission-context";
import { useTenant } from "@/context/tenant-context";
import { useEffect, useState } from "react";
import { NAV_DATA } from "../sidebar/data";

export function Header() {
  const { user, hasAnyRole, isSuperAdmin, getLoginDestination } = useAuth();
  const { hasPermission, loading: permissionsLoading } = usePermissions();
  const { branding, tenant } = useTenant();
  const [navOpen, setNavOpen] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  // Debug logging
  console.log('Header - Debug info:', {
    hasUser: !!user,
    isSuperAdmin,
    permissionsLoading,
    userRolesCount: user?.userRoles?.length || 0,
    userDepartmentRolesCount: user?.userDepartmentRoles?.length || 0
  });
  
  const canAccess = (roles?: string[], permissions?: string[]) => {
    // If no roles or permissions specified, allow access
    if ((!roles || roles.length === 0) && (!permissions || permissions.length === 0)) return true;
    
    // Super admin bypass - if user is super admin, allow access regardless of permissions
    if (isSuperAdmin) return true;
    
    // If permissions are still loading, be conservative and show basic navigation
    if (permissionsLoading) {
      // Allow access based on roles only during loading
      if (roles && roles.length > 0) {
        return hasAnyRole(roles);
      }
      // If no roles specified, allow access during loading
      return true;
    }
    
    // Check roles first (backward compatibility)
    if (roles && roles.length > 0) {
      if (hasAnyRole(roles)) return true;
    }
    
    // Check permissions
    if (permissions && permissions.length > 0) {
      // User needs to have ALL specified permissions (AND logic)
      return permissions.every(permission => hasPermission(permission));
    }
    
    return false;
  };

  const getNavHref = (item: any) => {
    if (item.title === "Dashboard") {
      if (isSuperAdmin) return "/tables"; // Super admins should go to institutions management
      if (!item.url || item.url === "") return getLoginDestination();
    }
    return item.url || "/" + item.title.toLowerCase().replace(/ /g, "-");
  };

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
          
          {/* Top Row: Tenant Name */}
          <div className="hidden lg:flex items-center justify-center py-2 border-b border-gray-100 dark:border-gray-700">
            <Link href="/" className="group transition-all duration-300">
              <span 
                className="text-xl font-bold tracking-tight transition-colors duration-300" 
                style={{ color: branding.primaryColor || '#2563eb' }}
                title={tenant?.name || 'Dual Dimension Consulting'}
              >
                {tenant?.name || 'Dual Dimension Consulting'}
              </span>
            </Link>
          </div>

          {/* Main Header Row */}
          <div className="flex h-14 items-center justify-between">
            
            {/* Left: Mobile Menu Button */}
            <div className="flex items-center lg:hidden">
              <button
                className="inline-flex items-center justify-center p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:text-gray-400 dark:hover:text-gray-200 dark:hover:bg-gray-800 dark:focus:ring-offset-gray-900 transition-all duration-200"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-expanded={mobileMenuOpen}
              >
                <span className="sr-only">Open main menu</span>
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                </svg>
              </button>
              
              {/* Mobile Tenant Name */}
              <div className="ml-3 sm:hidden">
                <span 
                  className="text-lg font-bold tracking-tight truncate max-w-[150px] block" 
                  style={{ color: branding.primaryColor || '#2563eb' }}
                  title={tenant?.name || 'Dual Dimension Consulting'}
                >
                  {tenant?.name || 'Dual Dimension Consulting'}
                </span>
              </div>
            </div>

            {/* Center: Navigation - Full Width on Desktop */}
            <nav className="hidden lg:flex items-center space-x-2 flex-1 justify-center">
              {NAV_DATA.flatMap(section =>
                section.items.filter(item => canAccess(item.roles, item.permissions)).map(item => {
                  if (item.items && item.items.length > 0) {
                    return (
                      <div key={item.title} className="relative nav-dropdown">
                        <button
                          className="inline-flex items-center px-4 py-2.5 text-sm font-medium text-gray-700 rounded-lg hover:text-blue-600 hover:bg-blue-50 active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:text-gray-300 dark:hover:text-white dark:hover:bg-gray-800/60 transition-all duration-300"
                          onClick={() => setNavOpen(navOpen === item.title ? null : item.title)}
                          aria-expanded={navOpen === item.title}
                        >
                          {item.title}
                          <svg className="ml-2 h-4 w-4 transition-transform duration-200" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                          </svg>
                        </button>
                        {navOpen === item.title && (
                          <div className="absolute top-full left-0 mt-1 w-56 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-2 z-50">
                            {item.items.filter(sub => canAccess(sub.roles, sub.permissions)).map(sub => (
                              <Link
                                key={sub.title}
                                href={sub.url}
                                className="block px-4 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white transition-colors duration-200"
                                onClick={() => setNavOpen(null)}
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
                      className="inline-flex items-center px-4 py-2.5 text-sm font-medium text-gray-700 rounded-lg hover:text-blue-600 hover:bg-blue-50 active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:text-gray-300 dark:hover:text-white dark:hover:bg-gray-800/60 transition-all duration-300"
                    >
                      {item.title}
                    </Link>
                  );
                })
              )}
            </nav>

            {/* Right: User Actions */}
            <div className="flex items-center space-x-4">
              <Notification />
              <MessageDropdown />
              <UserInfo />
            </div>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden mobile-menu-container">
            <div className="px-2 pt-2 pb-3 space-y-1 bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700">
              {NAV_DATA.flatMap(section =>
                section.items.filter(item => canAccess(item.roles, item.permissions)).map(item => {
                  if (item.items && item.items.length > 0) {
                    return (
                      <div key={item.title}>
                        <button
                          className="w-full text-left px-3 py-2 text-base font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-700 dark:text-gray-300 dark:hover:bg-gray-700 dark:hover:text-white transition-colors duration-200"
                          onClick={() => setNavOpen(navOpen === item.title ? null : item.title)}
                        >
                          <div className="flex items-center justify-between">
                            {item.title}
                            <svg className="h-4 w-4 transition-transform duration-200" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                            </svg>
                          </div>
                        </button>
                        {navOpen === item.title && (
                          <div className="ml-4 space-y-1 border-l-2 border-gray-200 dark:border-gray-700 pl-4">
                            {item.items.filter(sub => canAccess(sub.roles, sub.permissions)).map(sub => (
                              <Link
                                key={sub.title}
                                href={sub.url}
                                className="block rounded-lg px-3 py-2 text-sm text-gray-600 hover:bg-blue-50 hover:text-blue-700 dark:text-gray-400 dark:hover:bg-gray-800/60 dark:hover:text-white transition-all duration-300"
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
                      className="block rounded-lg px-3 py-2.5 text-base font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-700 active:scale-95 dark:text-gray-300 dark:hover:bg-gray-800/60 dark:hover:text-white transition-all duration-300"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {item.title}
                    </Link>
                  );
                })
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
