"use client";

import { useEffect, useState } from "react";

// Baca status kunci sebuah fitur publik dari /api/features.
// Gagal → 'open' (fail-open) agar tidak memblokir saat jaringan/endpoint bermasalah.
export function useFeatureLock(key: string): "loading" | "open" | "locked" {
  const [status, setStatus] = useState<"loading" | "open" | "locked">("loading");

  useEffect(() => {
    let active = true;
    fetch("/api/features", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json();
        if (active) setStatus(data?.locks?.[key] ? "locked" : "open");
      })
      .catch(() => {
        if (active) setStatus("open");
      });
    return () => {
      active = false;
    };
  }, [key]);

  return status;
}
