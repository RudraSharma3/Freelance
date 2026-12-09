"use client";

import { useEffect, useState } from "react";

const KEY = "bb_viewed";

// One request per page load, even when React runs effects twice in development.
let request: Promise<number | null> | null = null;

function loadViews(): Promise<number | null> {
  if (request) return request;
  let seen = false;
  try {
    seen = sessionStorage.getItem(KEY) === "1";
  } catch {}
  request = fetch("/api/views?site=freelance", { method: seen ? "GET" : "POST" })
    .then((r) => r.json())
    .then((d: { views: number | null }) => {
      if (typeof d.views !== "number" || d.views < 1) return null;
      try {
        sessionStorage.setItem(KEY, "1");
      } catch {}
      return d.views;
    })
    .catch(() => null);
  return request;
}

/** "👁 1,234 views". Counts once per browser tab session; hidden until a real number arrives. */
export default function ViewCount({ className = "" }: { className?: string }) {
  const [views, setViews] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    loadViews().then((v) => {
      if (live) setViews(v);
    });
    return () => {
      live = false;
    };
  }, []);

  if (views === null) return null;
  const label = `${views.toLocaleString("en-IN")} ${views === 1 ? "view" : "views"}`;
  return (
    <p className={`inline-flex items-center gap-1.5 tabular-nums ${className}`} aria-label={label}>
      <span aria-hidden>👁️</span>
      <span aria-hidden>{label}</span>
    </p>
  );
}
