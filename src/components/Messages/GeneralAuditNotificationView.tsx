import { Bell } from "lucide-react";
import React from "react";

interface GeneralAuditNotificationViewProps {
  metadata: any;
}

const GeneralAuditNotificationView: React.FC<GeneralAuditNotificationViewProps> = ({ metadata }) => {
  if (!metadata) return null;
  const { header, body, footer } = metadata;
  return (
    <div className="flex flex-col gap-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
      {/* Header */}
      <div className="border-b border-blue-200 dark:border-blue-700 pb-3 mb-3">
        <div className="flex items-center gap-2 mb-2">
          <Bell className="h-5 w-5 text-blue-600" />
          <div className="text-lg font-bold text-blue-900 dark:text-blue-100">General Audit Notification</div>
        </div>
        {header?.program && (
          <div className="text-sm font-semibold text-blue-800 dark:text-blue-200">
            Programme: <span className="font-normal">{header.program}</span>
          </div>
        )}
        {header?.auditNo && (
          <div className="text-sm font-semibold text-blue-800 dark:text-blue-200">
            Audit No: <span className="font-normal">{header.auditNo}</span>
          </div>
        )}
        {header?.dates && (
          <div className="text-sm font-semibold text-blue-800 dark:text-blue-200">
            Dates: <span className="font-normal">{header.dates}</span>
          </div>
        )}
      </div>
      {/* Body */}
      <div className="text-gray-800 dark:text-gray-100 whitespace-pre-line text-sm leading-relaxed">
        {body}
      </div>
      {/* Footer */}
      {footer && (
        <div className="mt-4 pt-3 border-t border-blue-200 dark:border-blue-700 text-xs text-blue-600 dark:text-blue-300 whitespace-pre-line font-medium">
          {footer}
        </div>
      )}
    </div>
  );
};

export default GeneralAuditNotificationView; 