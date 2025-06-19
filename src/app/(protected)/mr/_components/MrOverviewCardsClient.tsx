"use client";
import { useAuth } from "@/context/auth-context";
import { OverviewCardsGroup } from "./overview-cards";
import { useEffect, useState } from "react";
import { getOverviewData } from "../fetch";

export function MrOverviewCardsClient() {
  const { token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    getOverviewData(token)
      .then(setData)
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return <div>Loading...</div>;
  if (!data) return <div>No data available</div>;

  return <OverviewCardsGroup data={data} />;
} 