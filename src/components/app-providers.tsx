"use client";

import type { ReactNode } from "react";

import { ThemeProvider } from "next-themes";

import { IronForgeProvider } from "@/hooks/use-iron-forge";

export function AppProviders({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
    >
      <IronForgeProvider>
        {children}
      </IronForgeProvider>
    </ThemeProvider>
  );
}