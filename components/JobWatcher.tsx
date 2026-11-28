"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { notifyOnce } from "./Toaster";

interface Row {
  id: string;
  status: "queued" | "running" | "done" | "error";
  title?: string;
  clips: number;
}

/**
 * Site-wide: tells you when a video finishes, whichever page you're on.
 * (The video's own page announces it itself; notifyOnce prevents doubles.)
 */
export function JobWatcher() {
  const pathname = usePathname();
  const prev = useRef<Map<string, Row["status"]> | null>(null);

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      let anyActive = false;
      try {
        const res = await fetch("/api/jobs", { cache: "no-store" });
        const { jobs } = (await res.json()) as { jobs: Row[] };
        const before = prev.current;
        const now = new Map(jobs.map((j) => [j.id, j.status]));
        anyActive = jobs.some((j) => j.status === "running" || j.status === "queued");
        if (before) {
          for (const j of jobs) {
            const was = before.get(j.id);
            if (!(was === "running" || was === "queued")) continue;
            if (pathname === `/jobs/${j.id}`) continue; // that page announces it
            if (j.status === "done") {
              notifyOnce(`done-${j.id}`, {
                kind: "celebrate",
                title: `${j.clips} Short${j.clips === 1 ? " is" : "s are"} ready!`,
                body: j.title ? `From "${j.title}".` : undefined,
                link: { href: `/jobs/${j.id}`, label: "View Shorts" },
              });
            } else if (j.status === "error") {
              notifyOnce(`error-${j.id}`, {
                kind: "error",
                title: "A video couldn't be finished",
                body: j.title,
                link: { href: `/jobs/${j.id}`, label: "See why" },
              });
            }
          }
        }
        prev.current = now;
      } catch {
        /* offline for a moment: try again later */
      }
      // Check often while something is processing, rarely otherwise.
      if (!stop) timer = setTimeout(poll, anyActive ? 3000 : 15000);
    }
    poll();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [pathname]);

  return null;
}
