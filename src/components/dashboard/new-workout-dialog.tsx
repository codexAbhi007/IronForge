"use client";

import { useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Cog,
  Dumbbell,
  GripVertical,
  Layers,
  MapPin,
  Plus,
  Scale,
  Timer,
  Compass,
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
import { getExerciseTrackingFlags } from "@/lib/exercise-tracking";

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
  timeMinutes?: string;
  timeSeconds?: string;
  distance?: string;
  setType: SetType;
  customSetName: string;
  completed?: boolean;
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
  workoutToEdit?: Workout;
  onWorkoutCreated?: (workout: Workout) => void;
}

export function NewWorkoutDialog({
  open: openProp,
  onOpenChange: setOpenProp,
  trigger,
  initialRoutineId,
  initialRoutineDayId,
  defaultWorkoutName,
  workoutToEdit,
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

  // Drag and drop state for Exercises
  const [draggedExIdx, setDraggedExIdx] = useState<number | null>(null);
  const [dragOverExIdx, setDragOverExIdx] = useState<number | null>(null);

  const isLockedSession = Boolean(
    workoutToEdit?.checkInTime || workoutToEdit?.isAttendanceOnly,
  );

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
      if (workoutToEdit) {
        setName(workoutToEdit.name || "Workout Session");
        setPlace(workoutToEdit.place || data.profile?.gymName?.trim() || "Gym");
        setDate(workoutToEdit.date || todayKey());
        setStartTime(workoutToEdit.startTime || "");
        setEndTime(workoutToEdit.endTime || "");
        setDurationMinutes(String(workoutToEdit.durationMinutes || "45"));
        setNotes(workoutToEdit.notes || "");

        if (workoutToEdit.exercises && workoutToEdit.exercises.length > 0) {
          const preloaded: ExerciseItemState[] = workoutToEdit.exercises.map(
            (wEx) => {
              const exDetail = data.exercises.find(
                (e) => e.id === wEx.exerciseId,
              );
              const flags = getExerciseTrackingFlags(exDetail?.type);
              const isMachine = Boolean(exDetail?.isMachine);

              return {
                exerciseId: wEx.exerciseId,
                loadMode:
                  wEx.sets.some((s) => s.pin !== null && s.pin !== undefined) ||
                  isMachine
                    ? "pin"
                    : "weight",
                sets: wEx.sets.map((s) => ({
                  weight:
                    s.weight !== null && s.weight !== undefined
                      ? String(s.weight)
                      : "",
                  pin:
                    s.pin !== null && s.pin !== undefined ? String(s.pin) : "",
                  reps:
                    s.reps !== null && s.reps !== undefined
                      ? String(s.reps)
                      : flags.hasReps
                        ? "10"
                        : "",
                  timeMinutes:
                    s.timeMinutes !== null && s.timeMinutes !== undefined
                      ? String(s.timeMinutes)
                      : s.timeSeconds !== null && s.timeSeconds !== undefined
                        ? String(s.timeSeconds)
                        : flags.hasTime
                          ? "5"
                          : "",
                  timeSeconds:
                    s.timeMinutes !== null && s.timeMinutes !== undefined
                      ? String(s.timeMinutes)
                      : s.timeSeconds !== null && s.timeSeconds !== undefined
                        ? String(s.timeSeconds)
                        : flags.hasTime
                          ? "5"
                          : "",
                  distance:
                    s.distance !== null && s.distance !== undefined
                      ? String(s.distance)
                      : flags.hasDistance
                        ? "1.0"
                        : "",
                  setType: s.setType || "normal",
                  customSetName: s.customSetName || "",
                  completed: Boolean(s.completed),
                })),
              };
            },
          );
          setExercises(preloaded);
        } else {
          const rId = initialRoutineId || workoutToEdit.routineId;
          const rDayId = initialRoutineDayId || workoutToEdit.routineDayId;
          if (rId && rDayId) {
            const routine = data.routines.find((r) => r.id === rId);
            const day = routine?.days.find((d) => d.id === rDayId);
            if (day && day.exercises.length > 0) {
              const preloaded: ExerciseItemState[] = day.exercises.map(
                (rEx) => {
                  const exDetail = data.exercises.find(
                    (e) => e.id === rEx.exerciseId,
                  );
                  const flags = getExerciseTrackingFlags(exDetail?.type);
                  const isMachine = Boolean(exDetail?.isMachine);

                  const sets: SetItemState[] = rEx.sets.map((s) => ({
                    weight:
                      s.targetWeight !== null
                        ? String(s.targetWeight)
                        : flags.hasWeight && !isMachine
                          ? "60"
                          : "",
                    pin:
                      s.targetPin !== null && s.targetPin !== undefined
                        ? String(s.targetPin)
                        : flags.hasWeight && isMachine
                          ? "6"
                          : "",
                    reps:
                      s.targetReps !== null
                        ? String(s.targetReps)
                        : flags.hasReps
                          ? "10"
                          : "",
                    timeMinutes:
                      s.targetTimeMinutes !== null &&
                      s.targetTimeMinutes !== undefined
                        ? String(s.targetTimeMinutes)
                        : s.targetTimeSeconds !== null &&
                            s.targetTimeSeconds !== undefined
                          ? String(s.targetTimeSeconds)
                          : flags.hasTime
                            ? "5"
                            : "",
                    timeSeconds:
                      s.targetTimeMinutes !== null &&
                      s.targetTimeMinutes !== undefined
                        ? String(s.targetTimeMinutes)
                        : s.targetTimeSeconds !== null &&
                            s.targetTimeSeconds !== undefined
                          ? String(s.targetTimeSeconds)
                          : flags.hasTime
                            ? "5"
                            : "",
                    distance:
                      s.targetDistance !== null &&
                      s.targetDistance !== undefined
                        ? String(s.targetDistance)
                        : flags.hasDistance
                          ? "1.0"
                          : "",
                    setType: s.setType || "normal",
                    customSetName: s.customSetName || "",
                    completed: false,
                  }));

                  const defaultSet: SetItemState = {
                    weight: flags.hasWeight && !isMachine ? "60" : "",
                    pin: flags.hasWeight && isMachine ? "6" : "",
                    reps: flags.hasReps ? "10" : "",
                    timeMinutes: flags.hasTime ? "5" : "",
                    timeSeconds: flags.hasTime ? "5" : "",
                    distance: flags.hasDistance ? "1.0" : "",
                    setType: "normal",
                    customSetName: "",
                  };

                  return {
                    exerciseId: rEx.exerciseId,
                    loadMode:
                      rEx.sets.some(
                        (s) =>
                          s.targetPin !== null && s.targetPin !== undefined,
                      ) || isMachine
                        ? "pin"
                        : "weight",
                    sets:
                      sets.length > 0
                        ? sets
                        : [
                            { ...defaultSet },
                            { ...defaultSet },
                            { ...defaultSet },
                          ],
                  };
                },
              );
              setExercises(preloaded);
            } else {
              setExercises([]);
            }
          } else {
            setExercises([]);
          }
        }
      } else if (initialRoutineId && initialRoutineDayId) {
        setPlace(data.profile?.gymName?.trim() || "Gym");
        const routine = data.routines.find((r) => r.id === initialRoutineId);
        const day = routine?.days.find((d) => d.id === initialRoutineDayId);
        if (routine && day) {
          setName(defaultWorkoutName || `${routine.name} - ${day.name}`);
          if (day.exercises.length > 0) {
            const preloaded: ExerciseItemState[] = day.exercises.map((rEx) => {
              const exDetail = data.exercises.find(
                (e) => e.id === rEx.exerciseId,
              );
              const flags = getExerciseTrackingFlags(exDetail?.type);
              const isMachine = Boolean(exDetail?.isMachine);

              const sets: SetItemState[] = rEx.sets.map((s) => ({
                weight:
                  s.targetWeight !== null
                    ? String(s.targetWeight)
                    : flags.hasWeight && !isMachine
                      ? "60"
                      : "",
                pin:
                  s.targetPin !== null && s.targetPin !== undefined
                    ? String(s.targetPin)
                    : flags.hasWeight && isMachine
                      ? "6"
                      : "",
                reps:
                  s.targetReps !== null
                    ? String(s.targetReps)
                    : flags.hasReps
                      ? "10"
                      : "",
                timeMinutes:
                  s.targetTimeMinutes !== null &&
                  s.targetTimeMinutes !== undefined
                    ? String(s.targetTimeMinutes)
                    : s.targetTimeSeconds !== null &&
                        s.targetTimeSeconds !== undefined
                      ? String(s.targetTimeSeconds)
                      : flags.hasTime
                        ? "5"
                        : "",
                timeSeconds:
                  s.targetTimeMinutes !== null &&
                  s.targetTimeMinutes !== undefined
                    ? String(s.targetTimeMinutes)
                    : s.targetTimeSeconds !== null &&
                        s.targetTimeSeconds !== undefined
                      ? String(s.targetTimeSeconds)
                      : flags.hasTime
                        ? "5"
                        : "",
                distance:
                  s.targetDistance !== null && s.targetDistance !== undefined
                    ? String(s.targetDistance)
                    : flags.hasDistance
                      ? "1.0"
                      : "",
                setType: s.setType || "normal",
                customSetName: s.customSetName || "",
              }));

              const defaultSet: SetItemState = {
                weight: flags.hasWeight && !isMachine ? "60" : "",
                pin: flags.hasWeight && isMachine ? "6" : "",
                reps: flags.hasReps ? "10" : "",
                timeMinutes: flags.hasTime ? "5" : "",
                timeSeconds: flags.hasTime ? "5" : "",
                distance: flags.hasDistance ? "1.0" : "",
                setType: "normal",
                customSetName: "",
              };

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
                    : [{ ...defaultSet }, { ...defaultSet }, { ...defaultSet }],
              };
            });
            setExercises(preloaded);
          }
        }
      } else {
        setPlace(data.profile?.gymName?.trim() || "Gym");
        if (defaultWorkoutName) {
          setName(defaultWorkoutName);
        }
      }
    }
  }, [
    open,
    workoutToEdit,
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
    const flags = getExerciseTrackingFlags(exercise?.type);
    const isMachine = Boolean(exercise?.isMachine);

    const defaultSet: SetItemState = {
      weight: flags.hasWeight && !isMachine ? "60" : "",
      pin: flags.hasWeight && isMachine ? "6" : "",
      reps: flags.hasReps ? "10" : "",
      timeMinutes: flags.hasTime ? "5" : "",
      timeSeconds: flags.hasTime ? "5" : "",
      distance: flags.hasDistance ? "1.0" : "",
      setType: "normal",
      customSetName: "",
    };

    setExercises((curr) => [
      ...curr,
      {
        exerciseId,
        loadMode: isMachine ? "pin" : "weight",
        sets: [{ ...defaultSet }, { ...defaultSet }, { ...defaultSet }],
      },
    ]);
  };

  const handleRemoveExercise = (index: number) => {
    setExercises((curr) => curr.filter((_, i) => i !== index));
  };

  const handleReorderExercises = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= exercises.length ||
      toIndex >= exercises.length
    ) {
      return;
    }
    setExercises((prev) => {
      const updated = [...prev];
      const [moved] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, moved);
      return updated;
    });
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    const element = document.elementFromPoint(touch.clientX, touch.clientY);
    const target = element?.closest("[data-workout-ex-index]");
    if (target) {
      const attr = target.getAttribute("data-workout-ex-index");
      if (attr !== null) {
        const targetIdx = parseInt(attr, 10);
        if (!isNaN(targetIdx)) {
          setDragOverExIdx(targetIdx);
        }
      }
    }
  };

  const handleTouchEnd = () => {
    if (
      draggedExIdx !== null &&
      dragOverExIdx !== null &&
      draggedExIdx !== dragOverExIdx
    ) {
      handleReorderExercises(draggedExIdx, dragOverExIdx);
    }
    setDraggedExIdx(null);
    setDragOverExIdx(null);
  };

  const handleToggleLoadMode = (
    exerciseIndex: number,
    mode: "weight" | "pin",
  ) => {
    setExercises((curr) => {
      const next = [...curr];
      next[exerciseIndex] = {
        ...next[exerciseIndex],
        loadMode: mode,
      };
      return next;
    });
  };

  const handleAddSet = (exerciseIndex: number) => {
    setExercises((curr) => {
      const next = [...curr];
      const ex = next[exerciseIndex];
      const lastSet = ex.sets[ex.sets.length - 1];
      const exDetail = data.exercises.find((e) => e.id === ex.exerciseId);
      const flags = getExerciseTrackingFlags(exDetail?.type);

      next[exerciseIndex] = {
        ...ex,
        sets: [
          ...ex.sets,
          {
            weight: lastSet
              ? lastSet.weight
              : flags.hasWeight && ex.loadMode !== "pin"
                ? "60"
                : "",
            pin: lastSet
              ? lastSet.pin
              : flags.hasWeight && ex.loadMode === "pin"
                ? "6"
                : "",
            reps: lastSet ? lastSet.reps : flags.hasReps ? "10" : "",
            timeMinutes: lastSet
              ? lastSet.timeMinutes || lastSet.timeSeconds
              : flags.hasTime
                ? "5"
                : "",
            timeSeconds: lastSet
              ? lastSet.timeMinutes || lastSet.timeSeconds
              : flags.hasTime
                ? "5"
                : "",
            distance: lastSet
              ? lastSet.distance
              : flags.hasDistance
                ? "1.0"
                : "",
            setType: lastSet ? lastSet.setType : "normal",
            customSetName: lastSet ? lastSet.customSetName : "",
          },
        ],
      };
      return next;
    });
  };

  const handleRemoveSet = (exerciseIndex: number, setIndex: number) => {
    setExercises((curr) => {
      const next = [...curr];
      next[exerciseIndex] = {
        ...next[exerciseIndex],
        sets: next[exerciseIndex].sets.filter((_, i) => i !== setIndex),
      };
      return next;
    });
  };

  const handleUpdateSet = (
    exerciseIndex: number,
    setIndex: number,
    field: keyof SetItemState,
    value: string | SetType | boolean,
  ) => {
    setExercises((curr) => {
      const next = [...curr];
      const ex = next[exerciseIndex];
      const updatedSets = [...ex.sets];

      updatedSets[setIndex] = {
        ...updatedSets[setIndex],
        [field]: value,
      };

      // Cascade autofill forward to subsequent sets
      if (
        field === "weight" ||
        field === "pin" ||
        field === "reps" ||
        field === "timeMinutes" ||
        field === "timeSeconds" ||
        field === "distance" ||
        field === "setType" ||
        field === "customSetName"
      ) {
        for (let i = setIndex + 1; i < updatedSets.length; i++) {
          updatedSets[i] = {
            ...updatedSets[i],
            [field]: value,
          };
        }
      }

      next[exerciseIndex] = {
        ...ex,
        sets: updatedSets,
      };
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setError("Please give your workout session a title.");
      return;
    }

    const durNum = Math.max(1, Number(durationMinutes) || 45);

    const formattedExercises: WorkoutExercise[] = exercises
      .filter((ex) => ex.sets.length > 0)
      .map((ex, exIdx) => {
        const exDetail = data.exercises.find((e) => e.id === ex.exerciseId);
        const flags = getExerciseTrackingFlags(exDetail?.type);

        const formattedSets: WorkoutSet[] = ex.sets.map((s) => ({
          id: createId("set"),
          weight:
            flags.hasWeight && ex.loadMode === "weight" && s.weight !== ""
              ? Number(s.weight)
              : null,
          pin:
            flags.hasWeight && ex.loadMode === "pin" && s.pin !== ""
              ? Number(s.pin)
              : null,
          reps: flags.hasReps ? Number(s.reps) || 0 : null,
          timeMinutes:
            flags.hasTime && (s.timeMinutes || s.timeSeconds)
              ? Number(s.timeMinutes || s.timeSeconds)
              : null,
          timeSeconds:
            flags.hasTime && (s.timeMinutes || s.timeSeconds)
              ? Number(s.timeMinutes || s.timeSeconds)
              : null,
          distance: flags.hasDistance && s.distance ? Number(s.distance) : null,
          setType: s.setType,
          customSetName: s.setType === "custom" ? s.customSetName.trim() : "",
          completed: Boolean(s.completed),
          notes: "",
        }));

        return {
          id: createId("workout-ex"),
          exerciseId: ex.exerciseId,
          order: exIdx + 1,
          supersetGroupId: null,
          notes: "",
          sets: formattedSets,
        };
      });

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

    if (workoutToEdit) {
      const updatedWorkout: Workout = {
        ...workoutToEdit,
        name: name.trim() || workoutToEdit.name,
        place: place.trim() || workoutToEdit.place,
        date,
        startTime: isLockedSession
          ? workoutToEdit.startTime
          : startTime || null,
        endTime: isLockedSession ? workoutToEdit.endTime : endTime || null,
        durationMinutes: isLockedSession
          ? workoutToEdit.durationMinutes
          : durNum,
        notes: notes.trim() || "",
        exercises: formattedExercises,
        isAttendanceOnly: formattedExercises.length === 0,
      };

      if (
        data.profile?.activeGymSession &&
        (data.profile.activeGymSession.workoutId === workoutToEdit.id ||
          workoutToEdit.id === "active_live_workout" ||
          (workoutToEdit.checkInTime && !workoutToEdit.checkOutTime))
      ) {
        replaceData({
          ...data,
          profile: {
            ...data.profile,
            activeGymSession: {
              ...data.profile.activeGymSession,
              workoutName:
                name.trim() || data.profile.activeGymSession.workoutName,
              exercises: formattedExercises,
            },
          },
          workouts: (data.workouts || []).filter(
            (w) =>
              w.id !== workoutToEdit.id &&
              (!w.checkInTime || w.checkOutTime || w.completedAt),
          ),
        });

        onWorkoutCreated?.(updatedWorkout);
        setOpen(false);
        return;
      }

      const updatedWorkouts = data.workouts.map((w) =>
        w.id === workoutToEdit.id ? updatedWorkout : w,
      );
      replaceData({
        ...data,
        workouts: updatedWorkouts,
      });

      onWorkoutCreated?.(updatedWorkout);
      setOpen(false);
    } else {
      const newWorkoutId = createId("workout");
      const newWorkout: Workout = {
        id: newWorkoutId,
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

      const nextWorkouts = [newWorkout, ...data.workouts];
      const nextProfile = data.profile?.activeGymSession
        ? {
            ...data.profile,
            activeGymSession: {
              ...data.profile.activeGymSession,
              workoutId: newWorkoutId,
            },
          }
        : data.profile;

      replaceData({
        ...data,
        profile: nextProfile,
        workouts: nextWorkouts,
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
    }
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
              {workoutToEdit
                ? "Edit Workout Session & Sets"
                : "Log Workout Session"}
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
                placeholder="e.g. Push Hypertrophy A"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="w-place" className="flex items-center gap-1.5">
                <MapPin className="size-3 text-primary" />
                Place / Location
              </Label>
              <Input
                id="w-place"
                placeholder="e.g. Gold's Gym, Home Gym"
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
                className="flex items-center justify-between text-xs"
              >
                <span className="flex items-center gap-1.5">
                  <Clock className="size-3 text-primary" />
                  Start Time
                </span>
                {isLockedSession && (
                  <span className="text-[10px] font-semibold text-emerald-500 font-mono">
                    🔒 QR Recorded
                  </span>
                )}
              </Label>
              <Input
                id="w-start-time"
                type="time"
                value={startTime}
                disabled={isLockedSession}
                onChange={(e) => handleStartTimeChange(e.target.value)}
                className={
                  isLockedSession
                    ? "bg-muted/40 cursor-not-allowed text-muted-foreground font-mono"
                    : ""
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="w-end-time"
                className="flex items-center justify-between text-xs"
              >
                <span className="flex items-center gap-1.5">
                  <Clock className="size-3 text-primary" />
                  End Time
                </span>
                {isLockedSession && (
                  <span className="text-[10px] font-semibold text-emerald-500 font-mono">
                    🔒 QR Recorded
                  </span>
                )}
              </Label>
              <Input
                id="w-end-time"
                type="time"
                value={endTime}
                disabled={isLockedSession}
                onChange={(e) => handleEndTimeChange(e.target.value)}
                className={
                  isLockedSession
                    ? "bg-muted/40 cursor-not-allowed text-muted-foreground font-mono"
                    : ""
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="w-duration"
                className="flex items-center justify-between text-xs"
              >
                <span>Duration (Minutes)</span>
                {isLockedSession && (
                  <span className="text-[10px] font-semibold text-emerald-500 font-mono">
                    🔒 Exact ({durationMinutes}m)
                  </span>
                )}
              </Label>
              <Input
                id="w-duration"
                type="number"
                min="1"
                max="360"
                value={durationMinutes}
                disabled={isLockedSession}
                onChange={(e) => setDurationMinutes(e.target.value)}
                placeholder="e.g. 45"
                className={
                  isLockedSession
                    ? "bg-muted/40 cursor-not-allowed text-muted-foreground font-bold font-mono"
                    : ""
                }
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
                />
              </div>
            </div>

            {exercises.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed p-8 text-center bg-muted/10">
                <Dumbbell className="size-8 text-primary animate-bounce mb-2" />
                <p className="text-xs font-bold text-foreground">
                  No exercises added yet
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Select an exercise from the dropdown above or create a new one
                  to log your sets.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {exercises.length > 1 && (
                  <div className="rounded-lg bg-muted/25 border border-border/80 p-2.5 space-y-1.5 shadow-2xs">
                    <div className="text-[11px] font-semibold text-primary uppercase tracking-wider flex items-center gap-1.5">
                      <Layers className="size-3" />
                      Routine Flow ({exercises.length} Exercises)
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap text-xs">
                      {exercises.map((ex, idx) => {
                        const exDetail = data.exercises.find(
                          (e) => e.id === ex.exerciseId,
                        );
                        return (
                          <span
                            key={ex.exerciseId + "-flow-" + idx}
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${
                              idx === 0
                                ? "bg-amber-500/15 border-amber-500/40 text-amber-300 font-semibold"
                                : idx === 1
                                  ? "bg-primary/10 border-primary/25 text-primary font-medium"
                                  : "bg-background/80 border-border/60 text-muted-foreground"
                            }`}
                          >
                            <span className="font-bold">
                              {idx === 0 ? "▶ Current:" : `${idx + 1}.`}
                            </span>
                            <span>{exDetail?.name || "Exercise"}</span>
                            <span className="text-[10px] opacity-75">
                              ({ex.sets.length} sets)
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {exercises.map((ex, exIdx) => {
                  const exerciseDetail = data.exercises.find(
                    (e) => e.id === ex.exerciseId,
                  );
                  const flags = getExerciseTrackingFlags(exerciseDetail?.type);

                  return (
                    <div
                      key={ex.exerciseId + "-" + exIdx}
                      data-workout-ex-index={exIdx}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", `${exIdx}`);
                        e.dataTransfer.effectAllowed = "move";
                        setDraggedExIdx(exIdx);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "move";
                        if (dragOverExIdx !== exIdx) setDragOverExIdx(exIdx);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggedExIdx !== null && draggedExIdx !== exIdx) {
                          handleReorderExercises(draggedExIdx, exIdx);
                        }
                        setDraggedExIdx(null);
                        setDragOverExIdx(null);
                      }}
                      onDragEnd={() => {
                        setDraggedExIdx(null);
                        setDragOverExIdx(null);
                      }}
                      className={`rounded-xl border bg-card p-4 space-y-3 shadow-xs transition-all ${
                        draggedExIdx === exIdx
                          ? "opacity-40 border-dashed border-primary"
                          : dragOverExIdx === exIdx && draggedExIdx !== exIdx
                            ? "ring-2 ring-primary border-primary bg-primary/10 scale-[1.01]"
                            : ""
                      }`}
                    >
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b pb-2.5">
                        <div className="flex items-center gap-2 flex-wrap min-w-0">
                          {/* Drag Handle */}
                          <div
                            className="cursor-grab active:cursor-grabbing touch-none text-muted-foreground hover:text-foreground shrink-0 p-0.5"
                            onTouchStart={() => {
                              setDraggedExIdx(exIdx);
                              setDragOverExIdx(exIdx);
                            }}
                            onTouchMove={handleTouchMove}
                            onTouchEnd={handleTouchEnd}
                            title="Drag to reorder exercise"
                          >
                            <GripVertical className="size-4" />
                          </div>

                          <span className="flex size-6 items-center justify-center rounded-md bg-primary/10 text-xs font-bold text-primary shrink-0">
                            {exIdx + 1}
                          </span>

                          {/* Up / Down Reorder buttons */}
                          <div className="flex items-center gap-0.5">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              disabled={exIdx === 0}
                              onClick={() =>
                                handleReorderExercises(exIdx, exIdx - 1)
                              }
                              title="Move Exercise Up"
                              className="size-5 text-muted-foreground hover:text-primary disabled:opacity-20"
                            >
                              <ChevronUp className="size-3" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              disabled={exIdx === exercises.length - 1}
                              onClick={() =>
                                handleReorderExercises(exIdx, exIdx + 1)
                              }
                              title="Move Exercise Down"
                              className="size-5 text-muted-foreground hover:text-primary disabled:opacity-20"
                            >
                              <ChevronDown className="size-3" />
                            </Button>
                          </div>

                          <span className="text-sm font-bold text-foreground truncate">
                            {exerciseDetail?.name || "Exercise"}
                          </span>
                          <Badge
                            variant="outline"
                            className="text-[10px] capitalize"
                          >
                            {exerciseDetail?.primaryMuscles?.[0] ||
                              exerciseDetail?.categoryId ||
                              "General"}
                          </Badge>
                          {exerciseDetail?.isMachine && (
                            <Badge className="text-[10px] bg-sky-500/10 text-sky-500 border-sky-500/20">
                              Machine
                            </Badge>
                          )}
                          <Badge
                            className={`text-[10px] ${
                              exIdx === 0
                                ? "bg-amber-500/20 text-amber-500 border-amber-500/30 font-semibold"
                                : exIdx === 1
                                  ? "bg-primary/20 text-primary border-primary/30"
                                  : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {exIdx === 0
                              ? "▶ Current Target"
                              : exIdx === 1
                                ? "Next in Flow"
                                : `Target #${exIdx + 1}`}
                          </Badge>
                        </div>

                        <div className="flex items-center gap-2">
                          {/* Load Mode Switcher (Only if exercise tracks weight) */}
                          {flags.hasWeight && (
                            <div className="flex items-center rounded-lg border bg-muted/30 p-0.5">
                              <Button
                                type="button"
                                variant={
                                  ex.loadMode === "weight" ? "default" : "ghost"
                                }
                                size="xs"
                                onClick={() =>
                                  handleToggleLoadMode(exIdx, "weight")
                                }
                                className="h-6 text-[10px] gap-1 px-2 font-medium"
                              >
                                <Scale className="size-2.5" />
                                Weight ({unit})
                              </Button>
                              <Button
                                type="button"
                                variant={
                                  ex.loadMode === "pin" ? "default" : "ghost"
                                }
                                size="xs"
                                onClick={() =>
                                  handleToggleLoadMode(exIdx, "pin")
                                }
                                className="h-6 text-[10px] gap-1 px-2 font-medium"
                              >
                                <Cog className="size-2.5" />
                                Pin #
                              </Button>
                            </div>
                          )}

                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => handleRemoveExercise(exIdx)}
                            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            title="Remove Exercise"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>

                      {/* Sets Table Header */}
                      {(() => {
                        const isStandardWeightReps =
                          flags.hasWeight &&
                          flags.hasReps &&
                          !flags.hasDistance &&
                          !flags.hasTime;

                        return (
                          <div className="grid grid-cols-12 gap-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-1">
                            <span className="col-span-1 text-center">Set</span>

                            {/* time_only */}
                            {flags.hasTime &&
                              !flags.hasWeight &&
                              !flags.hasReps &&
                              !flags.hasDistance && (
                                <span className="col-span-6 flex items-center gap-1 text-primary">
                                  <Timer className="size-3" /> Logged Time
                                </span>
                              )}

                            {/* reps_only */}
                            {flags.hasReps &&
                              !flags.hasWeight &&
                              !flags.hasTime &&
                              !flags.hasDistance && (
                                <span className="col-span-6">Target Reps</span>
                              )}

                            {/* distance_only */}
                            {flags.hasDistance &&
                              !flags.hasWeight &&
                              !flags.hasReps &&
                              !flags.hasTime && (
                                <span className="col-span-6 flex items-center gap-1 text-primary">
                                  <Compass className="size-3" /> Distance
                                </span>
                              )}

                            {/* weight_only */}
                            {flags.hasWeight &&
                              !flags.hasReps &&
                              !flags.hasTime &&
                              !flags.hasDistance && (
                                <span className="col-span-6">
                                  {ex.loadMode === "pin"
                                    ? "Pin Number"
                                    : `Weight (${unit})`}
                                </span>
                              )}

                            {/* distance_time */}
                            {flags.hasDistance &&
                              flags.hasTime &&
                              !flags.hasWeight &&
                              !flags.hasReps && (
                                <>
                                  <span className="col-span-3 flex items-center gap-1">
                                    <Compass className="size-3 text-primary" />{" "}
                                    Dist
                                  </span>
                                  <span className="col-span-3 flex items-center gap-1">
                                    <Timer className="size-3 text-primary" />{" "}
                                    Time
                                  </span>
                                </>
                              )}

                            {/* weight_time */}
                            {flags.hasWeight &&
                              flags.hasTime &&
                              !flags.hasReps && (
                                <>
                                  <span className="col-span-3">
                                    {ex.loadMode === "pin"
                                      ? "Pin #"
                                      : `Weight (${unit})`}
                                  </span>
                                  <span className="col-span-3 flex items-center gap-1">
                                    <Timer className="size-3 text-primary" />{" "}
                                    Time
                                  </span>
                                </>
                              )}

                            {/* weight_distance */}
                            {flags.hasWeight &&
                              flags.hasDistance &&
                              !flags.hasReps &&
                              !flags.hasTime && (
                                <>
                                  <span className="col-span-3">
                                    {ex.loadMode === "pin"
                                      ? "Pin #"
                                      : `Weight (${unit})`}
                                  </span>
                                  <span className="col-span-3 flex items-center gap-1">
                                    <Compass className="size-3 text-primary" />{" "}
                                    Dist
                                  </span>
                                </>
                              )}

                            {/* weight_reps_distance */}
                            {flags.hasWeight &&
                              flags.hasReps &&
                              flags.hasDistance && (
                                <>
                                  <span className="col-span-2">
                                    {ex.loadMode === "pin" ? "Pin" : "Wt"}
                                  </span>
                                  <span className="col-span-2">Reps</span>
                                  <span className="col-span-2">Dist</span>
                                </>
                              )}

                            {/* standard weight_reps */}
                            {isStandardWeightReps && (
                              <>
                                <span className="col-span-3">
                                  {ex.loadMode === "pin"
                                    ? "Pin Number"
                                    : `Weight (${unit})`}
                                </span>
                                <span className="col-span-3">Target Reps</span>
                              </>
                            )}

                            <span
                              className={
                                isStandardWeightReps
                                  ? "col-span-4"
                                  : "col-span-4"
                              }
                            >
                              Set Type
                            </span>
                            <span className="col-span-1 text-right">Del</span>
                          </div>
                        );
                      })()}

                      {/* Sets Rows */}
                      <div className="space-y-1.5">
                        {ex.sets.map((set, sIdx) => {
                          const isStandardWeightReps =
                            flags.hasWeight &&
                            flags.hasReps &&
                            !flags.hasDistance &&
                            !flags.hasTime;

                          return (
                            <div
                              key={sIdx}
                              className="grid grid-cols-12 gap-2 items-center rounded-lg bg-muted/15 p-1.5 border border-border/50"
                            >
                              <div className="col-span-1 flex items-center justify-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateSet(
                                      exIdx,
                                      sIdx,
                                      "completed",
                                      !set.completed,
                                    )
                                  }
                                  className={`flex size-6 items-center justify-center rounded-md text-[11px] font-bold transition-all ${
                                    set.completed
                                      ? "bg-emerald-500 text-white shadow-2xs"
                                      : "bg-muted text-muted-foreground hover:bg-muted/80"
                                  }`}
                                  title={
                                    set.completed
                                      ? "Completed (Click to uncheck)"
                                      : "Click to mark completed"
                                  }
                                >
                                  {set.completed ? "✓" : sIdx + 1}
                                </button>
                              </div>

                              {/* time_only */}
                              {flags.hasTime &&
                                !flags.hasWeight &&
                                !flags.hasReps &&
                                !flags.hasDistance && (
                                  <div className="col-span-6 relative flex items-center">
                                    <Input
                                      type="number"
                                      step="0.5"
                                      min="0.5"
                                      placeholder="5"
                                      className="h-8 text-xs font-mono font-semibold pr-8"
                                      value={set.timeMinutes || set.timeSeconds}
                                      onChange={(e) => {
                                        handleUpdateSet(
                                          exIdx,
                                          sIdx,
                                          "timeMinutes",
                                          e.target.value,
                                        );
                                        handleUpdateSet(
                                          exIdx,
                                          sIdx,
                                          "timeSeconds",
                                          e.target.value,
                                        );
                                      }}
                                    />
                                    <span className="absolute right-2 text-[10px] text-muted-foreground font-medium pointer-events-none">
                                      min
                                    </span>
                                  </div>
                                )}

                              {/* reps_only */}
                              {flags.hasReps &&
                                !flags.hasWeight &&
                                !flags.hasTime &&
                                !flags.hasDistance && (
                                  <div className="col-span-6 relative flex items-center">
                                    <Input
                                      type="number"
                                      min="0"
                                      max="1000"
                                      placeholder="Reps"
                                      className="h-8 text-xs font-mono font-semibold pr-9"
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
                                    <span className="absolute right-2 text-[10px] text-muted-foreground font-medium pointer-events-none">
                                      reps
                                    </span>
                                  </div>
                                )}

                              {/* distance_only */}
                              {flags.hasDistance &&
                                !flags.hasWeight &&
                                !flags.hasReps &&
                                !flags.hasTime && (
                                  <div className="col-span-6 relative flex items-center">
                                    <Input
                                      type="number"
                                      step="0.1"
                                      min="0.1"
                                      placeholder="1.0"
                                      className="h-8 text-xs font-mono font-semibold pr-7"
                                      value={set.distance}
                                      onChange={(e) =>
                                        handleUpdateSet(
                                          exIdx,
                                          sIdx,
                                          "distance",
                                          e.target.value,
                                        )
                                      }
                                    />
                                    <span className="absolute right-2 text-[10px] text-muted-foreground font-medium pointer-events-none">
                                      km
                                    </span>
                                  </div>
                                )}

                              {/* weight_only */}
                              {flags.hasWeight &&
                                !flags.hasReps &&
                                !flags.hasTime &&
                                !flags.hasDistance && (
                                  <div className="col-span-6">
                                    {ex.loadMode === "pin" ? (
                                      <Input
                                        type="number"
                                        min="1"
                                        max="50"
                                        placeholder="Pin #"
                                        className="h-8 text-xs font-mono font-semibold"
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
                                    ) : (
                                      <Input
                                        type="number"
                                        step="0.5"
                                        min="0"
                                        max="2000"
                                        placeholder={unit}
                                        className="h-8 text-xs font-mono font-semibold"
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
                                    )}
                                  </div>
                                )}

                              {/* distance_time */}
                              {flags.hasDistance &&
                                flags.hasTime &&
                                !flags.hasWeight &&
                                !flags.hasReps && (
                                  <>
                                    <div className="col-span-3 relative flex items-center">
                                      <Input
                                        type="number"
                                        step="0.1"
                                        placeholder="1.0"
                                        className="h-8 text-xs pr-7"
                                        value={set.distance}
                                        onChange={(e) =>
                                          handleUpdateSet(
                                            exIdx,
                                            sIdx,
                                            "distance",
                                            e.target.value,
                                          )
                                        }
                                      />
                                      <span className="absolute right-1.5 text-[9px] text-muted-foreground pointer-events-none">
                                        km
                                      </span>
                                    </div>
                                    <div className="col-span-3 relative flex items-center">
                                      <Input
                                        type="number"
                                        step="0.5"
                                        placeholder="5"
                                        className="h-8 text-xs pr-7"
                                        value={
                                          set.timeMinutes || set.timeSeconds
                                        }
                                        onChange={(e) => {
                                          handleUpdateSet(
                                            exIdx,
                                            sIdx,
                                            "timeMinutes",
                                            e.target.value,
                                          );
                                          handleUpdateSet(
                                            exIdx,
                                            sIdx,
                                            "timeSeconds",
                                            e.target.value,
                                          );
                                        }}
                                      />
                                      <span className="absolute right-1.5 text-[9px] text-muted-foreground pointer-events-none">
                                        min
                                      </span>
                                    </div>
                                  </>
                                )}

                              {/* weight_time */}
                              {flags.hasWeight &&
                                flags.hasTime &&
                                !flags.hasReps && (
                                  <>
                                    <div className="col-span-3">
                                      {ex.loadMode === "pin" ? (
                                        <Input
                                          type="number"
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
                                      ) : (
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
                                      )}
                                    </div>
                                    <div className="col-span-3 relative flex items-center">
                                      <Input
                                        type="number"
                                        step="0.5"
                                        placeholder="5"
                                        className="h-8 text-xs pr-7"
                                        value={
                                          set.timeMinutes || set.timeSeconds
                                        }
                                        onChange={(e) => {
                                          handleUpdateSet(
                                            exIdx,
                                            sIdx,
                                            "timeMinutes",
                                            e.target.value,
                                          );
                                          handleUpdateSet(
                                            exIdx,
                                            sIdx,
                                            "timeSeconds",
                                            e.target.value,
                                          );
                                        }}
                                      />
                                      <span className="absolute right-1.5 text-[9px] text-muted-foreground pointer-events-none">
                                        min
                                      </span>
                                    </div>
                                  </>
                                )}

                              {/* weight_distance */}
                              {flags.hasWeight &&
                                flags.hasDistance &&
                                !flags.hasReps &&
                                !flags.hasTime && (
                                  <>
                                    <div className="col-span-3">
                                      {ex.loadMode === "pin" ? (
                                        <Input
                                          type="number"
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
                                      ) : (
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
                                      )}
                                    </div>
                                    <div className="col-span-3 relative flex items-center">
                                      <Input
                                        type="number"
                                        step="0.1"
                                        placeholder="1.0"
                                        className="h-8 text-xs pr-7"
                                        value={set.distance}
                                        onChange={(e) =>
                                          handleUpdateSet(
                                            exIdx,
                                            sIdx,
                                            "distance",
                                            e.target.value,
                                          )
                                        }
                                      />
                                      <span className="absolute right-1.5 text-[9px] text-muted-foreground pointer-events-none">
                                        km
                                      </span>
                                    </div>
                                  </>
                                )}

                              {/* weight_reps_distance */}
                              {flags.hasWeight &&
                                flags.hasReps &&
                                flags.hasDistance && (
                                  <>
                                    <div className="col-span-2">
                                      {ex.loadMode === "pin" ? (
                                        <Input
                                          type="number"
                                          placeholder="Pin"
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
                                      ) : (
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
                                      )}
                                    </div>
                                    <div className="col-span-2">
                                      <Input
                                        type="number"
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
                                    <div className="col-span-2">
                                      <Input
                                        type="number"
                                        step="0.1"
                                        placeholder="km"
                                        className="h-8 text-xs"
                                        value={set.distance}
                                        onChange={(e) =>
                                          handleUpdateSet(
                                            exIdx,
                                            sIdx,
                                            "distance",
                                            e.target.value,
                                          )
                                        }
                                      />
                                    </div>
                                  </>
                                )}

                              {/* standard weight_reps */}
                              {isStandardWeightReps && (
                                <>
                                  <div className="col-span-3">
                                    {ex.loadMode === "pin" ? (
                                      <div className="relative flex items-center">
                                        <Input
                                          type="number"
                                          min="1"
                                          max="50"
                                          placeholder="Pin #"
                                          className="h-8 text-xs font-mono font-semibold"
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
                                      <div className="relative flex items-center">
                                        <Input
                                          type="number"
                                          step="0.5"
                                          min="0"
                                          max="2000"
                                          placeholder={unit}
                                          className="h-8 text-xs font-mono font-semibold"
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
                                </>
                              )}

                              {/* Set Type with Custom Option */}
                              <div
                                className={
                                  isStandardWeightReps
                                    ? "col-span-4 flex items-center gap-1.5"
                                    : "col-span-4 flex items-center gap-1.5"
                                }
                              >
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
                                    <SelectItem value="normal">
                                      Normal
                                    </SelectItem>
                                    <SelectItem value="warmup">
                                      Warmup
                                    </SelectItem>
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
                          );
                        })}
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
            <Button type="submit">
              {workoutToEdit
                ? "Update & Save Workout"
                : "Complete & Save Workout"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
