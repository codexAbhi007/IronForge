"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  QrCode,
  Activity,
  Dumbbell,
  UtensilsCrossed,
  Zap,
  ChevronRight,
  ChevronLeft,
  X,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export interface TourStep {
  targetSelector: string;
  title: string;
  description: string;
  icon: React.ElementType;
  position?: "bottom" | "top" | "left" | "right";
}

const TOUR_STEPS: TourStep[] = [
  {
    targetSelector: '[data-tour="gym-checkin"]',
    title: "Gym Gate & QR Check-In",
    description:
      "Scan your gym's gate QR code to automatically log your attendance and track live workout session duration.",
    icon: QrCode,
    position: "bottom",
  },
  {
    targetSelector: '[data-tour="stats-overview"]',
    title: "Live Stats & Body Composition",
    description:
      "Monitor weekly workout volume, body weight targets, daily step goal dials, and your exercise library at a glance.",
    icon: Activity,
    position: "bottom",
  },
  {
    targetSelector: '[data-tour="today-workout"]',
    title: "Today's Routine Split",
    description:
      "See your scheduled workout for today, preview planned movements, and launch set tracking with auto-plate calculations.",
    icon: Dumbbell,
    position: "bottom",
  },
  {
    targetSelector: '[data-tour="nutrition-tracker"]',
    title: "Daily Nutrition & Macros",
    description:
      "Track your protein, carbs, and fats intake against dynamic Mifflin-St Jeor TDEE calorie targets with custom food logging.",
    icon: UtensilsCrossed,
    position: "top",
  },
  {
    targetSelector: '[data-tour="quick-actions"], [data-tour="mobile-nav"]',
    title: "Instant Quick Actions",
    description:
      "Quickly start ad-hoc workout sessions, log meals, or record comprehensive body composition metrics from anywhere in the app.",
    icon: Zap,
    position: "right",
  },
];

const TOUR_STORAGE_KEY = "starke_walkthrough_completed_v1";

interface AppWalkthroughProps {
  forceOpen?: boolean;
  onClose?: () => void;
}

export function AppWalkthrough({
  forceOpen = false,
  onClose,
}: AppWalkthroughProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  // Listen for custom dispatch restart events
  useEffect(() => {
    const handleCustomStart = () => {
      setCurrentStepIndex(0);
      setIsOpen(true);
    };

    window.addEventListener("starke:start-walkthrough", handleCustomStart);
    return () =>
      window.removeEventListener("starke:start-walkthrough", handleCustomStart);
  }, []);

  // Check if tour should auto-trigger for new users
  useEffect(() => {
    if (forceOpen) {
      setCurrentStepIndex(0);
      setIsOpen(true);
      return;
    }

    try {
      const hasCompleted = localStorage.getItem(TOUR_STORAGE_KEY);
      if (!hasCompleted) {
        const timer = setTimeout(() => {
          setIsOpen(true);
        }, 900);
        return () => clearTimeout(timer);
      }
    } catch {}
  }, [forceOpen]);

  const getVisibleElement = (selector: string): HTMLElement | null => {
    const list = Array.from(document.querySelectorAll<HTMLElement>(selector));
    for (const el of list) {
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      if (
        rect.width > 0 &&
        rect.height > 0 &&
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        style.opacity !== "0"
      ) {
        return el;
      }
    }
    return list[0] || null;
  };

  // Update target bounding box and scroll into view smoothly
  const updateTargetRect = useCallback(() => {
    if (!isOpen) return;
    const step = TOUR_STEPS[currentStepIndex];
    if (!step) return;

    const el = getVisibleElement(step.targetSelector);
    if (el) {
      const rect = el.getBoundingClientRect();
      setTargetRect(rect);
    } else {
      setTargetRect(null);
    }
  }, [isOpen, currentStepIndex]);

  // Handle step change
  useEffect(() => {
    if (!isOpen) return;

    setIsTransitioning(true);
    const step = TOUR_STEPS[currentStepIndex];
    if (!step) return;

    const el = getVisibleElement(step.targetSelector);
    if (el) {
      el.scrollIntoView({
        behavior: "smooth",
        block: "center",
        inline: "center",
      });
    }

    const timer = setTimeout(() => {
      updateTargetRect();
      setIsTransitioning(false);
    }, 280);

    return () => clearTimeout(timer);
  }, [isOpen, currentStepIndex, updateTargetRect]);

  // Window resize and scroll listener to update highlight coordinates
  useEffect(() => {
    if (!isOpen) return;

    const handleScrollOrResize = () => {
      updateTargetRect();
    };

    window.addEventListener("resize", handleScrollOrResize, { passive: true });
    window.addEventListener("scroll", handleScrollOrResize, { passive: true });

    return () => {
      window.removeEventListener("resize", handleScrollOrResize);
      window.removeEventListener("scroll", handleScrollOrResize);
    };
  }, [isOpen, updateTargetRect]);

  // Keyboard navigation listener (Escape, Left/Right Arrows, Enter)
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleDismiss();
      } else if (e.key === "ArrowRight" || e.key === "Enter") {
        handleNext();
      } else if (e.key === "ArrowLeft") {
        handlePrev();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const handleDismiss = () => {
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, "true");
    } catch {}
    setIsOpen(false);
    if (onClose) onClose();
  };

  const handleNext = () => {
    if (currentStepIndex < TOUR_STEPS.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      handleDismiss();
    }
  };

  const handlePrev = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  };

  if (!isOpen) return null;

  const currentStep = TOUR_STEPS[currentStepIndex];
  const StepIcon = currentStep?.icon || Sparkles;
  const isLastStep = currentStepIndex === TOUR_STEPS.length - 1;

  // Calculate Popover Placement relative to highlight target
  const getPopoverStyle = (): React.CSSProperties => {
    if (!targetRect || typeof window === "undefined") {
      return {
        position: "fixed",
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        width: "min(340px, calc(100vw - 32px))",
        zIndex: 60,
      };
    }

    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;
    const isMobile = windowWidth < 640;
    const popoverWidth = Math.min(340, windowWidth - 32);

    if (isMobile) {
      // Mobile positioning: center horizontally and position vertically above or below target
      let top: number;
      const targetMidY = targetRect.top + targetRect.height / 2;

      if (targetMidY > windowHeight / 2) {
        // Element is in bottom half -> place tooltip above it
        top = Math.max(16, targetRect.top - 225);
      } else {
        // Element is in top half -> place tooltip below it
        top = Math.min(windowHeight - 240, targetRect.bottom + 14);
      }

      return {
        position: "fixed",
        top: `${top}px`,
        left: "50%",
        transform: "translateX(-50%)",
        width: `${popoverWidth}px`,
        zIndex: 60,
      };
    }

    // Desktop positioning
    const margin = 14;
    let top = targetRect.bottom + margin;
    let left = targetRect.left + targetRect.width / 2 - popoverWidth / 2;

    // If target is in the sidebar on the left, position the popover to the right of the sidebar
    if (
      targetRect.right < windowWidth * 0.35 &&
      targetRect.right + popoverWidth + 24 <= windowWidth
    ) {
      left = targetRect.right + margin;
      top = Math.max(16, Math.min(windowHeight - 270, targetRect.top));
    } else {
      if (left < 16) left = 16;
      if (left + popoverWidth > windowWidth - 16) {
        left = windowWidth - popoverWidth - 16;
      }

      if (top + 250 > windowHeight && targetRect.top > 260) {
        top = targetRect.top - 230 - margin;
      }
    }

    return {
      position: "fixed",
      top: `${top}px`,
      left: `${left}px`,
      width: `${popoverWidth}px`,
      zIndex: 60,
    };
  };

  // Calculate safe highlight bounds preventing distortion on sidebar vs mobile nav
  const getHighlightStyle = (): React.CSSProperties => {
    if (!targetRect || typeof window === "undefined") return {};

    const pad = 6;
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;

    // Check if element spans full viewport width (like mobile bottom nav)
    const isFullWidth = targetRect.width >= windowWidth - 24;
    const isAtBottom = targetRect.bottom >= windowHeight - 16 && isFullWidth;

    const left = isFullWidth ? 4 : Math.max(4, targetRect.left - pad);
    const top = Math.max(4, targetRect.top - pad);
    const width = isFullWidth
      ? windowWidth - 8
      : Math.min(windowWidth - left - 4, targetRect.width + pad * 2);
    const height = isAtBottom
      ? windowHeight - top - 4
      : Math.min(windowHeight - top - 4, targetRect.height + pad * 2);

    return {
      top: `${top}px`,
      left: `${left}px`,
      width: `${width}px`,
      height: `${height}px`,
    };
  };

  return (
    <div className="fixed inset-0 z-50 pointer-events-auto overflow-hidden animate-in fade-in-0 duration-300">
      {/* Semi-transparent dark overlay */}
      <div
        onClick={handleDismiss}
        className="absolute inset-0 bg-black/75 backdrop-blur-[2px] transition-opacity duration-300"
      />

      {/* Spotlight Highlight Frame around target element */}
      {targetRect && (
        <div
          style={getHighlightStyle()}
          className={`fixed pointer-events-none rounded-xl border-2 border-primary shadow-[0_0_0_9999px_rgba(0,0,0,0.65),0_0_24px_rgba(249,115,22,0.45)] transition-all duration-300 ease-out z-50 ${
            isTransitioning ? "scale-95 opacity-60" : "scale-100 opacity-100"
          }`}
        >
          {/* Subtle glowing animated pulse outline */}
          <div className="absolute inset-0 rounded-xl border border-primary/40 animate-ping opacity-25" />
        </div>
      )}

      {/* Floating Tooltip Popover Card */}
      <div
        ref={popoverRef}
        style={getPopoverStyle()}
        className="w-[340px] max-w-[calc(100vw-32px)] rounded-2xl border border-border/80 bg-card/95 p-5 text-foreground shadow-2xl backdrop-blur-md animate-in zoom-in-95 fade-in-0 duration-200"
      >
        {/* Header with Step Badge, Title & Close Button */}
        <div className="flex items-start justify-between gap-3 border-b border-border/50 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary shadow-xs">
              <StepIcon className="size-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  Step {currentStepIndex + 1} of {TOUR_STEPS.length}
                </span>
              </div>
              <h3 className="text-sm font-bold text-foreground leading-snug">
                {currentStep.title}
              </h3>
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon-xs"
            onClick={handleDismiss}
            className="text-muted-foreground hover:text-foreground shrink-0 -mr-1.5 -mt-1.5"
            title="Skip Walkthrough"
          >
            <X className="size-3.5" />
          </Button>
        </div>

        {/* Tour Description Body */}
        <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
          {currentStep.description}
        </p>

        {/* Footer Navigation, Progress Dots & Actions */}
        <div className="mt-5 flex items-center justify-between gap-2 pt-2 border-t border-border/40">
          {/* Step Progress Dots */}
          <div className="flex items-center gap-1.5">
            {TOUR_STEPS.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setCurrentStepIndex(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === currentStepIndex
                    ? "w-4 bg-primary"
                    : "w-1.5 bg-muted-foreground/30 hover:bg-muted-foreground/60"
                }`}
                title={`Go to step ${i + 1}`}
              />
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="xs"
              onClick={handleDismiss}
              className="text-[11px] text-muted-foreground hover:text-foreground px-2"
            >
              Skip
            </Button>

            {currentStepIndex > 0 && (
              <Button
                variant="outline"
                size="xs"
                onClick={handlePrev}
                className="gap-1 text-[11px] px-2"
              >
                <ChevronLeft className="size-3" />
                Back
              </Button>
            )}

            <Button
              variant="default"
              size="xs"
              onClick={handleNext}
              className="gap-1 text-[11px] font-semibold shadow-xs"
            >
              {isLastStep ? (
                <>
                  <CheckCircle2 className="size-3" />
                  Got It
                </>
              ) : (
                <>
                  Next
                  <ChevronRight className="size-3" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Utility function to restart walkthrough anytime from settings or user action
 */
export function restartAppWalkthrough() {
  try {
    localStorage.removeItem(TOUR_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent("starke:start-walkthrough"));
  } catch {}
}
