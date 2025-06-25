import type { IconProps } from "@/types/icon-props";

export function MessageIcon(props: IconProps) {
  return (
    <svg width={20} height={20} viewBox="0 0 20 20" fill="none" {...props}>
      <rect x="2" y="4" width="16" height="12" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M4 6l6 5 6-5" stroke="currentColor" strokeWidth="1.5" fill="none" />
    </svg>
  );
} 