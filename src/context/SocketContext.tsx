import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { Socket } from "socket.io-client";
import { getSocket, disconnectSocket } from "@/utils/socket";

interface SocketContextValue {
  socket: Socket | null;
}

const SocketContext = createContext<SocketContextValue>({ socket: null });

interface SocketProviderProps {
  url: string;
  token: string;
  children: React.ReactNode;
}

export function SocketProvider({ url, token, children }: SocketProviderProps) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const prevUrl = useRef<string | null>(null);
  const prevToken = useRef<string | null>(null);

  useEffect(() => {
    if (!url || !token) return;
    // Only reconnect if url or token changes
    if (prevUrl.current !== url || prevToken.current !== token) {
      disconnectSocket();
      const s = getSocket(url, token);
      setSocket(s);
      prevUrl.current = url;
      prevToken.current = token;
    }
    return () => {
      disconnectSocket();
      setSocket(null);
    };
  }, [url, token]);

  return (
    <SocketContext.Provider value={{ socket }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext).socket;
} 