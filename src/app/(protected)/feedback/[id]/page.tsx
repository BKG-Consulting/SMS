"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "react-toastify";
import { useAuth } from "@/context/auth-context";
import { feedbackService, Feedback } from "@/api/feedbackService";
import { RequireNotSuperAdmin } from '@/components/RequireNotSuperAdmin';
import { ArrowLeft, Calendar, User, Building, Star, MessageSquare } from "lucide-react";

export default function FeedbackDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { accessToken } = useAuth();
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchFeedback() {
      if (!accessToken || !id) return;
      setLoading(true);
      setError(null);
      try {
        const data = await feedbackService.getFeedbackById(accessToken, id as string);
        setFeedback(data);
      } catch (err: any) {
        setError(err.message || "Failed to fetch feedback");
        toast.error("Failed to load feedback details");
      } finally {
        setLoading(false);
      }
    }
    fetchFeedback();
  }, [accessToken, id]);

  const getOriginBadgeColor = (origin: string) => {
    switch (origin) {
      case "INTERNAL":
        return "bg-blue-100 text-blue-800";
      case "EXTERNAL":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getSourceBadgeColor = (source: string) => {
    switch (source) {
      case "USER":
        return "bg-purple-100 text-purple-800";
      case "ANONYMOUS":
        return "bg-orange-100 text-orange-800";
      case "OTHER":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${i < rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`}
      />
    ));
  };

  if (loading) {
    return (
      <RequireNotSuperAdmin>
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading feedback details...</p>
            </div>
          </div>
        </div>
      </RequireNotSuperAdmin>
    );
  }

  if (error || !feedback) {
    return (
      <RequireNotSuperAdmin>
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center">
              <p className="text-red-600 mb-4">{error || "Feedback not found"}</p>
              <Button onClick={() => router.push('/feedback')} className="bg-cyan-600 hover:bg-cyan-700">
                Back to Feedback
              </Button>
            </div>
          </div>
        </div>
      </RequireNotSuperAdmin>
    );
  }

  return (
    <RequireNotSuperAdmin>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <Button
              onClick={() => router.push('/feedback')}
              variant="outline"
              size="sm"
              className="flex items-center space-x-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Feedback</span>
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Feedback Details</h1>
              <p className="text-gray-600 dark:text-gray-400">View and respond to feedback submission</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-xl mb-2">{feedback.subject}</CardTitle>
                    <div className="flex items-center space-x-2 mb-4">
                      <Badge className={getOriginBadgeColor(feedback.origin)}>
                        {feedback.origin}
                      </Badge>
                      <Badge className={getSourceBadgeColor(feedback.source)}>
                        {feedback.source}
                      </Badge>
                      <Badge className="bg-cyan-100 text-cyan-800">
                        {feedback.category}
                      </Badge>
                    </div>
                  </div>
                  {feedback.rating && (
                    <div className="flex items-center space-x-1">
                      {renderStars(feedback.rating)}
                      <span className="ml-2 text-sm text-gray-600">({feedback.rating}/5)</span>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div>
                    <h3 className="text-lg font-semibold mb-2 flex items-center">
                      <MessageSquare className="w-5 h-5 mr-2" />
                      Message
                    </h3>
                    <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                      {feedback.message}
                    </p>
                  </div>

                  {feedback.sourceDetail && (
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Source Details</h3>
                      <p className="text-gray-700 dark:text-gray-300">{feedback.sourceDetail}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Feedback Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Feedback Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center space-x-3">
                  <Calendar className="w-5 h-5 text-gray-500" />
                  <div>
                    <p className="text-sm text-gray-600">Submitted</p>
                    <p className="font-medium">{formatDate(feedback.createdAt)}</p>
                  </div>
                </div>

                {feedback.department && (
                  <div className="flex items-center space-x-3">
                    <Building className="w-5 h-5 text-gray-500" />
                    <div>
                      <p className="text-sm text-gray-600">Department</p>
                      <p className="font-medium">{feedback.department.name}</p>
                    </div>
                  </div>
                )}

                {feedback.createdBy && (
                  <div className="flex items-center space-x-3">
                    <User className="w-5 h-5 text-gray-500" />
                    <div>
                      <p className="text-sm text-gray-600">Submitted by</p>
                      <p className="font-medium">
                        {feedback.createdBy.firstName} {feedback.createdBy.lastName}
                      </p>
                      <p className="text-sm text-gray-500">{feedback.createdBy.email}</p>
                    </div>
                  </div>
                )}

                {feedback.source === "ANONYMOUS" && (
                  <div className="flex items-center space-x-3">
                    <User className="w-5 h-5 text-gray-500" />
                    <div>
                      <p className="text-sm text-gray-600">Submitted by</p>
                      <p className="font-medium text-gray-500">Anonymous</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  className="w-full bg-cyan-600 hover:bg-cyan-700"
                  onClick={() => {
                    // TODO: Implement response functionality
                    toast.info("Response functionality coming soon!");
                  }}
                >
                  Respond to Feedback
                </Button>
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={() => {
                    // TODO: Implement mark as resolved functionality
                    toast.info("Mark as resolved functionality coming soon!");
                  }}
                >
                  Mark as Resolved
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </RequireNotSuperAdmin>
  );
} 