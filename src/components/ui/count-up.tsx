"use client";

import { animate } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { formatMoney } from "@/lib/money-input";
import { useReduceMotion } from "@/lib/use-reduce-motion";

/**
 * A money amount that counts to its new value when it changes (docs/04: ≤ 400 ms). The first value
 * shows at once, and with reduced motion every change is instant. Screen readers get only the
 * final value: the counting digits are hidden from them.
 */
export function CountUp({ cents }: { cents: number }) {
  const reduce = useReduceMotion();
  const [shown, setShown] = useState(cents);
  const from = useRef(cents);

  useEffect(() => {
    const start = from.current;
    from.current = cents;
    if (start === cents) return;
    if (reduce) {
      const id = requestAnimationFrame(() => setShown(cents));
      return () => cancelAnimationFrame(id);
    }
    const controls = animate(start, cents, {
      duration: 0.4,
      ease: "easeOut",
      onUpdate: (v) => setShown(Math.round(v / 100) * 100),
      onComplete: () => setShown(cents),
    });
    return () => controls.stop();
  }, [cents, reduce]);

  return (
    <>
      <span aria-hidden="true" className="tabular-nums">
        {formatMoney(shown)}
      </span>
      <span className="sr-only">{formatMoney(cents)}</span>
    </>
  );
}
