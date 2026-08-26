"use client";

import { useState } from "react";
import { Plus, Trash2, Dumbbell, Sparkles } from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { createId, todayKey } from "@/lib/utils";
import type {
  Workout,
  WorkoutExercise,
  WorkoutSet,
  SetType,
} from "@/lib/types";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { NewExerciseDialog } from "./new-exercise-dialog";

interface NewWorkoutDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  initialRoutineId?: string;
  initialRoutineDayId?: string;
  defaultWorkoutName?: string;
  onWorkoutCreated?: (workout: Workout) => void;
}

export function NewWorkoutDialog({
  open: openProp,
  onOpenChange: setOpenProp,
  trigger,
  initialRoutineId,
  initialRoutineDayId,
  defaultWorkoutName,
  onWorkoutCreated,
}: NewWorkoutDialogProps) {
  const { data, replaceData } = useIronForge();
  const [internalOpen, setInternalOpen] = useState(false);

  const open = openProp !== undefined ? openProp : internalOpen;
  const setOpen = setOpenProp || setInternalOpen;

  const [name, setName] = useState(defaultWorkoutName || "Workout Session");
  const [date, setDate] = useState(todayKey());
  const [notes, setNotes] = useState("");
  const [exercises, setExercises] = useState<
    {
      exerciseId: string;
      sets: { weight: string; reps: string; setType: SetType }[];
    }[]
  >([]);
  const [error, setError] = useState<string | null>(null);

  const handleAddExercise = (exerciseId: string) => {
    if (!exerciseId) return;
    setExercises((curr) => [
      ...curr,
      {
        exerciseId,
        sets: [
          { weight: "60", reps: "10", setType: "normal" },
          { weight: "60", reps: "10", setType: "normal" },
          { weight: "60", reps: "10", setType: "normal" },
        ],
      },
    ]);
  };

  const handleRemoveExercise = (index: number) => {
    setExercises((curr) => curr.filter((_, i) => i !== index));
  };

  const handleAddSet = (exerciseIndex: number) => {
    setExercises((curr) =>
      curr.map((ex, i) => {
        if (i !== exerciseIndex) return ex;
        const lastSet = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              weight: lastSet ? lastSet.weight : "60",
              reps: lastSet ? lastSet.reps : "10",
              setType: "normal",
            },
          ],
        };
      }),
    );
  };

  const handleRemoveSet = (exerciseIndex: number, setIndex: number) => {
    setExercises((curr) =>
      curr.map((ex, i) => {
        if (i !== exerciseIndex) return ex;
        return {
          ...ex,
          sets: ex.sets.filter((_, sIdx) => sIdx !== setIndex),
        };
      }),
    );
  };

  const handleUpdateSet = (
    exerciseIndex: number,
    setIndex: number,
    field: "weight" | "reps" | "setType",
    value: string,
  ) => {
    setExercises((curr) =>
      curr.map((ex, i) => {
        if (i !== exerciseIndex) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, sIdx) => {
            if (sIdx !== setIndex) return s;
            return { ...s, [field]: value };
          }),
        };
      }),
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter a workout name.");
      return;
    }

    const now = new Date().toISOString();
    const formattedExercises: WorkoutExercise[] = exercises.map((ex, exIdx) => {
      const workoutSets: WorkoutSet[] = ex.sets.map((s) => ({
        id: createId("set"),
        setType: s.setType,
        customSetName: "",
        completed: true,
        weight: Number(s.weight) || 0,
        reps: Number(s.reps) || 0,
        timeSeconds: null,
        distance: null,
        pin: null,
        notes: "",
      }));

      return {
        id: createId("w_ex"),
        exerciseId: ex.exerciseId,
        order: exIdx + 1,
        supersetGroupId: null,
        notes: "",
        sets: workoutSets,
      };
    });

    const newWorkout: Workout = {
      id: createId("workout"),
      date: date || todayKey(),
      name: name.trim(),
      notes: notes.trim(),
      routineId: initialRoutineId || null,
      routineDayId: initialRoutineDayId || null,
      startedAt: now,
      completedAt: now,
      exercises: formattedExercises,
    };

    replaceData({
      ...data,
      workouts: [newWorkout, ...data.workouts],
    });

    onWorkoutCreated?.(newWorkout);
    setName("Workout Session");
    setNotes("");
    setExercises([]);
    setError(null);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? (
        <DialogTrigger render={trigger as React.ReactElement} />
      ) : (
        <DialogTrigger
          render={
            <Button size="sm" className="gap-1.5">
              <Plus className="size-3.5" />
              Log Workout
            </Button>
          }
        />
      )}

      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <form onSubmit={handleSubmit} className="space-y-5">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Dumbbell className="size-4 text-primary" />
              Log Workout Session
            </DialogTitle>
            <DialogDescription>
              Record the exercises, sets, weights, and reps performed in this
              workout.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="w-name">Workout Name</Label>
              <Input
                id="w-name"
                placeholder="e.g. Upper Body Hypertrophy"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(null);
                }}
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="w-date">Workout Date</Label>
              <Input
                id="w-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="w-notes">Notes / Session Feedback (Optional)</Label>
            <Input
              id="w-notes"
              placeholder="e.g. Felt strong on bench press, energy was high."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {/* Exercise List */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between border-b pb-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Exercises & Sets ({exercises.length})
              </h4>

              <div className="flex items-center gap-2">
                {data.exercises.length > 0 ? (
                  <Select
                    onValueChange={(val: unknown) => {
                      if (typeof val === "string" && val) {
                        handleAddExercise(val);
                      }
                    }}
                  >
                    <SelectTrigger className="h-7 text-xs w-[160px]">
                      <SelectValue placeholder="+ Add Exercise" />
                    </SelectTrigger>
                    <SelectContent>
                      {data.exercises.map((ex) => (
                        <SelectItem key={ex.id} value={ex.id}>
                          {ex.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : null}

                <NewExerciseDialog
                  trigger={
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="gap-1"
                    >
                      <Plus className="size-3" />
                      Create New
                    </Button>
                  }
                  onExerciseCreated={(newEx) => handleAddExercise(newEx.id)}
                />
              </div>
            </div>

            {exercises.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-8 text-center text-muted-foreground">
                <Sparkles className="size-8 opacity-40 mb-2" />
                <p className="text-xs font-medium">No exercises added yet</p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Pick an existing exercise or create a new one to log your
                  sets.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {exercises.map((ex, exIdx) => {
                  const exerciseInfo = data.exercises.find(
                    (item) => item.id === ex.exerciseId,
                  );
                  return (
                    <div
                      key={exIdx}
                      className="rounded-lg border bg-muted/20 p-3 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-xs text-foreground flex items-center gap-2">
                          <span className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-primary text-[10px]">
                            {exIdx + 1}
                          </span>
                          {exerciseInfo ? exerciseInfo.name : "Exercise"}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => handleRemoveExercise(exIdx)}
                          className="text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="size-3" />
                        </Button>
                      </div>

                      {/* Sets list */}
                      <div className="space-y-2">
                        <div className="grid grid-cols-12 gap-2 text-[10px] font-semibold text-muted-foreground uppercase px-1">
                          <span className="col-span-2">Set</span>
                          <span className="col-span-3">
                            Weight (
                            {data.profile?.unitSystem === "imperial"
                              ? "lb"
                              : "kg"}
                            )
                          </span>
                          <span className="col-span-3">Reps</span>
                          <span className="col-span-3">Type</span>
                          <span className="col-span-1"></span>
                        </div>

                        {ex.sets.map((set, sIdx) => (
                          <div
                            key={sIdx}
                            className="grid grid-cols-12 gap-2 items-center"
                          >
                            <span className="col-span-2 text-xs font-medium text-muted-foreground pl-1">
                              #{sIdx + 1}
                            </span>
                            <div className="col-span-3">
                              <Input
                                type="number"
                                step="0.5"
                                className="h-7 text-xs"
                                value={set.weight}
                                onChange={(e) =>
                                  handleUpdateSet(
                                    exIdx,
                                    sIdx,
                                    "weight",
                                    e.target.value,
                                  )
                                }
                              />
                            </div>
                            <div className="col-span-3">
                              <Input
                                type="number"
                                className="h-7 text-xs"
                                value={set.reps}
                                onChange={(e) =>
                                  handleUpdateSet(
                                    exIdx,
                                    sIdx,
                                    "reps",
                                    e.target.value,
                                  )
                                }
                              />
                            </div>
                            <div className="col-span-3">
                              <Select
                                value={set.setType}
                                onValueChange={(val: unknown) => {
                                  if (typeof val === "string") {
                                    handleUpdateSet(
                                      exIdx,
                                      sIdx,
                                      "setType",
                                      val as SetType,
                                    );
                                  }
                                }}
                              >
                                <SelectTrigger className="h-7 text-xs w-full">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="normal">Normal</SelectItem>
                                  <SelectItem value="warmup">Warmup</SelectItem>
                                  <SelectItem value="failure">
                                    Failure
                                  </SelectItem>
                                  <SelectItem value="dropset">
                                    Drop Set
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="col-span-1 flex justify-end">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                disabled={ex.sets.length <= 1}
                                onClick={() => handleRemoveSet(exIdx, sIdx)}
                              >
                                <Trash2 className="size-2.5" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="xs"
                        onClick={() => handleAddSet(exIdx)}
                        className="text-primary text-[11px] h-6 px-2 hover:bg-primary/10"
                      >
                        + Add Set
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}

            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Complete & Save Workout</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
