import React from "react";

export function Timeline({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <ul className={`timeline timeline-vertical ${className}`}>{children}</ul>;
}

export function TimelineItem({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <li className={`relative pl-8 ${className}`}>
    <span className="absolute left-0 top-2 w-3 h-3 rounded-full bg-blue-500"></span>
    {children}
  </li>;
} 