import React from "react";

export function SidebarSkeleton() {
  return (
    <aside className="max-w-[290px] border-r bg-gray-50 dark:bg-gray-900 h-screen flex flex-col py-10 pl-[25px] pr-[7px] animate-pulse">
      <div className="mb-8 flex items-center">
        <div className="h-10 w-10 bg-gray-200 dark:bg-gray-700 rounded-full flex items-center justify-center text-gray-400 dark:text-gray-500 font-bold text-xl">
          {/* Placeholder icon or initials */}
          <svg width="24" height="24" fill="none" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10" fill="currentColor" opacity="0.15" />
            <text x="12" y="16" textAnchor="middle" fontSize="10" fill="currentColor">TN</text>
          </svg>
        </div>
        <div className="ml-3 h-6 w-24 bg-gray-200 dark:bg-gray-700 rounded" />
      </div>
      <div className="flex-1">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="mb-4 h-6 w-3/4 bg-gray-200 dark:bg-gray-700 rounded" />
        ))}
      </div>
    </aside>
  );
} 