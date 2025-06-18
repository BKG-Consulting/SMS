import React from 'react';
interface TextAreaGroupProps {
  label: string;
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  placeholder?: string;
  required?: boolean;
  error?: string;
  className?: string;
  disabled?: boolean;
}

const TextAreaGroup: React.FC<TextAreaGroupProps> = ({
  label, name, value, onChange, placeholder, required, error, className, disabled
}) => {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={name} className="font-medium">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <textarea
        id={name}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        className={`border rounded-md p-2 resize-y min-h-[100px] ${className || ''}`}
      />
      {error && <span className="text-red-500 text-xs">{error}</span>}
    </div>
  );
};

export { TextAreaGroup };