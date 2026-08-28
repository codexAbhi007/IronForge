"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "next-themes";
import { IronForgeProvider } from "@/hooks/use-iron-forge";
import { ThemeTransitionProvider } from "@/components/theme-transition-overlay";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      disableTransitionOnChange
    >
      <ThemeTransitionProvider>
        <IronForgeProvider>{children}</IronForgeProvider>
      </ThemeTransitionProvider>
    </ThemeProvider>
  );
}
