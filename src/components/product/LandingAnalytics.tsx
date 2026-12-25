"use client";

import { useEffect, useRef } from "react";
import { track } from "@/lib/analytics";

export function LandingAnalytics() {
  const sent = useRef(false);
  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    track({ name: "landing_viewed", properties: {} });
  }, []);
  return null;
}
