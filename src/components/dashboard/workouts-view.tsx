"use client";

import { useMemo, useState } from "react";
import {
  ChevronRight,
  ClipboardList,
  Clock,
  Dumbbell,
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
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  const [selectedWorkoutDetails, setSelectedWorkoutDetails] =
    useState<Workout | null>(null);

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
                  Add Workout
                </Button>
              }
            />
          )}
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredWorkouts.map((workout) => {
            const workoutExercises = workout.exercises || [];
            let totalSets = 0;
            let totalVolume = 0;
            workoutExercises.forEach((ex) => {
              totalSets += ex.sets?.length || 0;
              (ex.sets || []).forEach((s) => {
                if (s.completed && s.weight && s.reps) {
                  totalVolume += s.weight * s.reps;
                }
              });
            });

            return (
              <Card
                key={workout.id}
                onClick={() => setSelectedWorkoutDetails(workout)}
                className="rounded-xl border bg-card p-4 sm:p-5 shadow-xs transition-all hover:border-primary/50 hover:shadow-sm cursor-pointer group"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm sm:text-base font-bold text-foreground group-hover:text-primary transition-colors">
                        {workout.name}
                      </h3>
                      <Badge variant="outline" className="text-[10px]">
                        {formatDate(workout.date)}
                      </Badge>
                      {workout.durationMinutes && (
                        <Badge
                          variant="secondary"
                          className="text-[10px] font-mono"
                        >
                          ⏱️ {workout.durationMinutes} mins
                        </Badge>
                      )}
                      {workout.isAttendanceOnly && (
                        <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[10px]">
                          ✓ Gym Gate Attendance
                        </Badge>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 text-xs text-muted-foreground flex-wrap">
                      {workout.place && (
                        <span className="flex items-center gap-1">
                          <MapPin className="size-3 text-muted-foreground/80" />
                          {workout.place}
                        </span>
                      )}
                      {workout.startTime && (
                        <span className="flex items-center gap-1 font-mono">
                          <Clock className="size-3 text-muted-foreground/80" />
                          {workout.startTime}
                          {workout.endTime ? ` - ${workout.endTime}` : ""}
                        </span>
                      )}
                      <span>·</span>
                      <span>{workoutExercises.length} exercises</span>
                      <span>·</span>
                      <span>{totalSets} sets</span>
                      {totalVolume > 0 && (
                        <>
                          <span>·</span>
                          <span className="font-semibold text-foreground font-mono">
                            {totalVolume.toLocaleString()} {unit} vol
                          </span>
                        </>
                      )}
                    </div>

                    {workout.notes && (
                      <p className="text-xs text-muted-foreground italic line-clamp-1">
                        &quot;{workout.notes}&quot;
                      </p>
                    )}
                  </div>

                  {/* Actions & Click indicator */}
                  <div
                    className="flex items-center gap-2 shrink-0 self-start sm:self-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <NewWorkoutDialog
                      workoutToEdit={workout}
                      trigger={
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5 text-xs font-medium shadow-2xs"
                        >
                          <Pencil className="size-3" />
                          Edit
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
                      <Trash2 className="size-3.5" />
                    </Button>

                    <ChevronRight className="size-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition-all hidden sm:block ml-1" />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Workout Details Popup Modal */}
      <Dialog
        open={Boolean(selectedWorkoutDetails)}
        onOpenChange={(open) => {
          if (!open) setSelectedWorkoutDetails(null);
        }}
      >
        <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-0 gap-0 overflow-hidden rounded-xl bg-card border">
          {selectedWorkoutDetails && (
            <>
              <DialogHeader className="p-4 sm:p-5 border-b bg-muted/10 shrink-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <DialogTitle className="text-base sm:text-lg font-bold text-foreground">
                    {selectedWorkoutDetails.name}
                  </DialogTitle>
                  <Badge variant="outline" className="text-[10px]">
                    {formatDate(selectedWorkoutDetails.date)}
                  </Badge>
                  {selectedWorkoutDetails.durationMinutes && (
                    <Badge
                      variant="secondary"
                      className="text-[10px] font-mono"
                    >
                      ⏱️ {selectedWorkoutDetails.durationMinutes} mins
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1 flex-wrap">
                  {selectedWorkoutDetails.place && (
                    <span className="flex items-center gap-1">
                      <MapPin className="size-3" />{" "}
                      {selectedWorkoutDetails.place}
                    </span>
                  )}
                  {selectedWorkoutDetails.startTime && (
                    <span className="flex items-center gap-1 font-mono">
                      <Clock className="size-3" />{" "}
                      {selectedWorkoutDetails.startTime}
                      {selectedWorkoutDetails.endTime
                        ? ` - ${selectedWorkoutDetails.endTime}`
                        : ""}
                    </span>
                  )}
                  {selectedWorkoutDetails.notes && (
                    <span className="italic">
                      · &quot;{selectedWorkoutDetails.notes}&quot;
                    </span>
                  )}
                </div>
              </DialogHeader>

              {/* Scrollable Exercises Breakdown */}
              <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 flex-1">
                {selectedWorkoutDetails.exercises &&
                selectedWorkoutDetails.exercises.length > 0 ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {selectedWorkoutDetails.exercises.map((ex, idx) => {
                      const exDetail = data.exercises.find(
                        (item) => item.id === ex.exerciseId,
                      );
                      const flags = getExerciseTrackingFlags(exDetail?.type);

                      return (
                        <div
                          key={ex.id || idx}
                          className="rounded-lg border bg-muted/20 p-3 space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between border-b pb-1.5">
                            <span className="font-semibold text-foreground flex items-center gap-1.5">
                              <Dumbbell className="size-3.5 text-primary shrink-0" />
                              {exDetail?.name || "Exercise"}
                            </span>
                            <span className="text-[10px] text-muted-foreground font-mono">
                              {ex.sets.length} sets
                            </span>
                          </div>

                          <div className="space-y-1 text-[11px]">
                            {ex.sets.map((s, sIdx) => {
                              const setLabel =
                                s.setType === "custom" && s.customSetName
                                  ? s.customSetName
                                  : s.setType;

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
                ) : (
                  <p className="text-xs text-muted-foreground text-center py-6">
                    Session recorded from gym check-in &amp; check-out. No
                    exercises logged yet.
                  </p>
                )}
              </div>

              {/* Modal Footer with Edit & Delete */}
              <DialogFooter className="p-3 sm:p-4 border-t bg-muted/10 shrink-0 flex flex-row items-center justify-between gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const toDel = selectedWorkoutDetails;
                    setSelectedWorkoutDetails(null);
                    setWorkoutToDelete(toDel);
                  }}
                  className="text-xs text-destructive hover:bg-destructive/10 border-destructive/30"
                >
                  <Trash2 className="size-3.5 mr-1" />
                  Delete
                </Button>

                <div className="flex items-center gap-2">
                  <NewWorkoutDialog
                    workoutToEdit={selectedWorkoutDetails}
                    trigger={
                      <Button
                        size="sm"
                        className="text-xs font-semibold gap-1.5"
                      >
                        <Pencil className="size-3.5" />
                        Edit Workout
                      </Button>
                    }
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedWorkoutDetails(null)}
                    className="text-xs"
                  >
                    Close
                  </Button>
                </div>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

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
