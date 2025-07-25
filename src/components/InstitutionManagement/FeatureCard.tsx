import React from "react";

export interface FeatureCardAction {
  label: string;
  onClick: () => void;
  variant?: "primary" | "secondary";
}

export interface FeatureCardProps {
  icon: React.ReactNode;
  iconBg: string;
  title: string;
  description: string;
  primaryActionLabel: string;
  onPrimaryAction: () => void;
  secondaryActions?: FeatureCardAction[];
  className?: string;
  branding?: any;
}

export const FeatureCard: React.FC<FeatureCardProps> = ({
  icon,
  iconBg,
  title,
  description,
  primaryActionLabel,
  onPrimaryAction,
  secondaryActions = [],
  className = "",
  branding,
}) => {
  return (
    <div className={`bg-white rounded-lg p-4 shadow-sm border border-gray-200 flex flex-col justify-between h-full ${className}`}>
      <div>
        <div className="flex items-center space-x-3 mb-3">
          <div className="p-2 rounded-lg" style={{ background: iconBg || branding?.primaryColor }}>
            {icon}
          </div>
          <h3 className="font-semibold text-sm" style={{ color: branding?.primaryColor || '#222' }}>{title}</h3>
        </div>
        <p className="text-xs mb-3" style={{ color: branding?.secondaryColor || '#666' }}>{description}</p>
      </div>
      <div className="flex gap-2">
        <button
          className="px-3 py-1.5 rounded text-xs font-medium transition-colors"
          style={{ background: iconBg, color: "#fff" }}
          onClick={onPrimaryAction}
        >
          {primaryActionLabel}
        </button>
        {secondaryActions.map((action, idx) => (
          <button
            key={idx}
            className={`px-2 py-1.5 rounded text-gray-600 hover:text-gray-900 text-xs ${action.variant === "primary" ? "font-semibold" : ""}`}
            onClick={action.onClick}
            type="button"
          >
            {action.label}
          </button>
        ))}
      </div>
    </div>
  );
};