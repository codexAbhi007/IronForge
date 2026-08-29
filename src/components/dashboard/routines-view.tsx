"use client";

import { useState } from "react";
import {
  CalendarRange,
  CheckCircle2,
  Dumbbell,
  Edit,
  Layers,
  Plus,
  Share2,
  Trash2,
} from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { exportRoutineToPdf } from "@/lib/pdf-generator";
import { STARTER_ROUTINES } from "@/lib/starter-routines";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  const [routineToDelete, setRoutineToDelete] = useState<Routine | null>(null);
  const [isExportingPdfId, setIsExportingPdfId] = useState<string | null>(null);

  const [activeSessionToStart, setActiveSessionToStart] = useState<{
    routineId: string;
    routineDayId: string;
    dayName: string;
    routineName: string;
  } | null>(null);

  const handleExportPdf = async (routine: Routine) => {
    try {
      setIsExportingPdfId(routine.id);
      await exportRoutineToPdf({
        routine,
        exercises: data.exercises,
        profile: data.profile,
      });
    } catch (err) {
      console.error("Failed to export routine PDF:", err);
    } finally {
      setIsExportingPdfId(null);
    }
  };

  const activeGymSession = data.profile?.activeGymSession || null;

  const isRoutineInActiveSession = (routineId: string) => {
    if (!activeGymSession) return false;
    return (
      activeGymSession.routineId === routineId ||
      Boolean(data.routines.find((r) => r.id === routineId)?.isActive)
    );
  };

  const handleConfirmDeleteRoutine = () => {
    if (!routineToDelete) return;
    if (isRoutineInActiveSession(routineToDelete.id)) {
      setRoutineToDelete(null);
      return;
    }
    replaceData({
      ...data,
      routines: data.routines.filter((r) => r.id !== routineToDelete.id),
    });
    setRoutineToDelete(null);
  };

  const handleSetActiveRoutine = (id: string) => {
    const updatedRoutines = data.routines.map((r) => ({
      ...r,
      isActive: r.id === id,
    }));
    const updatedPrograms = (data.programs || []).map((p) => ({
      ...p,
      isActive: false,
    }));
    replaceData({
      ...data,
      routines: updatedRoutines,
      programs: updatedPrograms,
    });
  };

  const handleCreateNew = () => {
    setEditingRoutine(null);
    setOpenEditor(true);
  };

  const handleEditRoutine = (routine: Routine) => {
    setEditingRoutine(routine);
    setOpenEditor(true);
  };

  const handleRestoreStarterRoutines = () => {
    const hasActiveRoutine = data.routines.some((r) => r.isActive);
    const existingIds = new Set(data.routines.map((r) => r.id));
    const startersToInsert = STARTER_ROUTINES.map((sr) => ({
      ...sr,
      isActive: hasActiveRoutine ? false : sr.isActive,
    })).filter((sr) => !existingIds.has(sr.id));

    if (startersToInsert.length === 0) return;

    replaceData({
      ...data,
      routines: [...data.routines, ...startersToInsert],
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Dumbbell className="size-5 text-primary" />
            Routine &amp; Split Manager
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Configure, periodize, and activate your weekly workout splits.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            size="sm"
            variant="outline"
            onClick={handleRestoreStarterRoutines}
            className="gap-1.5 font-medium shadow-xs"
          >
            <Layers className="size-3.5" />
            Load Base Routines
          </Button>

          {data.routines.length > 0 && (
            <Button
              size="sm"
              onClick={handleCreateNew}
              className="gap-1.5 font-medium shadow-xs"
            >
              <Plus className="size-3.5" />
              Create New Routine
            </Button>
          )}
        </div>
      </div>

      {/* Live Gym Session Warning Banner */}
      {activeGymSession && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="relative flex size-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
            </span>
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-foreground">
                Live Gym Workout Session in Progress ({activeGymSession.workoutName || "Active Routine"})
              </p>
              <p className="text-[11px] text-muted-foreground">
                Active routine split is locked to protect live logged sets and progress.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Routine Editor Dialog */}
      <RoutineEditorDialog
        key={
          editingRoutine
            ? editingRoutine.id
            : openEditor
              ? "new-open"
              : "new-closed"
        }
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
            <CalendarRange className="size-6" />
          </div>
          <h3 className="text-sm font-semibold">No Routines to show</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-4">
            Get started by loading the official base routines (6 Day PPL &amp;
            Upper Lower Split) or creating your own custom routine.
          </p>

          <div className="flex items-center justify-center gap-2 flex-wrap">
            <Button
              size="sm"
              onClick={handleRestoreStarterRoutines}
              className="gap-1.5 font-medium shadow-xs"
            >
              <Layers className="size-3.5" />
              Load Base Starter Routines
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleCreateNew}
              className="gap-1.5 font-medium shadow-xs"
            >
              <Plus className="size-3.5" />
              Custom Routine
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {data.routines.map((routine) => {
            const isLocked = isRoutineInActiveSession(routine.id);

            return (
              <Card
                key={routine.id}
                className={`rounded-xl border bg-card shadow-xs transition-all flex flex-col ${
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
                          <div className="flex items-center gap-1.5">
                            <Badge className="bg-primary text-primary-foreground gap-1 text-[10px] py-0">
                              <CheckCircle2 className="size-3" />
                              Active Routine
                            </Badge>
                            {activeGymSession && (
                              <Badge
                                variant="outline"
                                className="border-emerald-500/50 text-emerald-500 bg-emerald-500/10 gap-1 text-[10px] py-0 font-mono"
                              >
                                🔒 Live In-Session
                              </Badge>
                            )}
                          </div>
                        ) : isLocked ? (
                          <Badge
                            variant="outline"
                            className="border-emerald-500/50 text-emerald-500 bg-emerald-500/10 gap-1 text-[10px] py-0 font-mono"
                          >
                            🔒 Live In-Session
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
                        onClick={() => handleExportPdf(routine)}
                        disabled={isExportingPdfId === routine.id}
                        className="text-muted-foreground hover:text-primary"
                        title="Share & Export Routine PDF"
                      >
                        <Share2 className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => handleEditRoutine(routine)}
                        className="text-muted-foreground hover:text-foreground"
                        title="Edit Routine"
                      >
                        <Edit className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={isLocked}
                        onClick={() => setRoutineToDelete(routine)}
                        className={
                          isLocked
                            ? "text-muted-foreground/20 cursor-not-allowed opacity-30 hover:bg-transparent"
                            : "text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        }
                        title={
                          isLocked
                            ? "Cannot delete active routine while a live gym session is in progress"
                            : "Delete Routine"
                        }
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-4 space-y-4">
                  {/* Weekly Schedule Mini Grid */}
                  {routine.schedule && (
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                        Weekly Schedule
                      </span>
                      <div className="grid grid-cols-7 gap-1 text-center">
                        {DAYS_ORDER.map((d) => {
                          const assignedDayId = routine.schedule?.[d.key];
                          const assignedDay = routine.days.find(
                            (day) => day.id === assignedDayId,
                          );

                          return (
                            <div
                              key={d.key}
                              className={`rounded-md p-1 border text-center transition-colors ${
                                assignedDay
                                  ? "bg-primary/10 border-primary/30 text-primary font-medium"
                                  : "bg-muted/30 border-border/40 text-muted-foreground"
                              }`}
                            >
                              <div className="text-[9px] uppercase font-bold">
                                {d.short}
                              </div>
                              <div className="text-[10px] truncate max-w-full font-mono mt-0.5">
                                {assignedDay ? assignedDay.name : "Rest"}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Routine Days List */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                      Days &amp; Focus ({routine.days.length} Days)
                    </span>
                    <div className="space-y-2">
                      {routine.days.map((day: RoutineDay, idx) => {
                        const totalSets = day.exercises.reduce(
                          (acc, e) => acc + (e.sets?.length || 0),
                          0,
                        );

                        return (
                          <div
                            key={day.id}
                            className="flex items-center justify-between rounded-lg border bg-muted/20 p-2.5 text-xs hover:border-primary/30 transition-colors"
                          >
                            <div className="space-y-0.5 min-w-0 pr-2">
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-foreground truncate">
                                  {idx + 1}. {day.name}
                                </span>
                              </div>
                              <div className="text-[10px] text-muted-foreground flex items-center gap-2">
                                <span>{day.exercises.length} exercises</span>
                                <span>·</span>
                                <span>{totalSets} sets</span>
                              </div>
                            </div>

                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() =>
                                setActiveSessionToStart({
                                  routineId: routine.id,
                                  routineDayId: day.id,
                                  dayName: day.name,
                                  routineName: routine.name,
                                })
                              }
                              className="gap-1 text-xs shrink-0"
                            >
                              Start
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Delete Routine Confirmation Dialog */}
      <AlertDialog
        open={Boolean(routineToDelete)}
        onOpenChange={(open) => {
          if (!open) setRoutineToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {routineToDelete && isRoutineInActiveSession(routineToDelete.id)
                ? "Routine Locked (Session in Progress)"
                : "Delete Routine Split"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {routineToDelete && isRoutineInActiveSession(routineToDelete.id) ? (
                "This routine is currently active in your ongoing live gym workout session. You cannot delete or modify it until you finish or cancel the session from the dashboard."
              ) : (
                `Are you sure you want to delete this routine split (${routineToDelete?.name})? This will remove all day assignments and exercises configured inside this routine.`
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            {routineToDelete && isRoutineInActiveSession(routineToDelete.id) ? (
              <AlertDialogCancel onClick={() => setRoutineToDelete(null)}>
                Got it
              </AlertDialogCancel>
            ) : (
              <>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleConfirmDeleteRoutine}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Delete Routine
                </AlertDialogAction>
              </>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
