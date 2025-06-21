
import { useEffect, useState } from "react";
import { mrDashboardService, MRAuditProgramGrowthData } from "@/api/mrDashboardService";
import { useAuth } from "@/context/auth-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";

interface MRAuditProgramGrowthProps {
  className?: string;
  timeFrame?: string;
}

export function MRAuditProgramGrowth({ className, timeFrame = "monthly" }: MRAuditProgramGrowthProps) {
  const { token } = useAuth();
  const [data, setData] = useState<MRAuditProgramGrowthData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    mrDashboardService
      .getMRAuditProgramGrowth(timeFrame)
      .then((response) => {
        if (response.success) {
          setData(response.data);
        } else {
          setError("Failed to fetch audit program growth data");
        }
      })
      .catch((err) => {
        console.error("Error fetching MR audit program growth data:", err);
        setError(err.message);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [token, timeFrame]);

  if (loading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>Audit Program Growth</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>Audit Program Growth</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80 flex items-center justify-center text-gray-500">
            {error || "No data available"}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Combine the data for the chart
  const chartData = data.totalPrograms.map((item, index) => ({
    period: item.x,
    totalPrograms: item.y,
    approvedPrograms: data.approvedPrograms[index]?.y || 0,
  }));

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Audit Program Growth</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={320}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="period" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line
              type="monotone"
              dataKey="totalPrograms"
              stroke="#8884d8"
              strokeWidth={2}
              name="Total Programs"
            />
            <Line
              type="monotone"
              dataKey="approvedPrograms"
              stroke="#82ca9d"
              strokeWidth={2}
              name="Approved Programs"
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
} 