import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Bell } from "lucide-react";
import Notifications from "../Notifications";

interface NotificationsSectionProps {
  notifications: any[];
  onMarkAsRead: (notificationId: string) => void;
  onViewNotification: (notification: any) => void;
}

export default function NotificationsSection({ notifications, onMarkAsRead, onViewNotification }: NotificationsSectionProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Recent Notifications
        </CardTitle>
        <CardDescription>
          Latest updates and notifications
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Notifications
          notifications={notifications}
          onMarkAsRead={onMarkAsRead}
          onViewNotification={onViewNotification}
        />
      </CardContent>
    </Card>
  );
} 