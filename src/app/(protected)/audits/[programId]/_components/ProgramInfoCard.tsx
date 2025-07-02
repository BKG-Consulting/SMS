import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import React from "react";

interface ProgramInfoCardProps {
  program: {
    title?: string;
    description?: string;
    createdBy?: { firstName?: string; lastName?: string; email?: string };
    createdAt?: string;
    [key: string]: any;
  };
}

export const ProgramInfoCard: React.FC<ProgramInfoCardProps> = ({ program }) => (
  <Card>
    <CardHeader>
      <CardTitle>Program Info</CardTitle>
    </CardHeader>
    <CardContent>
      <div className="mb-2">
        <span className="font-semibold">Title:</span> {program.title || "-"}
      </div>
      {program.description && (
        <div className="mb-2">
          <span className="font-semibold">Description:</span> {program.description}
        </div>
      )}
      <div className="mb-2">
        <span className="font-semibold">Created By:</span> {program.createdBy?.firstName} {program.createdBy?.lastName} ({program.createdBy?.email})
      </div>
      <div>
        <span className="font-semibold">Created At:</span> {program.createdAt ? new Date(program.createdAt).toLocaleString() : "-"}
      </div>
    </CardContent>
  </Card>
); 