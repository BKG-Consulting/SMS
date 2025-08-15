"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { toast } from "react-toastify";
import { FeedbackTable } from "./FeedbackTable";
import { FeedbackFormModal } from "./FeedbackFormModal";
import { Department } from "@/types/institution";
import { useAuth } from "@/context/auth-context";
import { feedbackService } from "@/api/feedbackService";
import { RequireNotSuperAdmin } from '@/components/RequireNotSuperAdmin';

export interface Feedback {
  id: string;
  origin: "INTERNAL" | "EXTERNAL";
  category: string;
  subject: string;
  source: "ANONYMOUS" | "USER" | "OTHER";
  sourceDetail?: string;
  departmentId?: string | null;
  department?: Department | null;
  rating?: number | null;
  message: string;
  createdById?: string | null;
  createdBy?: { id: string; firstName: string; lastName: string; email: string } | null;
  createdAt: string;
}

export default function FeedbackPage() {
  const { accessToken } = useAuth();
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  // Fetch feedbacks
  useEffect(() => {
    async function fetchFeedbacks() {
      if (!accessToken) return;
      setLoading(true);
      setError(null);
      try {
        const data = await feedbackService.getFeedbacks(accessToken);
        setFeedbacks(data);
      } catch (err: any) {
        setError(err.message || "Failed to fetch feedback");
      } finally {
        setLoading(false);
      }
    }
    fetchFeedbacks();
  }, [accessToken, modalOpen]);

  // Fetch departments for select
  useEffect(() => {
    async function fetchDepartments() {
      if (!accessToken) return;
      try {
        const data = await feedbackService.getDepartments(accessToken);
        setDepartments(data);
      } catch (err) {
        // Ignore for now
      }
    }
    fetchDepartments();
  }, [accessToken]);

  return (
    <RequireNotSuperAdmin>
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Feedback</h1>
          <Button onClick={() => setModalOpen(true)} className="bg-cyan-600 hover:bg-cyan-700 text-white font-semibold rounded-lg shadow">
            Add Feedback
          </Button>
        </div>
        <FeedbackTable
          feedbacks={feedbacks}
          loading={loading}
          error={error}
        />
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="max-w-lg w-full p-0 bg-white dark:bg-gray-900">
            <FeedbackFormModal
              departments={departments}
              onSuccess={() => {
                setModalOpen(false);
                toast.success("Feedback submitted successfully!");
              }}
              onCancel={() => setModalOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </div>
    </RequireNotSuperAdmin>
  );
} 