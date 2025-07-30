import { Textarea } from "@/components/ui/textarea";

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export const RichTextEditor = ({
  value,
  onChange,
  disabled = false,
  placeholder = "Enter your notes here..."
}: RichTextEditorProps) => {
  return (
    <Textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      placeholder={placeholder}
      className="min-h-[120px] resize-none"
    />
  );
}; 