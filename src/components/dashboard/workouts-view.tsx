"use client";

import { useMemo, useState } from "react";
import {
  ClipboardList,
  Clock,
  History,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { formatDate } from "@/lib/utils";
import type { Workout } from "@/lib/types";
import { getExerciseTrackingFlags } from "@/lib/exercise-tracking";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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

export function WorkoutsView() {
  const { data, replaceData } = useIronForge();
  const [search, setSearch] = useState("");
  const [workoutToDelete, setWorkoutToDelete] = useState<Workout | null>(null);

  const profile = data.profile;
  const unit = profile?.unitSystem === "imperial" ? "lb" : "kg";

  const isWorkoutCompleted = (w: Workout) => {
    // Hide active in-progress check-in sessions until checkout
    if (w.checkInTime && !w.checkOutTime && !w.completedAt) {
      return false;
    }
    if (profile?.activeGymSession?.workoutId === w.id) {
      return false;
    }
    return true;
  };

  const filteredWorkouts = useMemo(() => {
    const completed = (data.workouts || []).filter(isWorkoutCompleted);
    const q = search.trim().toLowerCase();
    if (!q) return completed;

    return completed.filter(
      (w) =>
        w.name.toLowerCase().includes(q) ||
        (w.notes && w.notes.toLowerCase().includes(q)),
    );
  }, [data.workouts, profile?.activeGymSession, search]);

  const handleConfirmDelete = () => {
    if (!workoutToDelete) return;
    replaceData({
      ...data,
      workouts: data.workouts.filter((item) => item.id !== workoutToDelete.id),
    });
    setWorkoutToDelete(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <History className="size-5 text-primary" />
            Workout Log
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Review your past training sessions
          </p>
        </div>

        {filteredWorkouts.length > 0 && <NewWorkoutDialog />}
      </div>

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
        <Input
          placeholder="Search workouts..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-8 text-xs h-8"
        />
      </div>

      {/* List */}
      {filteredWorkouts.length === 0 ? (
        <Card className="rounded-xl border bg-card p-12 text-center shadow-xs">
          <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto mb-3">
            <ClipboardList className="size-6" />
          </div>
          <h3 className="text-sm font-semibold">No Workouts Found</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-4">
            {search
              ? "No workouts match your search query."
              : "You haven't logged any workouts yet."}
          </p>
          {!search && (
            <NewWorkoutDialog
              trigger={
                <Button size="sm" className="gap-1.5 font-medium shadow-xs">
                  <Plus className="size-3.5" />
                  AddWorkout
                </Button>
              }
            />
          )}
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredWorkouts.map((workout) => {
            const totalSets = workout.exercises.reduce(
              (acc, ex) => acc + ex.sets.length,
              0,
            );
            const totalVolume = workout.exercises.reduce((acc, ex) => {
              return (
                acc +
                ex.sets.reduce((sAcc, s) => {
                  return s.completed && s.weight && s.reps
                    ? sAcc + s.weight * s.reps
                    : sAcc;
                }, 0)
              );
            }, 0);

            return (
              <Card
                key={workout.id}
                className="rounded-xl border bg-card shadow-xs transition-all hover:border-foreground/20"
              >
                <CardHeader className="border-b pb-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-sm font-bold text-foreground">
                          {workout.name}
                        </CardTitle>
                        <Badge variant="outline" className="text-[10px] py-0">
                          {formatDate(workout.date)}
                        </Badge>
                        {(workout.startTime ||
                          workout.endTime ||
                          workout.durationMinutes) && (
                          <Badge
                            variant="secondary"
                            className="text-[10px] py-0 font-medium text-foreground gap-1"
                          >
                            <Clock className="size-2.5 text-primary" />
                            {workout.startTime && workout.endTime
                              ? `${workout.startTime} – ${workout.endTime} (${workout.durationMinutes || 0}m)`
                              : workout.startTime
                                ? `Started ${workout.startTime} (${workout.durationMinutes || 0}m)`
                                : `${workout.durationMinutes || 0} mins`}
                          </Badge>
                        )}
                        {workout.place && (
                          <Badge
                            variant="outline"
                            className="text-[10px] py-0 gap-1 text-muted-foreground"
                          >
                            <MapPin className="size-2.5 text-primary" />
                            {workout.place}
                          </Badge>
                        )}
                        {workout.isAttendanceOnly && (
                          <Badge className="bg-emerald-500/15 text-emerald-500 border-emerald-500/30 text-[9px] py-0">
                            ✓ QR Gate Attendance
                          </Badge>
                        )}
                      </div>
                      {workout.notes && (
                        <p className="text-xs text-muted-foreground mt-1 italic">
                          &quot;{workout.notes}&quot;
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="text-right text-[11px] text-muted-foreground">
                        <span className="font-semibold text-foreground">
                          {totalVolume > 0
                            ? `${totalVolume.toLocaleString()} ${unit}`
                            : "—"}
                        </span>{" "}
                        volume · {totalSets} sets
                      </div>

                      <NewWorkoutDialog
                        workoutToEdit={workout}
                        trigger={
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            className="text-muted-foreground hover:text-primary hover:bg-primary/10"
                            title="Edit Workout / Exercises"
                          >
                            <Pencil className="size-3" />
                          </Button>
                        }
                      />

                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => setWorkoutToDelete(workout)}
                        className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        title="Delete Workout"
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-3.5 space-y-3">
                  {workout.exercises.length === 0 ? (
                    <div className="p-4 rounded-lg border border-dashed text-center bg-muted/10 space-y-2">
                      <p className="text-xs text-muted-foreground">
                        Session recorded from gym check-in & check-out. No
                        exercises logged yet.
                      </p>
                      <NewWorkoutDialog
                        workoutToEdit={workout}
                        trigger={
                          <Button
                            size="xs"
                            variant="outline"
                            className="gap-1 text-xs font-semibold text-primary border-primary/40 hover:bg-primary/10"
                          >
                            <Plus className="size-3" />
                            Log Exercises for this Session
                          </Button>
                        }
                      />
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {workout.exercises.map((ex, idx) => {
                        const exDetail = data.exercises.find(
                          (item) => item.id === ex.exerciseId,
                        );

                        return (
                          <div
                            key={ex.id || idx}
                            className="rounded-lg border bg-muted/20 p-2.5 space-y-2 text-xs"
                          >
                            <div className="flex items-center justify-between border-b pb-1">
                              <span className="font-medium text-foreground">
                                {exDetail?.name || "Exercise"}
                              </span>
                              <span className="text-[10px] text-muted-foreground">
                                {ex.sets.length} sets
                              </span>
                            </div>

                            <div className="space-y-1 text-[11px]">
                              {ex.sets.map((s, sIdx) => {
                                const setLabel =
                                  s.setType === "custom" && s.customSetName
                                    ? s.customSetName
                                    : s.setType;

                                const flags = getExerciseTrackingFlags(
                                  exDetail?.type,
                                );

                                const loadDisplay =
                                  s.pin !== null && s.pin !== undefined
                                    ? `Pin #${s.pin}`
                                    : `${s.weight ?? 0} ${unit}`;

                                let metricsDisplay = `${loadDisplay} × ${s.reps ?? 0} reps`;
                                const timeVal =
                                  s.timeMinutes ?? s.timeSeconds ?? 5;
                                if (
                                  flags.hasTime &&
                                  !flags.hasWeight &&
                                  !flags.hasReps &&
                                  !flags.hasDistance
                                ) {
                                  metricsDisplay = `${timeVal} min`;
                                } else if (
                                  flags.hasReps &&
                                  !flags.hasWeight &&
                                  !flags.hasTime &&
                                  !flags.hasDistance
                                ) {
                                  metricsDisplay = `${s.reps ?? 0} reps`;
                                } else if (
                                  flags.hasDistance &&
                                  !flags.hasWeight &&
                                  !flags.hasReps &&
                                  !flags.hasTime
                                ) {
                                  metricsDisplay = `${s.distance ?? 1.0} km`;
                                } else if (
                                  flags.hasWeight &&
                                  !flags.hasReps &&
                                  !flags.hasTime &&
                                  !flags.hasDistance
                                ) {
                                  metricsDisplay = loadDisplay;
                                } else if (
                                  flags.hasDistance &&
                                  flags.hasTime &&
                                  !flags.hasWeight &&
                                  !flags.hasReps
                                ) {
                                  metricsDisplay = `${s.distance ?? 1.0} km (${timeVal} min)`;
                                } else if (
                                  flags.hasWeight &&
                                  flags.hasTime &&
                                  !flags.hasReps
                                ) {
                                  metricsDisplay = `${loadDisplay} (${timeVal} min)`;
                                } else if (
                                  flags.hasWeight &&
                                  flags.hasDistance &&
                                  !flags.hasReps &&
                                  !flags.hasTime
                                ) {
                                  metricsDisplay = `${loadDisplay} × ${s.distance ?? 1.0} km`;
                                } else if (
                                  flags.hasWeight &&
                                  flags.hasReps &&
                                  flags.hasDistance
                                ) {
                                  metricsDisplay = `${loadDisplay} × ${s.reps ?? 0} reps (${s.distance ?? 1.0} km)`;
                                }

                                return (
                                  <div
                                    key={s.id || sIdx}
                                    className="flex items-center justify-between text-muted-foreground"
                                  >
                                    <span>
                                      Set {sIdx + 1} ({setLabel}):
                                    </span>
                                    <span className="font-mono font-medium text-foreground">
                                      {metricsDisplay}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog
        open={Boolean(workoutToDelete)}
        onOpenChange={(open) => {
          if (!open) setWorkoutToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Workout Log</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this workout log (
              {workoutToDelete?.name})? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete}>
              Delete Workout
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
