import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, ArrowLeft } from "lucide-react";
import Link from "next/link";
import React from "react";

interface ErrorCardProps {
  icon?: React.ReactNode;
  title: string;
  message: string;
  backHref?: string;
  backText?: string;
  colorClass?: string;
}

export const ErrorCard: React.FC<ErrorCardProps> = ({
  icon = <AlertTriangle className="h-10 w-10 mb-2" />,
  title,
  message,
  backHref = "/audits",
  backText = "Back to Audits",
  colorClass = "border-red-200 bg-red-50 text-red-800",
}) => (
  <div className="container mx-auto py-6">
    <Card className={colorClass}>
      <CardContent className="pt-6">
        <div className="flex flex-col items-center justify-center text-center">
          {icon}
          <h2 className="text-xl font-bold mb-1">{title}</h2>
          <p className="mb-4">{message}</p>
          <Link href={backHref}>
            <div className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors">
              <ArrowLeft className="h-4 w-4 mr-2" />
              {backText}
            </div>
          </Link>
        </div>
      </CardContent>
    </Card>
  </div>
); 