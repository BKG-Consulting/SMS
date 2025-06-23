import React from "react";
import { Dialog, DialogContent, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { TiptapToolbar } from "./TiptapToolbar";
import { EditorContent } from "@tiptap/react";

export function CreateAuditProgramModal({
  open,
  onOpenChange,
  onSubmit,
  form,
  setForm,
  formError,
  creating,
  editor,
  toolbarProps,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (e: React.FormEvent) => void;
  form: { title: string; objectives: string };
  setForm: React.Dispatch<React.SetStateAction<{ title: string; objectives: string }>>;
  formError: string | null;
  creating: boolean;
  editor: any;
  toolbarProps: any;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="!max-w-full sm:!max-w-full w-full">
        <DialogTitle>Create New Audit Program</DialogTitle>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label htmlFor="program-title">Title <span className="text-red-500">*</span></Label>
            <Input
              id="program-title"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              required
              placeholder="Enter program title"
            />
          </div>
          <div>
            <Label className="block mb-2 font-medium text-gray-700 text-sm">Objectives <span className="text-red-500">*</span></Label>
            <div className="border border-gray-300 rounded-lg shadow-sm">
              <TiptapToolbar editor={editor} {...toolbarProps} />
              <EditorContent editor={editor} className="prose prose-sm sm:prose-base prose-ul:list-disc prose-ol:list-decimal prose-li:ml-6 focus:outline-none min-h-[120px] p-4 border border-gray-300 rounded-b-lg bg-white" />
            </div>
          </div>
          {formError && <div className="text-red-500 text-sm">{formError}</div>}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={creating}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
} 