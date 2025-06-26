"use client";

import { useEffect, useState } from "react";
import { Wifi, WifiOff, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface ConnectionStatusProps {
  isConnected: boolean;
  isConnecting?: boolean;
  lastError?: string;
}

export function ConnectionStatus({ isConnected, isConnecting = false, lastError }: ConnectionStatusProps) {
  const [showDetails, setShowDetails] = useState(false);

  if (isConnecting) {
    return (
      <div className="flex items-center gap-2 text-yellow-600 dark:text-yellow-400">
        <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-current"></div>
        <span className="text-xs">Connecting...</span>
      </div>
    );
  }

  if (isConnected) {
    return (
      <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
        <Wifi className="h-3 w-3" />
        <span className="text-xs">Live</span>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setShowDetails(!showDetails)}
        className="flex items-center gap-2 text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300"
      >
        <WifiOff className="h-3 w-3" />
        <span className="text-xs">Offline</span>
        {lastError && <AlertCircle className="h-3 w-3" />}
      </button>
      
      {showDetails && lastError && (
        <div className="absolute top-6 right-0 w-64 p-2 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg shadow-lg z-10">
          <p className="text-xs text-red-700 dark:text-red-300">{lastError}</p>
        </div>
      )}
    </div>
  );
} 