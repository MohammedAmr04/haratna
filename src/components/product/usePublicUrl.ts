"use client";

import { useEffect, useState } from "react";

export function usePublicUrl(path: string): string {
  const [url, setUrl] = useState(path);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setUrl(`${window.location.origin}${path}`));
    return () => window.cancelAnimationFrame(frame);
  }, [path]);

  return url;
}
