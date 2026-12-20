"use client";

import { MotionConfig } from "motion/react";
import { ThemeProvider } from "next-themes";
import { useEffect } from "react";
import { usePreferences } from "@/store/preferences";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    // "system" by default: follows the OS light/dark setting until the user picks one.
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <MotionPreference>{children}</MotionPreference>
    </ThemeProvider>
  );
}

function MotionPreference({ children }: { children: React.ReactNode }) {
  const motion = usePreferences((s) => s.motion);

  useEffect(() => {
    void usePreferences.persist.rehydrate();
  }, []);

  useEffect(() => {
    // CSS reads this attribute to make transitions instant (see globals.css).
    document.documentElement.dataset.motion = motion;
  }, [motion]);

  // "user" = Motion follows the OS setting; "always" = reduce regardless.
  return (
    <MotionConfig reducedMotion={motion === "reduce" ? "always" : "user"}>{children}</MotionConfig>
  );
}
