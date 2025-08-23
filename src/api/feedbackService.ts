import { API_CONFIG } from "@/config/api";
import { Department } from "@/types/institution";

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

export type FeedbackCreatePayload = Omit<Feedback, "id" | "createdAt" | "createdBy" | "department" | "createdById"> & {
  sourceDetail?: string;
  departmentId?: string;
  rating: number;
};

class FeedbackService {
  private getHeaders(token: string) {
    return {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  }

  async getFeedbacks(token: string): Promise<Feedback[]> {
    try {
      const res = await fetch(`${API_CONFIG.BASE_URL}/feedback`, {
        headers: this.getHeaders(token),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error?.error?.message || "Failed to fetch feedback");
      }
      const data = await res.json();
      return data.feedbacks || [];
    } catch (error: any) {
      console.error("Error fetching feedbacks:", error);
      throw error;
    }
  }

  async createFeedback(token: string, payload: FeedbackCreatePayload): Promise<Feedback> {
    try {
      const res = await fetch(`${API_CONFIG.BASE_URL}/feedback`, {
        method: "POST",
        headers: this.getHeaders(token),
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error?.error?.message || "Failed to submit feedback");
      }
      const data = await res.json();
      return data.feedback;
    } catch (error: any) {
      console.error("Error creating feedback:", error);
      throw error;
    }
  }

  async getDepartments(token: string): Promise<Department[]> {
    try {
      const res = await fetch(`${API_CONFIG.BASE_URL}/departments`, {
        headers: this.getHeaders(token),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error?.error?.message || "Failed to fetch departments");
      }
      const data = await res.json();
      return data.departments || [];
    } catch (error: any) {
      console.error("Error fetching departments:", error);
      throw error;
    }
  }

  async getFeedbackById(token: string, id: string): Promise<Feedback> {
    try {
      const res = await fetch(`${API_CONFIG.BASE_URL}/feedback/${id}`, {
        headers: this.getHeaders(token),
      });
      if (!res.ok) {
        const error = await res.json().catch(() => ({}));
        throw new Error(error?.error?.message || "Failed to fetch feedback");
      }
      const data = await res.json();
      return data.feedback;
    } catch (error: any) {
      console.error("Error fetching feedback:", error);
      throw error;
    }
  }
}

export const feedbackService = new FeedbackService(); 