"use client";

import { useEffect, useRef } from "react";

/**
 * Invokes `fn` immediately on mount and repeats every `intervalMs`.
 * Always calls the latest callback reference and cleans up on unmount.
 */
export function usePolling(fn: () => void | Promise<void>, intervalMs: number): void {
  const fnRef = useRef(fn);

  useEffect(() => {
    fnRef.current = fn;
  }, [fn]);

  useEffect(() => {
    let active = true;
    let inFlight = false;

    const tick = async () => {
      if (!active || inFlight) {
        return;
      }
      inFlight = true;
      try {
        await fnRef.current();
      } finally {
        inFlight = false;
      }
    };

    void tick();
    const timer = window.setInterval(() => {
      void tick();
    }, intervalMs);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [intervalMs]);
}
