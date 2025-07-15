import React from "react";

export function SidebarSkeleton() {
  return (
    <aside className="max-w-[290px] border-r bg-white dark:bg-gray-dark h-screen flex flex-col py-10 pl-[25px] pr-[7px] animate-pulse">
      <div className="mb-8 flex items-center">
        <div className="h-10 w-10 bg-gray-200 dark:bg-gray-700 rounded-full" />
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