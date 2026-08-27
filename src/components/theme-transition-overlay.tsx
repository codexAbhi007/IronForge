"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

interface ThemeTransitionContextType {
  toggleTheme: () => void;
  isTransitioning: boolean;
}

const ThemeTransitionContext = createContext<ThemeTransitionContextType>({
  toggleTheme: () => {},
  isTransitioning: false,
});

export function ThemeTransitionProvider({ children }: { children: ReactNode }) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [animStage, setAnimStage] = useState<"enter" | "switch" | "exit">("enter");
  const [targetTheme, setTargetTheme] = useState<"light" | "dark">("dark");

  const toggleTheme = useCallback(() => {
    if (isTransitioning) return;

    const current = resolvedTheme || theme || "dark";
    const next = current === "dark" ? "light" : "dark";

    setTargetTheme(next);
    setIsTransitioning(true);
    setAnimStage("enter");

    if (typeof document !== "undefined") {
      document.documentElement.classList.add("disable-theme-transitions");
    }

    // Stage 1: Full curtain covers screen completely
    setTimeout(() => {
      // Stage 2: Switch underlying DOM theme while covered
      setTheme(next);
      setAnimStage("switch");

      // Give browser time to finish 100% of DOM style recalculations and layout paints
      setTimeout(() => {
        if (typeof document !== "undefined") {
          document.documentElement.classList.remove("disable-theme-transitions");
        }
        // Stage 3: Smoothly dissolve curtain to reveal 100% loaded new theme
        setAnimStage("exit");
      }, 200);
    }, 130);

    // Stage 4: Unmount curtain
    setTimeout(() => {
      setIsTransitioning(false);
    }, 550);
  }, [isTransitioning, resolvedTheme, theme, setTheme]);

  const isSourceDark = targetTheme === "light";

  return (
    <ThemeTransitionContext.Provider value={{ toggleTheme, isTransitioning }}>
      {children}

      {/* Full-screen Curtain Overlay */}
      {isTransitioning && (
        <div
          className={`fixed inset-0 z-[99999] flex items-center justify-center pointer-events-auto select-none transition-opacity duration-200 ease-out ${
            animStage === "exit"
              ? "opacity-0 pointer-events-none"
              : "opacity-100"
          } ${
            animStage === "enter"
              ? isSourceDark
                ? "bg-[#13161a]"
                : "bg-[#fbfbfd]"
              : targetTheme === "light"
                ? "bg-[#fbfbfd]"
                : "bg-[#13161a]"
          }`}
          style={{
            transitionProperty: "opacity, background-color",
            transitionDuration: animStage === "exit" ? "200ms" : "150ms",
          }}
        >
          {/* Centered Floating Animated Icon (No border, no square, no text) */}
          <div className="relative flex items-center justify-center">
            {animStage === "enter" ? (
              isSourceDark ? (
                <Moon className="size-16 text-primary drop-shadow-[0_0_24px_rgba(249,115,22,0.4)] animate-in fade-in zoom-in-75 duration-150" />
              ) : (
                <Sun className="size-16 text-amber-500 drop-shadow-[0_0_24px_rgba(245,158,11,0.4)] animate-in fade-in zoom-in-75 duration-150" />
              )
            ) : targetTheme === "light" ? (
              <Sun className="size-16 text-amber-500 drop-shadow-[0_0_28px_rgba(245,158,11,0.5)] animate-in fade-in zoom-in-90 rotate-45 duration-200 transition-all" />
            ) : (
              <Moon className="size-16 text-primary drop-shadow-[0_0_28px_rgba(249,115,22,0.5)] animate-in fade-in zoom-in-90 rotate-0 duration-200 transition-all" />
            )}
          </div>
        </div>
      )}
    </ThemeTransitionContext.Provider>
  );
}

export function useThemeTransition() {
  return useContext(ThemeTransitionContext);
}
