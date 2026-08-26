"use client";

import { useMemo, useState, useRef, useEffect } from "react";
import { Calendar as CalendarIcon, Flame, Trophy, Zap } from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { formatDate, todayKey } from "@/lib/utils";
import type { Workout } from "@/lib/types";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type TimeRange = "3m" | "6m" | "1y";

interface DayData {
  date: Date;
  dateKey: string;
  minutes: number;
  workouts: Workout[];
  level: 0 | 1 | 2 | 3 | 4;
}

export function ActivityHeatmap() {
  const { data } = useIronForge();
  const [range, setRange] = useState<TimeRange>("6m");
  const [selectedDay, setSelectedDay] = useState<DayData | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to current day (right side) on mount or range change
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft =
        scrollContainerRef.current.scrollWidth;
    }
  }, [range]);

  // Calculate day map with workouts and durations
  const { weeks, monthLabels, streakStats } = useMemo(() => {
    const workouts = data.workouts || [];
    const workoutMap = new Map<string, Workout[]>();

    workouts.forEach((w) => {
      const existing = workoutMap.get(w.date) || [];
      workoutMap.set(w.date, [...existing, w]);
    });

    const getWorkoutMinutes = (w: Workout): number => {
      if (w.startedAt && w.completedAt) {
        const start = new Date(w.startedAt).getTime();
        const end = new Date(w.completedAt).getTime();
        const diff = Math.round((end - start) / 60000);
        if (diff > 0 && diff < 300) return diff;
      }
      // Calculate from set count (approx 2.5 mins per set)
      const totalSets = w.exercises.reduce(
        (acc, ex) => acc + ex.sets.length,
        0,
      );
      return Math.max(25, totalSets * 3);
    };

    // Determine number of weeks based on range
    const numWeeks = range === "3m" ? 14 : range === "6m" ? 26 : 52;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dayOfWeek = today.getDay(); // 0 = Sun, 1 = Mon ...
    // Start date aligned to Sunday
    const endDate = new Date(today);
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - (numWeeks * 7 - 1) - dayOfWeek);

    const allDays: DayData[] = [];
    const curr = new Date(startDate);

    while (curr <= endDate || curr.getDay() !== 0) {
      const dateKey = `${curr.getFullYear()}-${String(curr.getMonth() + 1).padStart(2, "0")}-${String(curr.getDate()).padStart(2, "0")}`;
      const dayWorkouts = workoutMap.get(dateKey) || [];

      let totalMinutes = 0;
      dayWorkouts.forEach((w) => {
        totalMinutes += getWorkoutMinutes(w);
      });

      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (totalMinutes > 0) {
        if (totalMinutes <= 30) level = 1;
        else if (totalMinutes <= 55) level = 2;
        else if (totalMinutes <= 80) level = 3;
        else level = 4;
      }

      allDays.push({
        date: new Date(curr),
        dateKey,
        minutes: totalMinutes,
        workouts: dayWorkouts,
        level,
      });

      curr.setDate(curr.getDate() + 1);
    }

    // Split into columns of 7 days (weeks)
    const generatedWeeks: DayData[][] = [];
    for (let i = 0; i < allDays.length; i += 7) {
      generatedWeeks.push(allDays.slice(i, i + 7));
    }

    // Month labels
    const months: { label: string; weekIndex: number }[] = [];
    let lastMonth = -1;
    let lastPlacedWeek = -4;

    generatedWeeks.forEach((week, wIdx) => {
      const checkDay = week[Math.min(3, week.length - 1)] || week[0];
      if (checkDay) {
        const m = checkDay.date.getMonth();
        if (m !== lastMonth && wIdx - lastPlacedWeek >= 3) {
          months.push({
            label: new Intl.DateTimeFormat("en-US", { month: "short" }).format(
              checkDay.date,
            ),
            weekIndex: wIdx,
          });
          lastMonth = m;
          lastPlacedWeek = wIdx;
        }
      }
    });

    // Compute streaks across all history
    let currentStreak = 0;
    let longestStreak = 0;
    let tempStreak = 0;

    // Check today or yesterday for current streak
    const todayStr = todayKey();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = todayKey(yesterday);

    const hasToday = (workoutMap.get(todayStr)?.length || 0) > 0;
    const hasYesterday = (workoutMap.get(yesterdayStr)?.length || 0) > 0;

    const checkDate = new Date(hasToday ? today : yesterday);

    if (hasToday || hasYesterday) {
      while (true) {
        const k = todayKey(checkDate);
        if ((workoutMap.get(k)?.length || 0) > 0) {
          currentStreak++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          break;
        }
      }
    }

    // Compute longest streak by sorting all active dates
    const allWorkoutDates = Array.from(workoutMap.keys()).sort();
    let prevDate: Date | null = null;

    allWorkoutDates.forEach((dStr) => {
      const d = new Date(dStr);
      if (prevDate) {
        const diffDays = Math.round(
          (d.getTime() - prevDate.getTime()) / (1000 * 3600 * 24),
        );
        if (diffDays === 1) {
          tempStreak++;
        } else if (diffDays > 1) {
          tempStreak = 1;
        }
      } else {
        tempStreak = 1;
      }
      if (tempStreak > longestStreak) {
        longestStreak = tempStreak;
      }
      prevDate = d;
    });

    if (currentStreak > longestStreak) {
      longestStreak = currentStreak;
    }

    // Total hours logged in period
    let periodMinutes = 0;
    let periodWorkouts = 0;
    allDays.forEach((d) => {
      periodMinutes += d.minutes;
      periodWorkouts += d.workouts.length;
    });

    return {
      weeks: generatedWeeks,
      monthLabels: months,
      streakStats: {
        currentStreak,
        longestStreak,
        periodWorkouts,
        periodHours: (periodMinutes / 60).toFixed(1),
      },
    };
  }, [data.workouts, range]);

  const getLevelColor = (level: 0 | 1 | 2 | 3 | 4) => {
    switch (level) {
      case 0:
        return "bg-muted/40 hover:bg-muted/70 border border-transparent";
      case 1:
        return "bg-emerald-500/30 dark:bg-emerald-500/30 hover:bg-emerald-500/45 border border-emerald-500/20";
      case 2:
        return "bg-emerald-500/55 dark:bg-emerald-500/55 hover:bg-emerald-500/70 border border-emerald-500/40";
      case 3:
        return "bg-emerald-500/80 dark:bg-emerald-500/80 hover:bg-emerald-500/95 border border-emerald-500/60";
      case 4:
        return "bg-emerald-600 dark:bg-emerald-400 hover:bg-emerald-700 dark:hover:bg-emerald-300 border border-emerald-700 dark:border-emerald-300";
    }
  };

  return (
    <Card className="rounded-xl border bg-card shadow-xs">
      <CardHeader className="border-b pb-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Flame className="size-4 text-emerald-500" />
                Workout Consistency & Streak
              </CardTitle>
              {streakStats.currentStreak > 0 && (
                <Badge
                  variant="secondary"
                  className="gap-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 text-[10px] py-0 px-1.5 font-semibold"
                >
                  <Zap className="size-3 fill-current" />
                  {streakStats.currentStreak} day
                  {streakStats.currentStreak === 1 ? "" : "s"} streak
                </Badge>
              )}
            </div>
            <CardDescription className="text-xs">
              Daily workout time heatmap. Darker green indicates longer training
              duration.
            </CardDescription>
          </div>

          {/* Time Range Selector */}
          <div className="flex items-center gap-1 self-start sm:self-auto rounded-lg border bg-muted/20 p-0.5">
            <Button
              variant={range === "3m" ? "default" : "ghost"}
              size="xs"
              onClick={() => setRange("3m")}
              className="text-[11px] h-6 px-2 rounded-md"
            >
              3 Months
            </Button>
            <Button
              variant={range === "6m" ? "default" : "ghost"}
              size="xs"
              onClick={() => setRange("6m")}
              className="text-[11px] h-6 px-2 rounded-md"
            >
              6 Months
            </Button>
            <Button
              variant={range === "1y" ? "default" : "ghost"}
              size="xs"
              onClick={() => setRange("1y")}
              className="text-[11px] h-6 px-2 rounded-md"
            >
              1 Year
            </Button>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-4 space-y-4">
        {/* Streak Metrics Bar */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-lg border bg-muted/15 p-2.5">
            <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
              <Flame className="size-3 text-orange-500" />
              Current Streak
            </span>
            <p className="mt-1 text-lg font-bold text-foreground">
              {streakStats.currentStreak}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                days
              </span>
            </p>
          </div>

          <div className="rounded-lg border bg-muted/15 p-2.5">
            <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
              <Trophy className="size-3 text-amber-500" />
              Longest Streak
            </span>
            <p className="mt-1 text-lg font-bold text-foreground">
              {streakStats.longestStreak}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                days
              </span>
            </p>
          </div>

          <div className="rounded-lg border bg-muted/15 p-2.5">
            <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
              <CalendarIcon className="size-3 text-primary" />
              Workouts in Period
            </span>
            <p className="mt-1 text-lg font-bold text-foreground">
              {streakStats.periodWorkouts}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                sessions
              </span>
            </p>
          </div>

          <div className="rounded-lg border bg-muted/15 p-2.5">
            <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
              Total Time
            </span>
            <p className="mt-1 text-lg font-bold text-foreground">
              {streakStats.periodHours}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                hours
              </span>
            </p>
          </div>
        </div>

        {/* The GitHub Commit-style Heatmap Grid */}
        <TooltipProvider delay={0}>
          <div className="relative">
            <div
              ref={scrollContainerRef}
              className="overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-muted"
            >
              <div className="inline-block min-w-full">
                {/* Month Labels along top */}
                <div className="relative h-4 text-[10px] text-muted-foreground font-semibold mb-2 select-none">
                  {monthLabels.map((m, idx) => (
                    <span
                      key={idx}
                      style={{
                        left: `${32 + m.weekIndex * 17}px`,
                      }}
                      className="absolute top-0 whitespace-nowrap text-muted-foreground/90 font-medium"
                    >
                      {m.label}
                    </span>
                  ))}
                </div>

                {/* Grid with Day of Week labels on left */}
                <div className="flex items-start gap-2">
                  {/* Day labels (Mon, Wed, Fri) */}
                  <div className="flex flex-col gap-[3px] text-[9px] text-muted-foreground font-medium pt-0.5 w-6 text-right select-none">
                    <span className="h-[14px] leading-[14px] opacity-0">
                      Sun
                    </span>
                    <span className="h-[14px] leading-[14px]">Mon</span>
                    <span className="h-[14px] leading-[14px] opacity-0">
                      Tue
                    </span>
                    <span className="h-[14px] leading-[14px]">Wed</span>
                    <span className="h-[14px] leading-[14px] opacity-0">
                      Thu
                    </span>
                    <span className="h-[14px] leading-[14px]">Fri</span>
                    <span className="h-[14px] leading-[14px] opacity-0">
                      Sat
                    </span>
                  </div>

                  {/* Week Columns */}
                  <div className="flex gap-[3px]">
                    {weeks.map((week, wIdx) => (
                      <div
                        key={wIdx}
                        className="flex flex-col gap-[3px] shrink-0"
                      >
                        {week.map((day, dIdx) => {
                          const hasWorkouts = day.workouts.length > 0;
                          const isSelected =
                            selectedDay?.dateKey === day.dateKey;

                          return (
                            <Tooltip key={dIdx}>
                              <TooltipTrigger
                                render={
                                  <button
                                    type="button"
                                    onClick={() => setSelectedDay(day)}
                                    aria-label={`${formatDate(day.dateKey)}: ${day.minutes} mins`}
                                    className={`size-[14px] rounded-[2px] transition-all cursor-pointer outline-hidden focus-visible:ring-1 focus-visible:ring-ring ${getLevelColor(
                                      day.level,
                                    )} ${
                                      isSelected
                                        ? "ring-2 ring-primary ring-offset-1 ring-offset-background scale-110 z-10"
                                        : ""
                                    }`}
                                  />
                                }
                              />
                              <TooltipContent
                                side="top"
                                className="text-[11px] p-2 max-w-[200px] shadow-lg rounded-md"
                              >
                                <div className="font-semibold text-foreground">
                                  {formatDate(day.dateKey, {
                                    weekday: "short",
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  })}
                                </div>
                                {hasWorkouts ? (
                                  <div className="mt-1 space-y-0.5 text-muted-foreground">
                                    <p className="text-emerald-500 dark:text-emerald-400 font-medium">
                                      ⏱️ {day.minutes} min workout (
                                      {day.workouts.length} session
                                      {day.workouts.length === 1 ? "" : "s"})
                                    </p>
                                    <div className="space-y-0.5 pt-0.5 border-t border-border/50 text-[10px]">
                                      {day.workouts.map((w, idx) => (
                                        <p
                                          key={idx}
                                          className="truncate text-foreground font-medium"
                                        >
                                          • {w.name}
                                        </p>
                                      ))}
                                    </div>
                                  </div>
                                ) : (
                                  <p className="text-muted-foreground mt-0.5 text-[10px]">
                                    No workout recorded
                                  </p>
                                )}
                              </TooltipContent>
                            </Tooltip>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </TooltipProvider>

        {/* Legend & Selected Day info */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-t pt-3 text-xs text-muted-foreground">
          {/* Mobile selected day display */}
          <div>
            {selectedDay ? (
              <div className="flex items-center gap-1.5 text-foreground font-medium text-[11px]">
                <CalendarIcon className="size-3.5 text-primary" />
                <span>
                  {formatDate(selectedDay.dateKey, {
                    month: "short",
                    day: "numeric",
                  })}
                  :
                </span>
                {selectedDay.workouts.length > 0 ? (
                  <span className="text-emerald-600 dark:text-emerald-400">
                    {selectedDay.minutes} min (
                    {selectedDay.workouts.map((w) => w.name).join(", ")})
                  </span>
                ) : (
                  <span className="text-muted-foreground font-normal">
                    Rest Day
                  </span>
                )}
              </div>
            ) : (
              <span className="text-[11px] text-muted-foreground">
                Hover or tap any square to see workout details
              </span>
            )}
          </div>

          {/* Color Level Legend */}
          <div className="flex items-center gap-1.5 self-end sm:self-auto text-[11px]">
            <span>Less time</span>
            <div className="flex items-center gap-1">
              <span
                className="size-3 rounded-[2px] bg-muted/40 border border-transparent"
                title="0 min"
              />
              <span
                className="size-3 rounded-[2px] bg-emerald-500/30 border border-emerald-500/20"
                title="1-30 min"
              />
              <span
                className="size-3 rounded-[2px] bg-emerald-500/55 border border-emerald-500/40"
                title="31-55 min"
              />
              <span
                className="size-3 rounded-[2px] bg-emerald-500/80 border border-emerald-500/60"
                title="56-80 min"
              />
              <span
                className="size-3 rounded-[2px] bg-emerald-600 dark:bg-emerald-400 border border-emerald-700"
                title="80+ min"
              />
            </div>
            <span>More time</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
