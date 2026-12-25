"use client";

import { usePathname } from "next/navigation";
import { localeFromPath, type Locale } from "./index";

export function useLocale(): Locale {
  return localeFromPath(usePathname());
}
