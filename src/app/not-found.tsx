"use client";

import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Compass,
  Dumbbell,
  Flame,
  Home,
  Layers,
  LineChart,
  UtensilsCrossed,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function NotFound() {
  const quickLinks = [
    {
      title: "Dashboard Overview",
      description: "Active workout schedule, stats & QR gate access",
      icon: Home,
      href: "/",
      color: "text-primary bg-primary/10",
    },
    {
      title: "Workout Log",
      description: "Active session logging, sets, and check-in history",
      icon: Dumbbell,
      href: "/",
      color: "text-blue-500 bg-blue-500/10",
    },
    {
      title: "Routine Splits",
      description: "Structured multi-day training splits & assignments",
      icon: Layers,
      href: "/",
      color: "text-amber-500 bg-amber-500/10",
    },
    {
      title: "Exercise Library",
      description: "874+ movements with instructions & equipment",
      icon: BookOpen,
      href: "/",
      color: "text-emerald-500 bg-emerald-500/10",
    },
    {
      title: "Food & Nutrition",
      description: "Daily calorie & macro tracker with custom tags",
      icon: UtensilsCrossed,
      href: "/",
      color: "text-rose-500 bg-rose-500/10",
    },
    {
      title: "Deep Analytics",
      description: "Body composition, tonnage, strength & step curves",
      icon: LineChart,
      href: "/",
      color: "text-indigo-500 bg-indigo-500/10",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4 sm:p-8 select-none">
      <div className="max-w-2xl w-full text-center space-y-6">
        {/* Glow & 404 Visual */}
        <div className="relative mx-auto size-28 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-primary/20 blur-2xl animate-pulse" />
          <div className="relative size-24 rounded-3xl border border-primary/40 bg-card/80 backdrop-blur-md shadow-2xl flex items-center justify-center">
            <Compass className="size-12 text-primary animate-[spin_12s_linear_infinite]" />
          </div>
          <div className="absolute -bottom-2 -right-2 size-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-black text-xs shadow-lg">
            404
          </div>
        </div>

        {/* Header Text */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-primary/30 bg-primary/10 text-primary text-xs font-semibold">
            <Flame className="size-3.5" />
            Iron Forge · Navigation Error
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Page Not Found
          </h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            The page, routine split, or route you are looking for has been
            moved, renamed, or does not exist in your training workspace.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-center gap-3 pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.history.back()}
            className="gap-2 text-xs font-medium"
          >
            <ArrowLeft className="size-3.5" />
            Go Back
          </Button>

          <Link href="/">
            <Button size="sm" className="gap-2 text-xs font-semibold shadow-md">
              <Home className="size-3.5" />
              Return to Dashboard
            </Button>
          </Link>
        </div>

        {/* Quick Hub Navigation Cards */}
        <div className="pt-6 text-left space-y-3">
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block text-center">
            Quick Navigation Hub
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {quickLinks.map((item, idx) => {
              const Icon = item.icon;
              return (
                <Link key={idx} href={item.href} className="block group">
                  <Card className="p-3 rounded-xl border bg-card/60 hover:bg-card hover:border-primary/50 transition-all duration-200 shadow-2xs group-hover:shadow-md flex items-center gap-3">
                    <div
                      className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${item.color}`}
                    >
                      <Icon className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-foreground group-hover:text-primary transition-colors truncate">
                        {item.title}
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {item.description}
                      </p>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
