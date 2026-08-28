"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useThemeTransition } from "@/components/theme-transition-overlay";
import { Button } from "@/components/ui/button";

interface ThemeToggleProps {
  className?: string;
  size?: "icon" | "icon-xs" | "icon-sm";
}

export function ThemeToggle({
  className = "",
  size = "icon-xs",
}: ThemeToggleProps) {
  const [mounted, setMounted] = useState(false);
  const { theme, resolvedTheme } = useTheme();
  const { toggleTheme } = useThemeTransition();

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = (resolvedTheme || theme) === "dark";

  return (
    <Button
      variant="ghost"
      size={size}
      onClick={toggleTheme}
      className={`text-muted-foreground hover:text-foreground active:scale-90 transition-transform ${className}`}
      title="Toggle theme"
      type="button"
    >
      {!mounted ? (
        <div className="size-3.5" />
      ) : isDark ? (
        <Sun className="size-3.5" />
      ) : (
        <Moon className="size-3.5" />
      )}
    </Button>
  );
}
