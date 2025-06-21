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
    if (!token) {
      setLoading(false); // Stop loading if no token
      return;
    }
    setLoading(true);
    getOverviewData(token)
      .then(setData)
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return <div>Loading...</div>;

  // Always render the cards, pass empty object if no data
  return <OverviewCardsGroup data={data || {}} />;
}