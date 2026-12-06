"use client";

import { useSyncExternalStore } from "react";
import { useReducedMotion } from "framer-motion";

const subscribe = () => () => {};

/**
 * "Does this visitor prefer reduced motion?", hydration-safe: false on the
 * server and during hydration (the server can't know), the real preference
 * straight after. Use instead of framer's useReducedMotion wherever the answer
 * changes rendered markup or initial styles.
 */
export function useReduce(): boolean {
  const pref = useReducedMotion();
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  return hydrated && !!pref;
}
