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

  const handleConfirmDeleteRoutine = () => {
    if (!routineToDelete) return;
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

  const handleRestoreStarterRoutines = () => {
    const hasActiveRoutine = data.routines.some((r) => r.isActive);
    const existingIds = new Set(data.routines.map((r) => r.id));
    const startersToInsert = STARTER_ROUTINES.map((sr) => ({
      ...sr,
      isActive: hasActiveRoutine ? false : sr.isActive,
    }));

    const merged = [...data.routines];
    startersToInsert.forEach((sr) => {
      if (!existingIds.has(sr.id)) {
        merged.push(sr);
      }
    });
    replaceData({
      ...data,
      routines: merged,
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
            <Layers className="size-5 text-primary" />
            Routines
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Organize workouts into routines and assign days
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {data.routines.length < 2 && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleRestoreStarterRoutines}
              className="gap-1.5 text-xs font-medium shadow-xs"
            >
              <Layers className="size-3.5 text-primary" />
              Load Base Routines
            </Button>
          )}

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
                        onClick={() => setRoutineToDelete(routine)}
                        className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        title="Delete Routine"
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
                              className={`p-1 rounded text-[10px] border ${
                                assignedDay
                                  ? "bg-primary/10 border-primary/30 font-medium text-foreground"
                                  : "bg-muted/20 border-transparent text-muted-foreground"
                              }`}
                            >
                              <div className="text-[9px] uppercase tracking-tight text-muted-foreground">
                                {d.short}
                              </div>
                              <div className="truncate text-[10px] mt-0.5">
                                {assignedDay ? assignedDay.name : "Rest"}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Routine Days / Splits */}
                  <div className="space-y-2.5">
                    <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                      Splits & Days ({routine.days.length})
                    </span>

                    <div className="grid gap-2">
                      {routine.days.map((day: RoutineDay) => {
                        return (
                          <div
                            key={day.id}
                            className="rounded-lg border bg-muted/20 p-2.5 flex items-center justify-between text-xs gap-2"
                          >
                            <div className="space-y-0.5 min-w-0">
                              <div className="font-semibold text-foreground truncate">
                                {day.name}
                              </div>
                              <div className="text-[11px] text-muted-foreground">
                                {day.exercises.length} exercises
                                {day.notes ? ` · ${day.notes}` : ""}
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
            <AlertDialogTitle>Delete Routine Split</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this routine split (
              {routineToDelete?.name})? This will remove all day assignments and
              exercises configured inside this routine.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDeleteRoutine}>
              Delete Routine
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
