"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";

const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeToMotionPreference(notify: () => void) {
  const preference = window.matchMedia?.(motionQuery);
  preference?.addEventListener("change", notify);
  return () => preference?.removeEventListener("change", notify);
}
function readMotionPreference() {
  return window.matchMedia?.(motionQuery).matches ?? true;
}
function serverMotionPreference() { return true; }

export type AnimatedNumberProps = {
  value: number;
  format: (value: number) => string;
  fractionDigits?: number;
};

/** Only the decorative copy interpolates; the accessible total is always current. */
export function AnimatedNumber({ value, format, fractionDigits = 0 }: AnimatedNumberProps) {
  const count = useMotionValue(value);
  const previous = useRef(value);
  const reducedMotion = useSyncExternalStore(subscribeToMotionPreference, readMotionPreference, serverMotionPreference);
  const precision = 10 ** fractionDigits;
  const text = useTransform(count, latest => format(Math.round(latest * precision) / precision));

  useEffect(() => {
    const changed = previous.current !== value;
    previous.current = value;
    if (!changed || reducedMotion !== false) {
      count.set(value);
      return;
    }
    const playback = animate(count, value, { duration: .45, ease: [.22, 1, .36, 1] });
    return () => playback.stop();
  }, [count, reducedMotion, value]);

  return <span className="animated-number">
    <span className="sr-only">{format(value)}</span>
    <motion.span aria-hidden="true">{reducedMotion ? format(value) : text}</motion.span>
  </span>;
}
