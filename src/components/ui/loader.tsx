const Loader = () => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white/80 dark:bg-gray-900/80">
      <svg className="animate-spin h-12 w-12 text-primary mb-4" viewBox="0 0 50 50">
        <circle
          className="opacity-20"
          cx="25"
          cy="25"
          r="20"
          stroke="currentColor"
          strokeWidth="5"
          fill="none"
        />
        <circle
          className="opacity-70"
          cx="25"
          cy="25"
          r="20"
          stroke="currentColor"
          strokeWidth="5"
          fill="none"
          strokeDasharray="31.4 188.4"
        />
      </svg>
      <span className="text-gray-700 dark:text-gray-200 text-lg font-medium tracking-wide animate-pulse">Loading...</span>
    </div>
  );
};

export default Loader; 