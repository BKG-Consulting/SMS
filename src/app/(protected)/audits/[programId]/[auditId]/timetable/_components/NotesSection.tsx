import React from "react";

interface NotesSectionProps {
  value: string;
  onChange: (value: string) => void;
  maxLength?: number;
}

const NotesSection: React.FC<NotesSectionProps> = ({ value, onChange, maxLength = 1000 }) => (
  <div>
    <label className="block font-medium text-gray-700 mb-2">Notes</label>
    <textarea
      className="w-full min-h-[80px] rounded-lg border border-gray-200 p-3 text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-200"
      placeholder="Add any notes relevant to the audit timetable..."
      value={value || ""}
      onChange={e => onChange(e.target.value)}
      maxLength={maxLength}
    />
    <div className="text-xs text-gray-400 mt-1">{(value || "").length}/{maxLength} characters</div>
  </div>
);

export default NotesSection; 