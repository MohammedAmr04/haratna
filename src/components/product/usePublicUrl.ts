"use client";

import { usePublicOrigin } from "./PublicOriginProvider";
import { publicUrl } from "@/lib/i18n";

export function usePublicUrl(path: string): string {
  return publicUrl(usePublicOrigin(), path);
}
