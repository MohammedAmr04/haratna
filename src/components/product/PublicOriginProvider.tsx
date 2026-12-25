"use client";

import { createContext, useContext, type ReactNode } from "react";

const PublicOriginContext = createContext<string | null>(null);

export function PublicOriginProvider({ origin, children }: { origin: string; children: ReactNode }) {
  return <PublicOriginContext.Provider value={origin}>{children}</PublicOriginContext.Provider>;
}

export function usePublicOrigin(): string {
  const origin = useContext(PublicOriginContext);
  if (!origin) throw new Error("Public origin is not configured.");
  return origin;
}
