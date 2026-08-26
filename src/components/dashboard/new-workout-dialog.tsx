"use client";

import { useEffect, useState } from "react";
import {
  Clock,
  Cog,
  Dumbbell,
  Layers,
  MapPin,
  Plus,
  Scale,
  Trash2,
} from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { createId, todayKey } from "@/lib/utils";
import type {
  SetType,
  Workout,
  WorkoutExercise,
  WorkoutSet,
} from "@/lib/types";

import { Badge } from "@/components/ui/badge";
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
} from "@/components/ui/select";
import { ExerciseSearchCombobox } from "./exercise-search-combobox";
import { NewExerciseDialog } from "./new-exercise-dialog";

interface SetItemState {
  weight: string;
  pin: string;
  reps: string;
  setType: SetType;
  customSetName: string;
}

interface ExerciseItemState {
  exerciseId: string;
  loadMode: "weight" | "pin";
  sets: SetItemState[];
}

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

  const unit = data.profile?.unitSystem === "imperial" ? "lb" : "kg";

  const defaultGym = data.profile?.gymName?.trim() || "Gym";
  const [name, setName] = useState(defaultWorkoutName || "Workout Session");
  const [place, setPlace] = useState(defaultGym);
  const [date, setDate] = useState(todayKey());
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("45");
  const [notes, setNotes] = useState("");
  const [exercises, setExercises] = useState<ExerciseItemState[]>([]);
  const [error, setError] = useState<string | null>(null);

  const calculateDuration = (start: string, end: string) => {
    if (!start || !end) return;
    const [startH, startM] = start.split(":").map(Number);
    const [endH, endM] = end.split(":").map(Number);
    if (isNaN(startH) || isNaN(startM) || isNaN(endH) || isNaN(endM)) return;

    let diff = endH * 60 + endM - (startH * 60 + startM);
    if (diff < 0) {
      diff += 24 * 60; // Crosses midnight
    }
    if (diff > 0) {
      setDurationMinutes(String(diff));
    }
  };

  const handleStartTimeChange = (val: string) => {
    setStartTime(val);
    if (val && endTime) {
      calculateDuration(val, endTime);
    }
  };

  const handleEndTimeChange = (val: string) => {
    setEndTime(val);
    if (startTime && val) {
      calculateDuration(startTime, val);
    }
  };

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (open) {
      setPlace(data.profile?.gymName?.trim() || "Gym");
      if (initialRoutineId && initialRoutineDayId) {
        const routine = data.routines.find((r) => r.id === initialRoutineId);
        const day = routine?.days.find((d) => d.id === initialRoutineDayId);
        if (routine && day) {
          setName(defaultWorkoutName || `${routine.name} - ${day.name}`);
          if (day.exercises.length > 0) {
            const preloaded: ExerciseItemState[] = day.exercises.map((rEx) => {
              const exDetail = data.exercises.find(
                (e) => e.id === rEx.exerciseId,
              );
              const isMachine = Boolean(exDetail?.isMachine);

              const sets: SetItemState[] = rEx.sets.map((s) => ({
                weight:
                  s.targetWeight !== null
                    ? String(s.targetWeight)
                    : isMachine
                      ? ""
                      : "60",
                pin:
                  s.targetPin !== null && s.targetPin !== undefined
                    ? String(s.targetPin)
                    : isMachine
                      ? "6"
                      : "",
                reps: s.targetReps !== null ? String(s.targetReps) : "10",
                setType: s.setType || "normal",
                customSetName: s.customSetName || "",
              }));

              return {
                exerciseId: rEx.exerciseId,
                loadMode:
                  rEx.sets.some(
                    (s) => s.targetPin !== null && s.targetPin !== undefined,
                  ) || isMachine
                    ? "pin"
                    : "weight",
                sets:
                  sets.length > 0
                    ? sets
                    : [
                        {
                          weight: isMachine ? "" : "60",
                          pin: isMachine ? "6" : "",
                          reps: "10",
                          setType: "normal",
                          customSetName: "",
                        },
                        {
                          weight: isMachine ? "" : "60",
                          pin: isMachine ? "6" : "",
                          reps: "10",
                          setType: "normal",
                          customSetName: "",
                        },
                        {
                          weight: isMachine ? "" : "60",
                          pin: isMachine ? "6" : "",
                          reps: "10",
                          setType: "normal",
                          customSetName: "",
                        },
                      ],
              };
            });
            setExercises(preloaded);
          }
        }
      } else if (defaultWorkoutName) {
        setName(defaultWorkoutName);
      }
    }
  }, [
    open,
    initialRoutineId,
    initialRoutineDayId,
    data.routines,
    data.exercises,
    data.profile?.gymName,
    defaultWorkoutName,
  ]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const handleAddExercise = (exerciseId: string) => {
    if (!exerciseId) return;
    const exercise = data.exercises.find((e) => e.id === exerciseId);
    const isMachine = Boolean(exercise?.isMachine);

    setExercises((curr) => [
      ...curr,
      {
        exerciseId,
        loadMode: isMachine ? "pin" : "weight",
        sets: [
          {
            weight: isMachine ? "" : "60",
            pin: isMachine ? "6" : "",
            reps: "10",
            setType: "normal",
            customSetName: "",
          },
          {
            weight: isMachine ? "" : "60",
            pin: isMachine ? "6" : "",
            reps: "10",
            setType: "normal",
            customSetName: "",
          },
          {
            weight: isMachine ? "" : "60",
            pin: isMachine ? "6" : "",
            reps: "10",
            setType: "normal",
            customSetName: "",
          },
        ],
      },
    ]);
  };

  const handleRemoveExercise = (index: number) => {
    setExercises((curr) => curr.filter((_, i) => i !== index));
  };

  const handleToggleLoadMode = (
    exerciseIndex: number,
    mode: "weight" | "pin",
  ) => {
    setExercises((curr) =>
      curr.map((ex, i) => {
        if (i !== exerciseIndex) return ex;
        return {
          ...ex,
          loadMode: mode,
        };
      }),
    );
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
              weight: lastSet
                ? lastSet.weight
                : ex.loadMode === "weight"
                  ? "60"
                  : "",
              pin: lastSet ? lastSet.pin : ex.loadMode === "pin" ? "6" : "",
              reps: lastSet ? lastSet.reps : "10",
              setType: "normal",
              customSetName: "",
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
    field: keyof SetItemState,
    value: string,
  ) => {
    setExercises((curr) =>
      curr.map((ex, i) => {
        if (i !== exerciseIndex) return ex;
        return {
          ...ex,
          sets: ex.sets.map((s, sIdx) => {
            if (sIdx < setIndex) return s;
            if (sIdx === setIndex) return { ...s, [field]: value };
            // Automatically copy down to all subsequent sets
            if (
              field === "weight" ||
              field === "pin" ||
              field === "reps" ||
              field === "setType"
            ) {
              return { ...s, [field]: value };
            }
            return s;
          }),
        };
      }),
    );
  };

  const handleSubmit = (e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.preventDefault();
    if (!name.trim()) {
      setError("Please enter a workout name.");
      return;
    }

    const formattedExercises: WorkoutExercise[] = exercises.map((ex, exIdx) => {
      const workoutSets: WorkoutSet[] = ex.sets.map((s) => {
        const isPinMode = ex.loadMode === "pin";
        const pinVal = isPinMode && s.pin.trim() ? Number(s.pin) : null;
        const weightVal =
          !isPinMode && s.weight.trim() ? Number(s.weight) : null;

        return {
          id: createId("set"),
          setType: s.setType,
          customSetName: s.setType === "custom" ? s.customSetName.trim() : "",
          completed: true,
          weight: weightVal,
          pin: pinVal,
          reps: Number(s.reps) || 0,
          timeSeconds: null,
          distance: null,
          notes: "",
        };
      });

      return {
        id: createId("w_ex"),
        exerciseId: ex.exerciseId,
        order: exIdx + 1,
        supersetGroupId: null,
        notes: "",
        sets: workoutSets,
      };
    });

    const durNum = Number(durationMinutes) || 45;

    // Construct ISO startedAt & completedAt
    let startedIso = new Date().toISOString();
    let completedIso = new Date().toISOString();

    if (date) {
      if (startTime) {
        const sDate = new Date(`${date}T${startTime}:00`);
        if (!isNaN(sDate.getTime())) startedIso = sDate.toISOString();
      }
      if (endTime) {
        const eDate = new Date(`${date}T${endTime}:00`);
        if (!isNaN(eDate.getTime())) completedIso = eDate.toISOString();
      }
    }

    const newWorkout: Workout = {
      id: createId("workout"),
      date: date || todayKey(),
      name: name.trim(),
      place: place.trim() || defaultGym,
      notes: notes.trim(),
      routineId: initialRoutineId || null,
      routineDayId: initialRoutineDayId || null,
      startTime: startTime || null,
      endTime: endTime || null,
      startedAt: startedIso,
      completedAt: completedIso,
      durationMinutes: durNum,
      exercises: formattedExercises,
    };

    replaceData({
      ...data,
      workouts: [newWorkout, ...data.workouts],
    });

    onWorkoutCreated?.(newWorkout);
    setName("Workout Session");
    setPlace(data.profile?.gymName?.trim() || "Gym");
    setDate(todayKey());
    setStartTime("");
    setEndTime("");
    setNotes("");
    setDurationMinutes("45");
    setExercises([]);
    setError(null);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger !== undefined ? (
        trigger ? (
          <DialogTrigger render={trigger as React.ReactElement} />
        ) : null
      ) : openProp === undefined ? (
        <DialogTrigger
          render={
            <Button size="sm" className="gap-1.5 font-medium">
              <Plus className="size-3.5" />
              Log Workout
            </Button>
          }
        />
      ) : null}

      <DialogContent className="sm:max-w-4xl max-w-[96vw] w-full max-h-[90vh] overflow-y-auto p-5 sm:p-7">
        <form onSubmit={handleSubmit} className="space-y-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Dumbbell className="size-5 text-primary" />
              Log Workout Session
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              Record the exercises, load (weight / pin), sets, reps, and set
              types for this training session.
            </DialogDescription>
          </DialogHeader>

          {/* Session Basics Grid */}
          <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="w-name">Workout Title</Label>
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

            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="w-place" className="flex items-center gap-1.5">
                <MapPin className="size-3 text-primary" />
                Place / Location
              </Label>
              <Input
                id="w-place"
                placeholder="Gym"
                value={place}
                onChange={(e) => setPlace(e.target.value)}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="w-date">Date</Label>
              <Input
                id="w-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label
                htmlFor="w-start-time"
                className="flex items-center gap-1.5"
              >
                <Clock className="size-3 text-primary" />
                Start Time
              </Label>
              <Input
                id="w-start-time"
                type="time"
                value={startTime}
                onChange={(e) => handleStartTimeChange(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="w-end-time" className="flex items-center gap-1.5">
                <Clock className="size-3 text-primary" />
                End Time
              </Label>
              <Input
                id="w-end-time"
                type="time"
                value={endTime}
                onChange={(e) => handleEndTimeChange(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="w-duration">Duration (Minutes)</Label>
              <Input
                id="w-duration"
                type="number"
                min="1"
                max="360"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                placeholder="e.g. 45"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="w-notes">Notes / Session Feedback (Optional)</Label>
            <Input
              id="w-notes"
              placeholder="e.g. Felt great on chest press, energy was high."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {/* Exercise List & Header */}
          <div className="space-y-4 pt-2">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b pb-3">
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-1.5">
                  <Layers className="size-3.5 text-primary" />
                  Exercises & Sets ({exercises.length})
                </h4>
                <p className="text-[11px] text-muted-foreground">
                  Search & add exercises, toggle weight or pin selector, and
                  specify custom set types.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <ExerciseSearchCombobox
                  onSelectExercise={handleAddExercise}
                  buttonText="+ Add Exercise"
                  buttonSize="sm"
                />

                <NewExerciseDialog
                  trigger={
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1 text-xs"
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
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-10 text-center text-muted-foreground bg-muted/5">
                <Dumbbell className="size-8 opacity-40 mb-2 text-primary" />
                <p className="text-xs font-semibold text-foreground">
                  No exercises added yet
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5 max-w-sm">
                  Select an exercise from the dropdown above or create a new one
                  to log your sets.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {exercises.map((ex, exIdx) => {
                  const exerciseInfo = data.exercises.find(
                    (item) => item.id === ex.exerciseId,
                  );
                  const isPin = ex.loadMode === "pin";

                  return (
                    <div
                      key={exIdx}
                      className="rounded-xl border bg-card p-4 space-y-3.5 shadow-xs transition-all"
                    >
                      {/* Exercise Header */}
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b pb-2.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-bold">
                            {exIdx + 1}
                          </span>
                          {exerciseInfo?.images &&
                            exerciseInfo.images.length > 0 && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={exerciseInfo.images[0]}
                                alt={exerciseInfo.name}
                                className="size-7 rounded object-contain bg-muted/30 border p-0.5"
                              />
                            )}
                          <span className="font-bold text-xs sm:text-sm text-foreground">
                            {exerciseInfo ? exerciseInfo.name : "Exercise"}
                          </span>
                          {exerciseInfo?.isMachine && (
                            <Badge
                              variant="secondary"
                              className="gap-1 text-[10px] py-0 px-1.5"
                            >
                              <Cog className="size-3" />
                              {exerciseInfo.machineName || "Machine"}
                            </Badge>
                          )}
                        </div>

                        {/* Weight vs Pin selector toggle */}
                        <div className="flex items-center gap-2 self-end sm:self-auto">
                          <div className="flex items-center rounded-lg border bg-muted/20 p-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleLoadMode(exIdx, "weight")
                              }
                              className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium transition-all ${
                                !isPin
                                  ? "bg-primary text-primary-foreground shadow-2xs"
                                  : "text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              <Scale className="size-3" />
                              Weight ({unit})
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleLoadMode(exIdx, "pin")}
                              className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium transition-all ${
                                isPin
                                  ? "bg-primary text-primary-foreground shadow-2xs"
                                  : "text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              <Cog className="size-3" />
                              Pin #
                            </button>
                          </div>

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => handleRemoveExercise(exIdx)}
                            className="text-destructive hover:bg-destructive/10"
                            title="Remove Exercise"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>

                      {/* Sets list table */}
                      <div className="space-y-2">
                        <div className="grid grid-cols-12 gap-2 text-[10px] font-bold text-muted-foreground uppercase px-1">
                          <span className="col-span-1 sm:col-span-1">Set</span>
                          <span className="col-span-3 sm:col-span-3">
                            {isPin ? "Pin Number" : `Weight (${unit})`}
                          </span>
                          <span className="col-span-3 sm:col-span-3">Reps</span>
                          <span className="col-span-4 sm:col-span-4">
                            Set Type
                          </span>
                          <span className="col-span-1 flex justify-end"></span>
                        </div>

                        {ex.sets.map((set, sIdx) => (
                          <div
                            key={sIdx}
                            className="grid grid-cols-12 gap-2 items-center"
                          >
                            {/* Set Number */}
                            <span className="col-span-1 text-xs font-semibold text-muted-foreground pl-1">
                              #{sIdx + 1}
                            </span>

                            {/* Weight or Pin Input */}
                            <div className="col-span-3">
                              {isPin ? (
                                <div className="relative">
                                  <Input
                                    type="number"
                                    min="1"
                                    max="50"
                                    step="1"
                                    placeholder="Pin #"
                                    className="h-8 text-xs"
                                    value={set.pin}
                                    onChange={(e) =>
                                      handleUpdateSet(
                                        exIdx,
                                        sIdx,
                                        "pin",
                                        e.target.value,
                                      )
                                    }
                                  />
                                </div>
                              ) : (
                                <div className="relative">
                                  <Input
                                    type="number"
                                    step="0.5"
                                    placeholder={unit}
                                    className="h-8 text-xs"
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
                              )}
                            </div>

                            {/* Reps Input */}
                            <div className="col-span-3">
                              <Input
                                type="number"
                                min="0"
                                max="1000"
                                placeholder="Reps"
                                className="h-8 text-xs"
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

                            {/* Set Type with Custom Option */}
                            <div className="col-span-4 flex items-center gap-1.5">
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
                                <SelectTrigger className="h-8 text-xs w-full">
                                  <span className="capitalize">
                                    {set.setType === "dropset"
                                      ? "Drop Set"
                                      : set.setType === "custom"
                                        ? set.customSetName.trim() ||
                                          "Custom..."
                                        : set.setType}
                                  </span>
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
                                  <SelectItem value="custom">
                                    Custom...
                                  </SelectItem>
                                </SelectContent>
                              </Select>

                              {/* Custom Set Name input */}
                              {set.setType === "custom" && (
                                <Input
                                  placeholder="e.g. Myo-reps"
                                  className="h-8 text-xs min-w-[90px]"
                                  value={set.customSetName}
                                  onChange={(e) =>
                                    handleUpdateSet(
                                      exIdx,
                                      sIdx,
                                      "customSetName",
                                      e.target.value,
                                    )
                                  }
                                />
                              )}
                            </div>

                            {/* Delete Set */}
                            <div className="col-span-1 flex justify-end">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                disabled={ex.sets.length <= 1}
                                onClick={() => handleRemoveSet(exIdx, sIdx)}
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="size-3" />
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
                        className="text-primary text-[11px] font-medium h-7 px-2.5 hover:bg-primary/10"
                      >
                        + Add Set
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}

            {error && (
              <p className="text-xs text-destructive font-medium">{error}</p>
            )}
          </div>

          <DialogFooter className="pt-3 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleSubmit}>
              Complete & Save Workout
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
