export function DashboardLoading() {
  return (
    <div className="space-y-6">
      {/* Overview Cards Loading */}
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4 2xl:gap-7.5">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-[10px] bg-white p-6 shadow-1 dark:bg-gray-dark"
          >
            <div className="animate-pulse">
              <div className="h-8 w-8 rounded-full bg-gray-200 dark:bg-dark-2"></div>
              <div className="mt-6 space-y-2">
                <div className="h-6 w-20 rounded bg-gray-200 dark:bg-dark-2"></div>
                <div className="h-4 w-32 rounded bg-gray-200 dark:bg-dark-2"></div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Loading */}
      <div className="grid grid-cols-12 gap-4 md:gap-6 2xl:gap-7.5">
        <div className="col-span-12 rounded-[10px] bg-white p-6 shadow-1 dark:bg-gray-dark xl:col-span-7">
          <div className="animate-pulse">
            <div className="h-6 w-32 rounded bg-gray-200 dark:bg-dark-2 mb-4"></div>
            <div className="h-64 rounded bg-gray-200 dark:bg-dark-2"></div>
          </div>
        </div>

        <div className="col-span-12 rounded-[10px] bg-white p-6 shadow-1 dark:bg-gray-dark xl:col-span-5">
          <div className="animate-pulse">
            <div className="h-6 w-24 rounded bg-gray-200 dark:bg-dark-2 mb-4"></div>
            <div className="h-64 rounded bg-gray-200 dark:bg-dark-2"></div>
          </div>
        </div>

        <div className="col-span-12 rounded-[10px] bg-white p-6 shadow-1 dark:bg-gray-dark xl:col-span-5">
          <div className="animate-pulse">
            <div className="h-6 w-28 rounded bg-gray-200 dark:bg-dark-2 mb-4"></div>
            <div className="h-64 rounded bg-gray-200 dark:bg-dark-2"></div>
          </div>
        </div>

        <div className="col-span-12 rounded-[10px] bg-white p-6 shadow-1 dark:bg-gray-dark xl:col-span-4">
          <div className="animate-pulse">
            <div className="h-6 w-32 rounded bg-gray-200 dark:bg-dark-2 mb-4"></div>
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-full bg-gray-200 dark:bg-dark-2"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-24 rounded bg-gray-200 dark:bg-dark-2"></div>
                    <div className="h-3 w-32 rounded bg-gray-200 dark:bg-dark-2"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
} 