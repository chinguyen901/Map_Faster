"use client";
import { useEffect, useRef, useState } from "react";

// Animates a number towards `target`.
export function useCountUp(target: number, duration = 700): number {
  const [value, setValue] = useState(0);
  const current = useRef(0);

  useEffect(() => {
    const from = current.current;
    const start = performance.now();
    const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = requestAnimationFrame(function tick(now) {
      const t = instant ? 1 : Math.min(1, Math.max(0, (now - start) / duration));
      current.current = Math.round(from + (target - from) * (1 - Math.pow(1 - t, 3)));
      setValue(current.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}
