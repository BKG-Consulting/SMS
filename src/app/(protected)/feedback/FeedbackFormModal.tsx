import React, { useState } from "react";
import { Department } from "@/types/institution";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Star } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { feedbackService, FeedbackCreatePayload } from "@/api/feedbackService";

interface FeedbackFormModalProps {
  departments: Department[];
  onSuccess: () => void;
  onCancel: () => void;
}

export const FeedbackFormModal: React.FC<FeedbackFormModalProps> = ({ departments, onSuccess, onCancel }) => {
  const { accessToken, user } = useAuth();
  const [form, setForm] = useState<FeedbackCreatePayload>({
    origin: "INTERNAL",
    category: "",
    subject: "",
    source: "USER",
    sourceDetail: "",
    departmentId: "",
    rating: 0,
    message: ""
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSourceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, source: e.target.value as FeedbackCreatePayload["source"], sourceDetail: "" }));
  };

  const handleRating = (rating: number) => {
    setForm((prev) => ({ ...prev, rating }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (!accessToken) {
        setError("Authentication token not available");
        setSubmitting(false);
        return;
      }
      if (!form.category || !form.subject || !form.message || !form.origin || !form.source || form.rating < 1) {
        setError("Please fill all required fields and provide a rating.");
        setSubmitting(false);
        return;
      }
      const payload: FeedbackCreatePayload = {
        ...form,
        rating: form.rating,
        departmentId: form.departmentId || undefined,
        sourceDetail: form.source === "OTHER" ? form.sourceDetail : undefined,
      };
      await feedbackService.createFeedback(accessToken, payload);
      onSuccess();
    } catch (err: any) {
      setError(err.message || "Failed to submit feedback");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="p-6 space-y-5">
      <h2 className="text-xl font-semibold mb-2 text-gray-900 dark:text-white">Submit Feedback</h2>
      {error && <div className="text-red-600 text-sm mb-2">{error}</div>}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="origin">Origin *</Label>
          <select
            id="origin"
            name="origin"
            value={form.origin}
            onChange={handleChange}
            className="w-full border-gray-300 rounded-md focus:ring-cyan-500"
            required
          >
            <option value="INTERNAL">Internal</option>
            <option value="EXTERNAL">External</option>
          </select>
        </div>
        <div>
          <Label htmlFor="category">Category *</Label>
          <Input
            id="category"
            name="category"
            value={form.category}
            onChange={handleChange}
            placeholder="e.g., Complaint, Suggestion"
            required
          />
        </div>
        <div>
          <Label htmlFor="subject">Subject *</Label>
          <Input
            id="subject"
            name="subject"
            value={form.subject}
            onChange={handleChange}
            placeholder="Short subject"
            required
          />
        </div>
        <div>
          <Label>Source *</Label>
          <div className="flex gap-3 mt-1">
            <label className="flex items-center gap-1">
              <input type="radio" name="source" value="ANONYMOUS" checked={form.source === "ANONYMOUS"} onChange={handleSourceChange} />
              Anonymous
            </label>
            <label className="flex items-center gap-1">
              <input type="radio" name="source" value="USER" checked={form.source === "USER"} onChange={handleSourceChange} />
              Myself
            </label>
            <label className="flex items-center gap-1">
              <input type="radio" name="source" value="OTHER" checked={form.source === "OTHER"} onChange={handleSourceChange} />
              Other
            </label>
          </div>
          {form.source === "OTHER" && (
            <Input
              className="mt-2"
              name="sourceDetail"
              value={form.sourceDetail}
              onChange={handleChange}
              placeholder="Specify source"
              required
            />
          )}
        </div>
        <div>
          <Label htmlFor="departmentId">Department Affected</Label>
          <select
            id="departmentId"
            name="departmentId"
            value={form.departmentId}
            onChange={handleChange}
            className="w-full border-gray-300 rounded-md focus:ring-cyan-500"
          >
            <option value="">Select department</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>{dept.name}</option>
            ))}
          </select>
        </div>
        <div>
          <Label>Service Rating *</Label>
          <div className="flex items-center gap-1 mt-1">
            {[1,2,3,4,5].map((star) => (
              <button
                type="button"
                key={star}
                onClick={() => handleRating(star)}
                className={star <= form.rating ? "text-yellow-400" : "text-gray-300"}
                aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
              >
                <Star className="h-5 w-5" fill={star <= form.rating ? "#facc15" : "none"} />
              </button>
            ))}
          </div>
        </div>
      </div>
      <div>
        <Label htmlFor="message">Message *</Label>
        <Textarea
          id="message"
          name="message"
          value={form.message}
          onChange={handleChange}
          placeholder="Describe your feedback..."
          rows={4}
          required
        />
      </div>
      <div className="flex gap-4 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} className="flex-1">Cancel</Button>
        <Button type="submit" className="flex-1 bg-cyan-600 hover:bg-cyan-700 text-white" disabled={submitting}>
          {submitting ? "Submitting..." : "Submit Feedback"}
        </Button>
      </div>
    </form>
  );
}; 