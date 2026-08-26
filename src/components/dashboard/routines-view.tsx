"use client";

import { useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Dumbbell,
  Edit,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import type { DayOfWeek, Routine, RoutineDay } from "@/lib/types";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { NewWorkoutDialog } from "./new-workout-dialog";
import { RoutineEditorDialog } from "./routine-editor-dialog";

const DAYS_ORDER: { key: DayOfWeek; label: string; short: string }[] = [
  { key: "monday", label: "Monday", short: "Mon" },
  { key: "tuesday", label: "Tuesday", short: "Tue" },
  { key: "wednesday", label: "Wednesday", short: "Wed" },
  { key: "thursday", label: "Thursday", short: "Thu" },
  { key: "friday", label: "Friday", short: "Fri" },
  { key: "saturday", label: "Saturday", short: "Sat" },
  { key: "sunday", label: "Sunday", short: "Sun" },
];

export function RoutinesView() {
  const { data, replaceData } = useIronForge();
  const [editingRoutine, setEditingRoutine] = useState<Routine | null>(null);
  const [openEditor, setOpenEditor] = useState(false);

  const [activeSessionToStart, setActiveSessionToStart] = useState<{
    routineId: string;
    routineDayId: string;
    dayName: string;
    routineName: string;
  } | null>(null);

  const handleDeleteRoutine = (id: string) => {
    replaceData({
      ...data,
      routines: data.routines.filter((r) => r.id !== id),
    });
  };

  const handleSetActiveRoutine = (id: string) => {
    replaceData({
      ...data,
      routines: data.routines.map((r) => ({
        ...r,
        isActive: r.id === id,
      })),
    });
  };

  const handleEditRoutine = (routine: Routine) => {
    setEditingRoutine(routine);
    setOpenEditor(true);
  };

  const handleCreateNew = () => {
    setEditingRoutine(null);
    setOpenEditor(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <CalendarDays className="size-5 text-primary" />
            Routine Splits & Templates
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Organize workouts into structured multi-day splits, assign weekly
            schedules, and pre-configure exercises & target sets.
          </p>
        </div>

        <Button
          size="sm"
          onClick={handleCreateNew}
          className="gap-1.5 font-medium"
        >
          <Sparkles className="size-3.5" />
          Create New Split
        </Button>
      </div>

      {/* Routine Editor Dialog */}
      <RoutineEditorDialog
        routineToEdit={editingRoutine}
        open={openEditor}
        onOpenChange={(open) => {
          setOpenEditor(open);
          if (!open) setEditingRoutine(null);
        }}
      />

      {/* Quick Launch Workout from Routine */}
      {activeSessionToStart && (
        <NewWorkoutDialog
          open={Boolean(activeSessionToStart)}
          onOpenChange={(open) => {
            if (!open) setActiveSessionToStart(null);
          }}
          initialRoutineId={activeSessionToStart.routineId}
          initialRoutineDayId={activeSessionToStart.routineDayId}
          defaultWorkoutName={`${activeSessionToStart.routineName} - ${activeSessionToStart.dayName}`}
        />
      )}

      {/* Routines Grid */}
      {data.routines.length === 0 ? (
        <Card className="rounded-xl border bg-card p-12 text-center shadow-xs">
          <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto mb-3">
            <CalendarDays className="size-6" />
          </div>
          <h3 className="text-sm font-semibold">
            No Routine Splits Configured
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-4">
            Build your training routine (e.g. 6-Day PPL x 2, Upper/Lower, Full
            Body), assign exercises, and schedule your workout days.
          </p>
          <Button
            size="sm"
            onClick={handleCreateNew}
            className="gap-1.5 font-medium"
          >
            <Sparkles className="size-3.5" />
            Create Your First Split
          </Button>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {data.routines.map((routine) => {
            return (
              <Card
                key={routine.id}
                className={`rounded-xl border bg-card shadow-xs transition-all flex flex-col justify-between ${
                  routine.isActive
                    ? "border-primary/60 ring-1 ring-primary/20"
                    : ""
                }`}
              >
                <CardHeader className="pb-3 border-b">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-base font-bold text-foreground">
                          {routine.name}
                        </CardTitle>
                        {routine.isActive ? (
                          <Badge className="bg-primary text-primary-foreground gap-1 text-[10px] py-0">
                            <CheckCircle2 className="size-3" />
                            Active Routine
                          </Badge>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetActiveRoutine(routine.id)}
                            className="text-[10px] text-muted-foreground hover:text-primary underline font-medium"
                          >
                            Set as Active
                          </button>
                        )}
                      </div>
                      {routine.notes && (
                        <CardDescription className="text-xs">
                          {routine.notes}
                        </CardDescription>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => handleEditRoutine(routine)}
                        className="text-muted-foreground hover:text-foreground"
                        title="Edit Split"
                      >
                        <Edit className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => handleDeleteRoutine(routine.id)}
                        className="text-muted-foreground hover:text-destructive"
                        title="Delete Split"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>

                  {/* 7-Day Weekly Schedule Mini Bar */}
                  {routine.schedule && (
                    <div className="pt-2">
                      <div className="grid grid-cols-7 gap-1 text-center">
                        {DAYS_ORDER.map((day) => {
                          const assignedDayId = routine.schedule?.[day.key];
                          const assignedDay = routine.days.find(
                            (d) => d.id === assignedDayId,
                          );

                          return (
                            <div
                              key={day.key}
                              className={`p-1 rounded text-[10px] border transition-all ${
                                assignedDay
                                  ? "bg-primary/10 border-primary/40 font-semibold text-foreground"
                                  : "bg-muted/20 border-transparent text-muted-foreground"
                              }`}
                            >
                              <div className="text-[9px] uppercase tracking-tight text-muted-foreground">
                                {day.short}
                              </div>
                              <div className="truncate font-medium mt-0.5">
                                {assignedDay ? assignedDay.name : "Rest"}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </CardHeader>

                <CardContent className="pt-4 space-y-4 flex-1">
                  <div className="space-y-2.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                      <span>Days in Split ({routine.days.length})</span>
                      <span className="text-[10px] lowercase font-normal">
                        Click start to launch with preloaded sets
                      </span>
                    </span>

                    <div className="space-y-2">
                      {routine.days.map((day: RoutineDay) => (
                        <div
                          key={day.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-lg border bg-muted/15 hover:bg-muted/25 transition-all"
                        >
                          <div className="space-y-1 min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-xs text-foreground">
                                {day.name}
                              </span>
                              {day.notes && (
                                <span className="text-[11px] text-muted-foreground truncate">
                                  ({day.notes})
                                </span>
                              )}
                            </div>

                            {/* Exercises preview pills */}
                            {day.exercises.length > 0 ? (
                              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                                {day.exercises.map((rEx, i) => {
                                  const ex = data.exercises.find(
                                    (e) => e.id === rEx.exerciseId,
                                  );
                                  return (
                                    <span
                                      key={rEx.id || i}
                                      className="inline-flex items-center gap-1 text-[10px] bg-background border rounded px-1.5 py-0.5 text-muted-foreground"
                                    >
                                      <Dumbbell className="size-2.5 text-primary" />
                                      {ex?.name || "Exercise"} (
                                      {rEx.sets.length}s)
                                    </span>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="text-[10px] text-muted-foreground italic">
                                No pre-planned exercises added yet
                              </p>
                            )}
                          </div>

                          <Button
                            size="xs"
                            onClick={() =>
                              setActiveSessionToStart({
                                routineId: routine.id,
                                routineDayId: day.id,
                                dayName: day.name,
                                routineName: routine.name,
                              })
                            }
                            className="gap-1 text-xs shrink-0 self-end sm:self-auto font-medium"
                          >
                            <Dumbbell className="size-3" />
                            Start Day
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
