"use client";

import { useEffect, useState } from "react";
import {
  Calendar,
  ChevronDown,
  ChevronUp,
  Dumbbell,
  GripVertical,
  Layers,
  ListPlus,
  Pin,
  Plus,
  Share2,
  Timer,
  Compass,
  Trash2,
  Weight,
} from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { exportRoutineToPdf } from "@/lib/pdf-generator";
import { createId } from "@/lib/utils";
import type { DayOfWeek, Routine, RoutineDay, SetType } from "@/lib/types";
import { getExerciseTrackingFlags } from "@/lib/exercise-tracking";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { ExerciseSearchCombobox } from "./exercise-search-combobox";
import { NewExerciseDialog } from "./new-exercise-dialog";

const DAYS_OF_WEEK: { key: DayOfWeek; label: string }[] = [
  { key: "monday", label: "Monday" },
  { key: "tuesday", label: "Tuesday" },
  { key: "wednesday", label: "Wednesday" },
  { key: "thursday", label: "Thursday" },
  { key: "friday", label: "Friday" },
  { key: "saturday", label: "Saturday" },
  { key: "sunday", label: "Sunday" },
];

interface EditableSet {
  id: string;
  setType: SetType;
  customSetName: string;
  targetWeight: string;
  targetPin: string;
  targetReps: string;
  targetTimeMinutes: string;
  targetDistance: string;
  isPin: boolean;
}

interface EditableExercise {
  id: string;
  exerciseId: string;
  notes: string;
  sets: EditableSet[];
}

interface EditableDay {
  id: string;
  name: string;
  notes: string;
  exercises: EditableExercise[];
}

interface RoutineEditorDialogProps {
  routineToEdit?: Routine | null;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSuccess?: () => void;
}

export function RoutineEditorDialog({
  routineToEdit,
  trigger,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
  onSuccess,
}: RoutineEditorDialogProps) {
  const { data, replaceData } = useIronForge();
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? setControlledOpen! : setInternalOpen;

  const unit = data.profile?.unitSystem === "imperial" ? "lb" : "kg";

  const [activeTab, setActiveTab] = useState<"days" | "schedule">("days");
  const [name, setName] = useState(routineToEdit?.name || "");
  const [notes, setNotes] = useState(routineToEdit?.notes || "");
  const [isActive, setIsActive] = useState<boolean>(
    routineToEdit?.isActive ?? true,
  );

  const [days, setDays] = useState<EditableDay[]>(() => {
    if (routineToEdit && routineToEdit.days.length > 0) {
      return routineToEdit.days.map((d) => ({
        id: d.id,
        name: d.name,
        notes: d.notes,
        exercises: d.exercises.map((ex) => ({
          id: ex.id,
          exerciseId: ex.exerciseId,
          notes: ex.notes,
          sets: ex.sets.map((s) => ({
            id: s.id,
            setType: s.setType,
            customSetName: s.customSetName || "",
            targetWeight: s.targetWeight !== null ? String(s.targetWeight) : "",
            targetPin:
              s.targetPin !== null && s.targetPin !== undefined
                ? String(s.targetPin)
                : "",
            targetReps: s.targetReps !== null ? String(s.targetReps) : "10",
            targetTimeMinutes:
              s.targetTimeMinutes !== null && s.targetTimeMinutes !== undefined
                ? String(s.targetTimeMinutes)
                : s.targetTimeSeconds !== null &&
                    s.targetTimeSeconds !== undefined
                  ? String(s.targetTimeSeconds)
                  : "",
            targetDistance:
              s.targetDistance !== null && s.targetDistance !== undefined
                ? String(s.targetDistance)
                : "",
            isPin: s.targetPin !== null && s.targetPin !== undefined,
          })),
        })),
      }));
    }
    return [
      {
        id: createId("rday"),
        name: "Push A",
        notes: "Chest, Delts, Triceps",
        exercises: [],
      },
      {
        id: createId("rday"),
        name: "Pull A",
        notes: "Back, Biceps, Rear Delts",
        exercises: [],
      },
      {
        id: createId("rday"),
        name: "Legs A",
        notes: "Quads, Hamstrings, Calves",
        exercises: [],
      },
    ];
  });

  const [schedule, setSchedule] = useState<Record<DayOfWeek, string | null>>(
    () => {
      if (routineToEdit?.schedule) {
        return routineToEdit.schedule;
      }
      return {
        monday: days[0]?.id || null,
        tuesday: days[1]?.id || null,
        wednesday: days[2]?.id || null,
        thursday: null,
        friday: null,
        saturday: null,
        sunday: null,
      };
    },
  );

  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);

  // Drag and drop state for Split Days
  const [draggedDayIdx, setDraggedDayIdx] = useState<number | null>(null);
  const [dragOverDayIdx, setDragOverDayIdx] = useState<number | null>(null);

  // Drag and drop state for Exercises in Day
  const [draggedExIdx, setDraggedExIdx] = useState<number | null>(null);
  const [dragOverExIdx, setDragOverExIdx] = useState<number | null>(null);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (open) {
      setName(routineToEdit?.name || "");
      setNotes(routineToEdit?.notes || "");
      setIsActive(routineToEdit?.isActive ?? true);
      setSelectedDayIndex(0);
      setActiveTab("days");
      setError(null);
      setDraggedDayIdx(null);
      setDragOverDayIdx(null);
      setDraggedExIdx(null);
      setDragOverExIdx(null);

      if (routineToEdit && routineToEdit.days.length > 0) {
        const loadedDays: EditableDay[] = routineToEdit.days.map((d) => ({
          id: d.id,
          name: d.name,
          notes: d.notes,
          exercises: d.exercises.map((ex) => ({
            id: ex.id,
            exerciseId: ex.exerciseId,
            notes: ex.notes,
            sets: ex.sets.map((s) => ({
              id: s.id,
              setType: s.setType,
              customSetName: s.customSetName || "",
              targetWeight:
                s.targetWeight !== null ? String(s.targetWeight) : "",
              targetPin:
                s.targetPin !== null && s.targetPin !== undefined
                  ? String(s.targetPin)
                  : "",
              targetReps: s.targetReps !== null ? String(s.targetReps) : "10",
              targetTimeMinutes:
                s.targetTimeMinutes !== null &&
                s.targetTimeMinutes !== undefined
                  ? String(s.targetTimeMinutes)
                  : s.targetTimeSeconds !== null &&
                      s.targetTimeSeconds !== undefined
                    ? String(s.targetTimeSeconds)
                    : "",
              targetDistance:
                s.targetDistance !== null && s.targetDistance !== undefined
                  ? String(s.targetDistance)
                  : "",
              isPin: s.targetPin !== null && s.targetPin !== undefined,
            })),
          })),
        }));
        setDays(loadedDays);
        setSchedule(
          routineToEdit.schedule || {
            monday: loadedDays[0]?.id || null,
            tuesday: loadedDays[1]?.id || null,
            wednesday: loadedDays[2]?.id || null,
            thursday: null,
            friday: null,
            saturday: null,
            sunday: null,
          },
        );
      } else {
        const initialDays: EditableDay[] = [
          {
            id: createId("rday"),
            name: "Push A",
            notes: "Chest, Delts, Triceps",
            exercises: [],
          },
          {
            id: createId("rday"),
            name: "Pull A",
            notes: "Back, Biceps, Rear Delts",
            exercises: [],
          },
          {
            id: createId("rday"),
            name: "Legs A",
            notes: "Quads, Hamstrings, Calves",
            exercises: [],
          },
        ];
        setDays(initialDays);
        setSchedule({
          monday: initialDays[0]?.id || null,
          tuesday: initialDays[1]?.id || null,
          wednesday: initialDays[2]?.id || null,
          thursday: null,
          friday: null,
          saturday: null,
          sunday: null,
        });
      }
    }
  }, [open, routineToEdit]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const currentDay = days[selectedDayIndex] || null;

  const handleAddDay = () => {
    const newDayId = createId("rday");
    setDays((curr) => [
      ...curr,
      {
        id: newDayId,
        name: `Day ${curr.length + 1}`,
        notes: "",
        exercises: [],
      },
    ]);
    setSelectedDayIndex(days.length);
  };

  const handleRemoveDay = (index: number) => {
    if (days.length <= 1) return;
    const dayToRemove = days[index];
    setDays((curr) => curr.filter((_, i) => i !== index));
    if (selectedDayIndex >= index && selectedDayIndex > 0) {
      setSelectedDayIndex(selectedDayIndex - 1);
    }
    // Clean up schedule references
    if (dayToRemove) {
      setSchedule((curr) => {
        const next = { ...curr };
        (Object.keys(next) as DayOfWeek[]).forEach((d) => {
          if (next[d] === dayToRemove.id) {
            next[d] = null;
          }
        });
        return next;
      });
    }
  };

  const handleReorderDays = (fromIndex: number, toIndex: number) => {
    if (
      fromIndex === toIndex ||
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= days.length ||
      toIndex >= days.length
    ) {
      return;
    }
    setDays((prev) => {
      const updated = [...prev];
      const [moved] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, moved);
      return updated;
    });
    setSelectedDayIndex((prev) => {
      if (prev === fromIndex) return toIndex;
      if (prev > fromIndex && prev <= toIndex) return prev - 1;
      if (prev < fromIndex && prev >= toIndex) return prev + 1;
      return prev;
    });
  };

  const handleReorderExercisesInCurrentDay = (
    fromIndex: number,
    toIndex: number,
  ) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
    setDays((curr) =>
      curr.map((d, i) => {
        if (i !== selectedDayIndex) return d;
        if (fromIndex >= d.exercises.length || toIndex >= d.exercises.length) {
          return d;
        }
        const exercises = [...d.exercises];
        const [moved] = exercises.splice(fromIndex, 1);
        exercises.splice(toIndex, 0, moved);
        return {
          ...d,
          exercises,
        };
      }),
    );
  };

  const handleTouchMove = (e: React.TouchEvent, isDay: boolean) => {
    const touch = e.touches[0];
    if (!touch) return;
    const element = document.elementFromPoint(touch.clientX, touch.clientY);
    const target = element?.closest(
      isDay ? "[data-day-index]" : "[data-routine-ex-index]",
    );
    if (target) {
      const attr = isDay
        ? target.getAttribute("data-day-index")
        : target.getAttribute("data-routine-ex-index");
      if (attr !== null) {
        const targetIdx = parseInt(attr, 10);
        if (!isNaN(targetIdx)) {
          if (isDay) {
            setDragOverDayIdx(targetIdx);
          } else {
            setDragOverExIdx(targetIdx);
          }
        }
      }
    }
  };

  const handleTouchEnd = (isDay: boolean) => {
    if (isDay) {
      if (
        draggedDayIdx !== null &&
        dragOverDayIdx !== null &&
        draggedDayIdx !== dragOverDayIdx
      ) {
        handleReorderDays(draggedDayIdx, dragOverDayIdx);
      }
      setDraggedDayIdx(null);
      setDragOverDayIdx(null);
    } else {
      if (
        draggedExIdx !== null &&
        dragOverExIdx !== null &&
        draggedExIdx !== dragOverExIdx
      ) {
        handleReorderExercisesInCurrentDay(draggedExIdx, dragOverExIdx);
      }
      setDraggedExIdx(null);
      setDragOverExIdx(null);
    }
  };

  const handleAddExerciseToCurrentDay = (exerciseId: string) => {
    if (!exerciseId || !currentDay) return;
    const exDetail = data.exercises.find((e) => e.id === exerciseId);
    const flags = getExerciseTrackingFlags(exDetail?.type);
    const isMachine = Boolean(exDetail?.isMachine);

    const defaultSet: EditableSet = {
      id: createId("pset"),
      setType: "normal",
      customSetName: "",
      targetWeight: flags.hasWeight && !isMachine ? "60" : "",
      targetPin: flags.hasWeight && isMachine ? "6" : "",
      targetReps: flags.hasReps ? "10" : "",
      targetTimeMinutes: flags.hasTime ? "5" : "",
      targetDistance: flags.hasDistance ? "1.0" : "",
      isPin: flags.hasWeight && isMachine,
    };

    const newEx: EditableExercise = {
      id: createId("rex"),
      exerciseId,
      notes: "",
      sets: [
        { ...defaultSet, id: createId("pset") },
        { ...defaultSet, id: createId("pset") },
        { ...defaultSet, id: createId("pset") },
      ],
    };

    setDays((curr) =>
      curr.map((d, i) => {
        if (i !== selectedDayIndex) return d;
        return {
          ...d,
          exercises: [...d.exercises, newEx],
        };
      }),
    );
  };

  const handleRemoveExercise = (dayIdx: number, exIdx: number) => {
    setDays((curr) =>
      curr.map((d, i) => {
        if (i !== dayIdx) return d;
        return {
          ...d,
          exercises: d.exercises.filter((_, idx) => idx !== exIdx),
        };
      }),
    );
  };

  const handleAddSetToExercise = (dayIdx: number, exIdx: number) => {
    setDays((curr) =>
      curr.map((d, i) => {
        if (i !== dayIdx) return d;
        return {
          ...d,
          exercises: d.exercises.map((ex, j) => {
            if (j !== exIdx) return ex;
            const lastSet = ex.sets[ex.sets.length - 1];
            const exDetail = data.exercises.find((e) => e.id === ex.exerciseId);
            const flags = getExerciseTrackingFlags(exDetail?.type);
            const isMachine = Boolean(exDetail?.isMachine);

            return {
              ...ex,
              sets: [
                ...ex.sets,
                {
                  id: createId("pset"),
                  setType: "normal",
                  customSetName: "",
                  targetWeight: lastSet
                    ? lastSet.targetWeight
                    : flags.hasWeight && !isMachine
                      ? "60"
                      : "",
                  targetPin: lastSet
                    ? lastSet.targetPin
                    : flags.hasWeight && isMachine
                      ? "6"
                      : "",
                  targetReps: lastSet
                    ? lastSet.targetReps
                    : flags.hasReps
                      ? "10"
                      : "",
                  targetTimeMinutes: lastSet
                    ? lastSet.targetTimeMinutes
                    : flags.hasTime
                      ? "5"
                      : "",
                  targetDistance: lastSet
                    ? lastSet.targetDistance
                    : flags.hasDistance
                      ? "1.0"
                      : "",
                  isPin: lastSet ? lastSet.isPin : flags.hasWeight && isMachine,
                },
              ],
            };
          }),
        };
      }),
    );
  };

  const handleRemoveSetFromExercise = (
    dayIdx: number,
    exIdx: number,
    setIdx: number,
  ) => {
    setDays((curr) =>
      curr.map((d, i) => {
        if (i !== dayIdx) return d;
        return {
          ...d,
          exercises: d.exercises.map((ex, j) => {
            if (j !== exIdx) return ex;
            return {
              ...ex,
              sets: ex.sets.filter((_, k) => k !== setIdx),
            };
          }),
        };
      }),
    );
  };

  const handleUpdateSet = (
    dayIdx: number,
    exIdx: number,
    setIdx: number,
    field: keyof EditableSet,
    value: string | boolean | SetType,
  ) => {
    setDays((curr) =>
      curr.map((d, i) => {
        if (i !== dayIdx) return d;
        return {
          ...d,
          exercises: d.exercises.map((ex, j) => {
            if (j !== exIdx) return ex;
            return {
              ...ex,
              sets: ex.sets.map((s, k) => {
                if (k < setIdx) return s;
                if (k === setIdx) return { ...s, [field]: value };
                // Automatically copy down to all subsequent sets for target values & setType
                if (
                  field === "targetWeight" ||
                  field === "targetPin" ||
                  field === "targetReps" ||
                  field === "targetTimeMinutes" ||
                  field === "targetDistance" ||
                  field === "setType" ||
                  field === "isPin"
                ) {
                  return { ...s, [field]: value };
                }
                return s;
              }),
            };
          }),
        };
      }),
    );
  };

  const handleSave = () => {
    if (!name.trim()) {
      setError("Please enter a routine name.");
      return;
    }

    const now = new Date().toISOString();

    const buildRoutineSnapshot = (): Routine => {
      const formattedDays: RoutineDay[] = days.map((d, dIdx) => ({
        id: d.id || createId("rday"),
        name: d.name.trim() || `Day ${dIdx + 1}`,
        notes: d.notes.trim(),
        order: dIdx + 1,
        exercises: d.exercises.map((ex, exIdx) => {
          const exDetail = data.exercises.find((e) => e.id === ex.exerciseId);
          const flags = getExerciseTrackingFlags(exDetail?.type);

          return {
            id: ex.id || createId("rex"),
            exerciseId: ex.exerciseId,
            order: exIdx + 1,
            notes: ex.notes.trim(),
            supersetGroupId: null,
            sets: ex.sets.map((s) => ({
              id: s.id || createId("pset"),
              setType: s.setType,
              customSetName:
                s.setType === "custom" ? s.customSetName.trim() : "",
              targetWeight:
                flags.hasWeight && !s.isPin && s.targetWeight
                  ? Number(s.targetWeight)
                  : null,
              targetPin:
                flags.hasWeight && s.isPin && s.targetPin
                  ? Number(s.targetPin)
                  : null,
              targetReps:
                flags.hasReps && s.targetReps ? Number(s.targetReps) : null,
              targetTimeMinutes:
                flags.hasTime && s.targetTimeMinutes
                  ? Number(s.targetTimeMinutes)
                  : null,
              targetTimeSeconds:
                flags.hasTime && s.targetTimeMinutes
                  ? Number(s.targetTimeMinutes)
                  : null,
              targetDistance:
                flags.hasDistance && s.targetDistance
                  ? Number(s.targetDistance)
                  : null,
              restSeconds: 90,
            })),
          };
        }),
      }));

      const routineId = routineToEdit?.id || createId("routine");

      return {
        id: routineId,
        name: name.trim(),
        notes: notes.trim(),
        isActive,
        schedule,
        days: formattedDays,
        createdAt: routineToEdit?.createdAt || now,
        updatedAt: now,
      };
    };

    const newRoutine = buildRoutineSnapshot();

    // If marked active, unset other routines as active
    let updatedRoutines = data.routines.map((r) =>
      isActive ? { ...r, isActive: false } : r,
    );

    const exists = updatedRoutines.some((r) => r.id === newRoutine.id);
    if (exists) {
      updatedRoutines = updatedRoutines.map((r) =>
        r.id === newRoutine.id ? newRoutine : r,
      );
    } else {
      updatedRoutines = [...updatedRoutines, newRoutine];
    }

    replaceData({
      ...data,
      routines: updatedRoutines,
    });

    setError(null);
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger !== undefined ? (
        trigger ? (
          <DialogTrigger render={trigger as React.ReactElement} />
        ) : null
      ) : controlledOpen === undefined ? (
        <DialogTrigger
          render={
            <Button size="sm" className="gap-1.5 font-medium">
              <Plus className="size-3.5" />
              Create New Split
            </Button>
          }
        />
      ) : null}

      <DialogContent className="sm:max-w-5xl max-w-[96vw] w-full max-h-[92vh] overflow-y-auto p-5 sm:p-7">
        <div className="space-y-6">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base sm:text-lg">
              <Calendar className="size-5 text-primary" />
              {routineToEdit ? "Edit Routine Split" : "Create Routine Split"}
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm">
              Configure your multi-day workout split with pre-planned exercises,
              target sets/weights/pins, and weekly day assignments.
            </DialogDescription>
          </DialogHeader>

          {/* Routine Basics */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="rot-name">Routine Name</Label>
              <Input
                id="rot-name"
                placeholder="e.g. 6-Day PPL x 2 Hypertrophy"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(null);
                }}
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="rot-notes">Goal / Description (Optional)</Label>
              <Input
                id="rot-notes"
                placeholder="e.g. Push Pull Legs split hitting each muscle group twice weekly"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center space-x-2.5 pt-1 border-b pb-3">
            <Checkbox
              id="rot-active"
              checked={isActive}
              onCheckedChange={(checked) => setIsActive(Boolean(checked))}
              className="border-2 border-primary/40 data-checked:bg-primary data-checked:border-primary"
            />
            <label
              htmlFor="rot-active"
              className="text-xs font-semibold leading-none cursor-pointer flex items-center gap-1.5 text-foreground"
            >
              <span>Set as Active Weekly Routine</span>
            </label>
          </div>

          {/* Tab Navigation: Days vs Schedule */}
          <div className="flex items-center gap-2 border-b pb-1">
            <button
              type="button"
              onClick={() => setActiveTab("days")}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border-b-2 transition-all ${
                activeTab === "days"
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Layers className="size-3.5" />
              Split Days & Exercises ({days.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("schedule")}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border-b-2 transition-all ${
                activeTab === "schedule"
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Calendar className="size-3.5" />
              Weekly Day-to-Day Assignment
            </button>
          </div>

          {/* TAB 1: Split Days & Exercises */}
          {activeTab === "days" && (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Left Column: Days List */}
              <div className="lg:col-span-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-muted-foreground">
                    Days in Split
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={handleAddDay}
                    className="text-xs text-primary font-medium"
                  >
                    + Add Day
                  </Button>
                </div>

                <div className="space-y-2">
                  {days.map((d, idx) => (
                    <div
                      key={d.id || idx}
                      data-day-index={idx}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/plain", `${idx}`);
                        e.dataTransfer.effectAllowed = "move";
                        setDraggedDayIdx(idx);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "move";
                        if (dragOverDayIdx !== idx) setDragOverDayIdx(idx);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggedDayIdx !== null && draggedDayIdx !== idx) {
                          handleReorderDays(draggedDayIdx, idx);
                        }
                        setDraggedDayIdx(null);
                        setDragOverDayIdx(null);
                      }}
                      onDragEnd={() => {
                        setDraggedDayIdx(null);
                        setDragOverDayIdx(null);
                      }}
                      onClick={() => setSelectedDayIndex(idx)}
                      className={`flex items-center justify-between p-2.5 rounded-lg border text-xs cursor-pointer transition-all ${
                        selectedDayIndex === idx
                          ? "bg-primary/10 border-primary shadow-2xs font-semibold text-foreground"
                          : "bg-muted/15 border-border text-muted-foreground hover:bg-muted/30"
                      } ${
                        draggedDayIdx === idx
                          ? "opacity-40 border-dashed border-primary"
                          : dragOverDayIdx === idx && draggedDayIdx !== idx
                            ? "ring-2 ring-primary border-primary bg-primary/20 scale-[1.01]"
                            : ""
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className="cursor-grab active:cursor-grabbing touch-none text-muted-foreground hover:text-foreground shrink-0 p-0.5"
                          onTouchStart={() => {
                            setDraggedDayIdx(idx);
                            setDragOverDayIdx(idx);
                          }}
                          onTouchMove={(e) => handleTouchMove(e, true)}
                          onTouchEnd={() => handleTouchEnd(true)}
                          title="Drag to reorder day"
                        >
                          <GripVertical className="size-3.5" />
                        </div>

                        <div className="truncate">
                          <p className="truncate text-foreground font-medium">
                            {d.name || `Day ${idx + 1}`}
                          </p>
                          <p className="text-[10px] text-muted-foreground truncate">
                            {d.exercises.length} exercises planned
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          disabled={idx === 0}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReorderDays(idx, idx - 1);
                          }}
                          title="Move Day Up"
                          className="size-5 text-muted-foreground hover:text-primary disabled:opacity-20"
                        >
                          <ChevronUp className="size-3" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          disabled={idx === days.length - 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleReorderDays(idx, idx + 1);
                          }}
                          title="Move Day Down"
                          className="size-5 text-muted-foreground hover:text-primary disabled:opacity-20"
                        >
                          <ChevronDown className="size-3" />
                        </Button>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          disabled={days.length <= 1}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveDay(idx);
                          }}
                          className="text-muted-foreground hover:text-destructive size-5"
                          title="Remove Day"
                        >
                          <Trash2 className="size-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right Column: Exercises & Sets for Selected Day */}
              <div className="lg:col-span-8 space-y-4">
                {currentDay ? (
                  <div className="rounded-xl border bg-card p-4 space-y-4 shadow-xs">
                    {/* Day Details Inputs */}
                    <div className="grid gap-3 sm:grid-cols-2 border-b pb-3">
                      <div className="space-y-1">
                        <Label className="text-xs">Day Title</Label>
                        <Input
                          placeholder="e.g. Push A"
                          value={currentDay.name}
                          onChange={(e) =>
                            setDays((curr) =>
                              curr.map((d, i) =>
                                i === selectedDayIndex
                                  ? { ...d, name: e.target.value }
                                  : d,
                              ),
                            )
                          }
                          className="h-8 text-xs font-semibold"
                        />
                      </div>

                      <div className="space-y-1">
                        <Label className="text-xs">Focus / Muscle Areas</Label>
                        <Input
                          placeholder="e.g. Chest, Delts, Triceps"
                          value={currentDay.notes}
                          onChange={(e) =>
                            setDays((curr) =>
                              curr.map((d, i) =>
                                i === selectedDayIndex
                                  ? { ...d, notes: e.target.value }
                                  : d,
                              ),
                            )
                          }
                          className="h-8 text-xs"
                        />
                      </div>
                    </div>

                    {/* Exercises Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ExerciseSearchCombobox
                          onSelectExercise={handleAddExerciseToCurrentDay}
                          buttonText="+ Add Exercise"
                          buttonSize="xs"
                        />

                        <NewExerciseDialog
                          trigger={
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              className="text-xs"
                            >
                              + Create New
                            </Button>
                          }
                          onExerciseCreated={(newEx) =>
                            handleAddExerciseToCurrentDay(newEx.id)
                          }
                        />
                      </div>
                    </div>

                    {/* Exercises List */}
                    {currentDay.exercises.length === 0 ? (
                      <div className="rounded-lg border border-dashed p-6 text-center text-muted-foreground bg-muted/5">
                        <ListPlus className="size-6 opacity-40 mx-auto mb-1.5 text-primary" />
                        <p className="text-xs font-medium text-foreground">
                          No exercises assigned to {currentDay.name}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Add movements and configure target sets so you
                          don&apos;t have to type them every time you train.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {currentDay.exercises.map((ex, exIdx) => {
                          const exInfo = data.exercises.find(
                            (e) => e.id === ex.exerciseId,
                          );

                          return (
                            <div
                              key={ex.id || exIdx}
                              data-routine-ex-index={exIdx}
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData(
                                  "text/plain",
                                  `${exIdx}`,
                                );
                                e.dataTransfer.effectAllowed = "move";
                                setDraggedExIdx(exIdx);
                              }}
                              onDragOver={(e) => {
                                e.preventDefault();
                                e.dataTransfer.dropEffect = "move";
                                if (dragOverExIdx !== exIdx)
                                  setDragOverExIdx(exIdx);
                              }}
                              onDrop={(e) => {
                                e.preventDefault();
                                if (
                                  draggedExIdx !== null &&
                                  draggedExIdx !== exIdx
                                ) {
                                  handleReorderExercisesInCurrentDay(
                                    draggedExIdx,
                                    exIdx,
                                  );
                                }
                                setDraggedExIdx(null);
                                setDragOverExIdx(null);
                              }}
                              onDragEnd={() => {
                                setDraggedExIdx(null);
                                setDragOverExIdx(null);
                              }}
                              className={`rounded-lg border bg-muted/15 p-3 space-y-2.5 transition-all ${
                                draggedExIdx === exIdx
                                  ? "opacity-40 border-dashed border-primary"
                                  : dragOverExIdx === exIdx &&
                                      draggedExIdx !== exIdx
                                    ? "ring-2 ring-primary border-primary bg-primary/20 scale-[1.01]"
                                    : ""
                              }`}
                            >
                              <div className="flex items-center justify-between border-b pb-2">
                                <div className="flex items-center gap-2 flex-wrap min-w-0">
                                  <div
                                    className="cursor-grab active:cursor-grabbing touch-none text-muted-foreground hover:text-foreground shrink-0 p-0.5"
                                    onTouchStart={() => {
                                      setDraggedExIdx(exIdx);
                                      setDragOverExIdx(exIdx);
                                    }}
                                    onTouchMove={(e) =>
                                      handleTouchMove(e, false)
                                    }
                                    onTouchEnd={() => handleTouchEnd(false)}
                                    title="Drag to reorder exercise"
                                  >
                                    <GripVertical className="size-4" />
                                  </div>

                                  <span className="flex size-5 items-center justify-center rounded-full bg-primary/10 text-primary text-[10px] font-bold shrink-0">
                                    {exIdx + 1}
                                  </span>

                                  <div className="flex items-center gap-0.5">
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="icon-xs"
                                      disabled={exIdx === 0}
                                      onClick={() =>
                                        handleReorderExercisesInCurrentDay(
                                          exIdx,
                                          exIdx - 1,
                                        )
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
                                      disabled={
                                        exIdx ===
                                        currentDay.exercises.length - 1
                                      }
                                      onClick={() =>
                                        handleReorderExercisesInCurrentDay(
                                          exIdx,
                                          exIdx + 1,
                                        )
                                      }
                                      title="Move Exercise Down"
                                      className="size-5 text-muted-foreground hover:text-primary disabled:opacity-20"
                                    >
                                      <ChevronDown className="size-3" />
                                    </Button>
                                  </div>

                                  {exInfo?.images &&
                                    exInfo.images.length > 0 && (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img
                                        src={exInfo.images[0]}
                                        alt={exInfo.name}
                                        className="size-6 rounded object-contain bg-background border p-0.5"
                                      />
                                    )}
                                  <span className="font-semibold text-xs text-foreground truncate">
                                    {exInfo?.name || "Exercise"}
                                  </span>
                                  {exInfo?.isMachine && (
                                    <Badge
                                      variant="secondary"
                                      className="text-[9px] py-0 px-1"
                                    >
                                      Machine
                                    </Badge>
                                  )}
                                </div>

                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-xs"
                                  onClick={() =>
                                    handleRemoveExercise(
                                      selectedDayIndex,
                                      exIdx,
                                    )
                                  }
                                  className="text-muted-foreground hover:text-destructive"
                                  title="Delete Exercise"
                                >
                                  <Trash2 className="size-3" />
                                </Button>
                              </div>

                              {/* Sets config */}
                              {(() => {
                                const flags = getExerciseTrackingFlags(
                                  exInfo?.type,
                                );
                                const isStandardWeightReps =
                                  flags.hasWeight &&
                                  flags.hasReps &&
                                  !flags.hasDistance &&
                                  !flags.hasTime;

                                return (
                                  <div className="space-y-1.5">
                                    <div className="grid grid-cols-12 gap-2 text-[10px] font-semibold text-muted-foreground uppercase px-1">
                                      <span className="col-span-1">Set</span>

                                      {/* time_only */}
                                      {flags.hasTime &&
                                        !flags.hasWeight &&
                                        !flags.hasReps &&
                                        !flags.hasDistance && (
                                          <span className="col-span-6 flex items-center gap-1 text-primary">
                                            <Timer className="size-3" /> Target
                                            Time
                                          </span>
                                        )}

                                      {/* reps_only */}
                                      {flags.hasReps &&
                                        !flags.hasWeight &&
                                        !flags.hasTime &&
                                        !flags.hasDistance && (
                                          <span className="col-span-6">
                                            Target Reps
                                          </span>
                                        )}

                                      {/* distance_only */}
                                      {flags.hasDistance &&
                                        !flags.hasWeight &&
                                        !flags.hasReps &&
                                        !flags.hasTime && (
                                          <span className="col-span-6 flex items-center gap-1 text-primary">
                                            <Compass className="size-3" />{" "}
                                            Target Distance
                                          </span>
                                        )}

                                      {/* weight_only */}
                                      {flags.hasWeight &&
                                        !flags.hasReps &&
                                        !flags.hasTime &&
                                        !flags.hasDistance && (
                                          <span className="col-span-6">
                                            Target Load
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
                                              Target Load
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
                                              Target Load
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
                                              Load
                                            </span>
                                            <span className="col-span-2">
                                              Reps
                                            </span>
                                            <span className="col-span-2">
                                              Dist
                                            </span>
                                          </>
                                        )}

                                      {/* standard weight_reps */}
                                      {isStandardWeightReps && (
                                        <>
                                          <span className="col-span-4">
                                            Target Load
                                          </span>
                                          <span className="col-span-3">
                                            Target Reps
                                          </span>
                                        </>
                                      )}

                                      <span
                                        className={
                                          isStandardWeightReps
                                            ? "col-span-3"
                                            : "col-span-4"
                                        }
                                      >
                                        Set Type
                                      </span>
                                      <span className="col-span-1"></span>
                                    </div>

                                    {ex.sets.map((set, sIdx) => (
                                      <div
                                        key={set.id || sIdx}
                                        className="grid grid-cols-12 gap-2 items-center"
                                      >
                                        <span className="col-span-1 text-[11px] font-medium text-muted-foreground pl-1">
                                          #{sIdx + 1}
                                        </span>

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
                                                className="h-7 text-xs pr-8 font-mono font-semibold"
                                                value={set.targetTimeMinutes}
                                                onChange={(e) =>
                                                  handleUpdateSet(
                                                    selectedDayIndex,
                                                    exIdx,
                                                    sIdx,
                                                    "targetTimeMinutes",
                                                    e.target.value,
                                                  )
                                                }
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
                                                min="1"
                                                placeholder="10"
                                                className="h-7 text-xs pr-9 font-mono font-semibold"
                                                value={set.targetReps}
                                                onChange={(e) =>
                                                  handleUpdateSet(
                                                    selectedDayIndex,
                                                    exIdx,
                                                    sIdx,
                                                    "targetReps",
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
                                                className="h-7 text-xs pr-7 font-mono font-semibold"
                                                value={set.targetDistance}
                                                onChange={(e) =>
                                                  handleUpdateSet(
                                                    selectedDayIndex,
                                                    exIdx,
                                                    sIdx,
                                                    "targetDistance",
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
                                            <div className="col-span-6 flex items-center gap-1">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleUpdateSet(
                                                    selectedDayIndex,
                                                    exIdx,
                                                    sIdx,
                                                    "isPin",
                                                    !set.isPin,
                                                  )
                                                }
                                                className="size-6 shrink-0 rounded border bg-background flex items-center justify-center text-[10px] text-muted-foreground hover:text-foreground"
                                                title={
                                                  set.isPin
                                                    ? "Switch to Weight"
                                                    : "Switch to Pin #"
                                                }
                                              >
                                                {set.isPin ? (
                                                  <Pin className="size-3 text-primary" />
                                                ) : (
                                                  <Weight className="size-3 text-primary" />
                                                )}
                                              </button>
                                              {set.isPin ? (
                                                <Input
                                                  type="number"
                                                  placeholder="Pin #"
                                                  className="h-7 text-xs flex-1"
                                                  value={set.targetPin}
                                                  onChange={(e) =>
                                                    handleUpdateSet(
                                                      selectedDayIndex,
                                                      exIdx,
                                                      sIdx,
                                                      "targetPin",
                                                      e.target.value,
                                                    )
                                                  }
                                                />
                                              ) : (
                                                <Input
                                                  type="number"
                                                  step="0.5"
                                                  placeholder={unit}
                                                  className="h-7 text-xs flex-1"
                                                  value={set.targetWeight}
                                                  onChange={(e) =>
                                                    handleUpdateSet(
                                                      selectedDayIndex,
                                                      exIdx,
                                                      sIdx,
                                                      "targetWeight",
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
                                                  className="h-7 text-xs pr-7"
                                                  value={set.targetDistance}
                                                  onChange={(e) =>
                                                    handleUpdateSet(
                                                      selectedDayIndex,
                                                      exIdx,
                                                      sIdx,
                                                      "targetDistance",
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
                                                  className="h-7 text-xs pr-7"
                                                  value={set.targetTimeMinutes}
                                                  onChange={(e) =>
                                                    handleUpdateSet(
                                                      selectedDayIndex,
                                                      exIdx,
                                                      sIdx,
                                                      "targetTimeMinutes",
                                                      e.target.value,
                                                    )
                                                  }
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
                                              <div className="col-span-3 flex items-center gap-1">
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    handleUpdateSet(
                                                      selectedDayIndex,
                                                      exIdx,
                                                      sIdx,
                                                      "isPin",
                                                      !set.isPin,
                                                    )
                                                  }
                                                  className="size-6 shrink-0 rounded border bg-background flex items-center justify-center text-[10px] text-muted-foreground hover:text-foreground"
                                                  title={
                                                    set.isPin
                                                      ? "Switch to Weight"
                                                      : "Switch to Pin #"
                                                  }
                                                >
                                                  {set.isPin ? (
                                                    <Pin className="size-3 text-primary" />
                                                  ) : (
                                                    <Weight className="size-3 text-primary" />
                                                  )}
                                                </button>
                                                {set.isPin ? (
                                                  <Input
                                                    type="number"
                                                    placeholder="Pin #"
                                                    className="h-7 text-xs flex-1"
                                                    value={set.targetPin}
                                                    onChange={(e) =>
                                                      handleUpdateSet(
                                                        selectedDayIndex,
                                                        exIdx,
                                                        sIdx,
                                                        "targetPin",
                                                        e.target.value,
                                                      )
                                                    }
                                                  />
                                                ) : (
                                                  <Input
                                                    type="number"
                                                    step="0.5"
                                                    placeholder={unit}
                                                    className="h-7 text-xs flex-1"
                                                    value={set.targetWeight}
                                                    onChange={(e) =>
                                                      handleUpdateSet(
                                                        selectedDayIndex,
                                                        exIdx,
                                                        sIdx,
                                                        "targetWeight",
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
                                                  className="h-7 text-xs pr-7"
                                                  value={set.targetTimeMinutes}
                                                  onChange={(e) =>
                                                    handleUpdateSet(
                                                      selectedDayIndex,
                                                      exIdx,
                                                      sIdx,
                                                      "targetTimeMinutes",
                                                      e.target.value,
                                                    )
                                                  }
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
                                              <div className="col-span-3 flex items-center gap-1">
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    handleUpdateSet(
                                                      selectedDayIndex,
                                                      exIdx,
                                                      sIdx,
                                                      "isPin",
                                                      !set.isPin,
                                                    )
                                                  }
                                                  className="size-6 shrink-0 rounded border bg-background flex items-center justify-center text-[10px] text-muted-foreground hover:text-foreground"
                                                  title={
                                                    set.isPin
                                                      ? "Switch to Weight"
                                                      : "Switch to Pin #"
                                                  }
                                                >
                                                  {set.isPin ? (
                                                    <Pin className="size-3 text-primary" />
                                                  ) : (
                                                    <Weight className="size-3 text-primary" />
                                                  )}
                                                </button>
                                                {set.isPin ? (
                                                  <Input
                                                    type="number"
                                                    placeholder="Pin #"
                                                    className="h-7 text-xs flex-1"
                                                    value={set.targetPin}
                                                    onChange={(e) =>
                                                      handleUpdateSet(
                                                        selectedDayIndex,
                                                        exIdx,
                                                        sIdx,
                                                        "targetPin",
                                                        e.target.value,
                                                      )
                                                    }
                                                  />
                                                ) : (
                                                  <Input
                                                    type="number"
                                                    step="0.5"
                                                    placeholder={unit}
                                                    className="h-7 text-xs flex-1"
                                                    value={set.targetWeight}
                                                    onChange={(e) =>
                                                      handleUpdateSet(
                                                        selectedDayIndex,
                                                        exIdx,
                                                        sIdx,
                                                        "targetWeight",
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
                                                  className="h-7 text-xs pr-7"
                                                  value={set.targetDistance}
                                                  onChange={(e) =>
                                                    handleUpdateSet(
                                                      selectedDayIndex,
                                                      exIdx,
                                                      sIdx,
                                                      "targetDistance",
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
                                                <Input
                                                  type="number"
                                                  step="0.5"
                                                  placeholder={unit}
                                                  className="h-7 text-xs"
                                                  value={set.targetWeight}
                                                  onChange={(e) =>
                                                    handleUpdateSet(
                                                      selectedDayIndex,
                                                      exIdx,
                                                      sIdx,
                                                      "targetWeight",
                                                      e.target.value,
                                                    )
                                                  }
                                                />
                                              </div>
                                              <div className="col-span-2">
                                                <Input
                                                  type="number"
                                                  placeholder="10"
                                                  className="h-7 text-xs"
                                                  value={set.targetReps}
                                                  onChange={(e) =>
                                                    handleUpdateSet(
                                                      selectedDayIndex,
                                                      exIdx,
                                                      sIdx,
                                                      "targetReps",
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
                                                  className="h-7 text-xs"
                                                  value={set.targetDistance}
                                                  onChange={(e) =>
                                                    handleUpdateSet(
                                                      selectedDayIndex,
                                                      exIdx,
                                                      sIdx,
                                                      "targetDistance",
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
                                            <div className="col-span-4 flex items-center gap-1">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleUpdateSet(
                                                    selectedDayIndex,
                                                    exIdx,
                                                    sIdx,
                                                    "isPin",
                                                    !set.isPin,
                                                  )
                                                }
                                                className="size-6 shrink-0 rounded border bg-background flex items-center justify-center text-[10px] text-muted-foreground hover:text-foreground"
                                                title={
                                                  set.isPin
                                                    ? "Switch to Weight"
                                                    : "Switch to Pin #"
                                                }
                                              >
                                                {set.isPin ? (
                                                  <Pin className="size-3 text-primary" />
                                                ) : (
                                                  <Weight className="size-3 text-primary" />
                                                )}
                                              </button>

                                              {set.isPin ? (
                                                <Input
                                                  type="number"
                                                  placeholder="Pin #"
                                                  className="h-7 text-xs flex-1"
                                                  value={set.targetPin}
                                                  onChange={(e) =>
                                                    handleUpdateSet(
                                                      selectedDayIndex,
                                                      exIdx,
                                                      sIdx,
                                                      "targetPin",
                                                      e.target.value,
                                                    )
                                                  }
                                                />
                                              ) : (
                                                <Input
                                                  type="number"
                                                  step="0.5"
                                                  placeholder={unit}
                                                  className="h-7 text-xs flex-1"
                                                  value={set.targetWeight}
                                                  onChange={(e) =>
                                                    handleUpdateSet(
                                                      selectedDayIndex,
                                                      exIdx,
                                                      sIdx,
                                                      "targetWeight",
                                                      e.target.value,
                                                    )
                                                  }
                                                />
                                              )}
                                            </div>

                                            <div className="col-span-3">
                                              <Input
                                                type="number"
                                                placeholder="10"
                                                className="h-7 text-xs"
                                                value={set.targetReps}
                                                onChange={(e) =>
                                                  handleUpdateSet(
                                                    selectedDayIndex,
                                                    exIdx,
                                                    sIdx,
                                                    "targetReps",
                                                    e.target.value,
                                                  )
                                                }
                                              />
                                            </div>
                                          </>
                                        )}

                                        {/* Set Type */}
                                        <div
                                          className={
                                            isStandardWeightReps
                                              ? "col-span-3"
                                              : "col-span-4"
                                          }
                                        >
                                          <Select
                                            value={set.setType}
                                            onValueChange={(val: unknown) => {
                                              if (typeof val === "string") {
                                                handleUpdateSet(
                                                  selectedDayIndex,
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
                                                Dropset
                                              </SelectItem>
                                              <SelectItem value="custom">
                                                Custom
                                              </SelectItem>
                                            </SelectContent>
                                          </Select>
                                        </div>

                                        {/* Delete Set */}
                                        <div className="col-span-1 flex justify-end">
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-xs"
                                            disabled={ex.sets.length <= 1}
                                            onClick={() =>
                                              handleRemoveSetFromExercise(
                                                selectedDayIndex,
                                                exIdx,
                                                sIdx,
                                              )
                                            }
                                            className="text-muted-foreground hover:text-destructive"
                                          >
                                            <Trash2 className="size-2.5" />
                                          </Button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                );
                              })()}

                              <Button
                                type="button"
                                variant="ghost"
                                size="xs"
                                onClick={() =>
                                  handleAddSetToExercise(
                                    selectedDayIndex,
                                    exIdx,
                                  )
                                }
                                className="text-primary text-[10px] font-medium h-6 px-2 hover:bg-primary/10"
                              >
                                + Add Set
                              </Button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          )}

          {/* TAB 2: Weekly Day-to-Day Schedule Assignment */}
          {activeTab === "schedule" && (
            <div className="space-y-4">
              <div className="rounded-lg border bg-muted/10 p-3.5 text-xs text-muted-foreground flex items-center gap-2.5">
                <Calendar className="size-4 text-primary shrink-0" />
                <span>
                  Assign which split day you perform on each day of the week
                  (e.g. Mon to Sat: PPL x 2, Sunday: Rest). This automatically
                  populates <strong>Today&apos;s Workout</strong> on your
                  dashboard.
                </span>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {DAYS_OF_WEEK.map((day) => {
                  const assignedDayId = schedule[day.key];
                  const assignedDay = days.find((d) => d.id === assignedDayId);

                  return (
                    <div
                      key={day.key}
                      className="rounded-xl border bg-card p-3.5 space-y-2 shadow-2xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs text-foreground">
                          {day.label}
                        </span>
                        {assignedDayId ? (
                          <Badge
                            variant="secondary"
                            className="text-[10px] py-0 font-medium"
                          >
                            Workout Day
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-[10px] py-0 text-muted-foreground"
                          >
                            Rest Day
                          </Badge>
                        )}
                      </div>

                      <Select
                        value={assignedDayId || "rest"}
                        onValueChange={(val: unknown) => {
                          if (typeof val === "string") {
                            setSchedule((curr) => ({
                              ...curr,
                              [day.key]: val === "rest" ? null : val,
                            }));
                          }
                        }}
                      >
                        <SelectTrigger className="h-8 text-xs w-full">
                          <span className="truncate text-foreground font-medium">
                            {assignedDay
                              ? `🏋️ ${assignedDay.name}`
                              : "😴 Rest / Off"}
                          </span>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="rest">😴 Rest / Off</SelectItem>
                          {days.map((d) => (
                            <SelectItem key={d.id} value={d.id}>
                              🏋️ {d.name} {d.notes ? `(${d.notes})` : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {error && (
            <p className="text-xs text-destructive font-medium">{error}</p>
          )}

          <DialogFooter className="pt-3 border-t flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                const formattedDays: RoutineDay[] = days.map((d, dIdx) => ({
                  id: d.id || createId("rday"),
                  name: d.name.trim() || `Day ${dIdx + 1}`,
                  notes: d.notes.trim(),
                  order: dIdx + 1,
                  exercises: d.exercises.map((ex, exIdx) => {
                    const exDetail = data.exercises.find(
                      (e) => e.id === ex.exerciseId,
                    );
                    const flags = getExerciseTrackingFlags(exDetail?.type);

                    return {
                      id: ex.id || createId("rex"),
                      exerciseId: ex.exerciseId,
                      order: exIdx + 1,
                      notes: ex.notes.trim(),
                      supersetGroupId: null,
                      sets: ex.sets.map((s) => ({
                        id: s.id || createId("pset"),
                        setType: s.setType,
                        customSetName:
                          s.setType === "custom" ? s.customSetName.trim() : "",
                        targetWeight:
                          flags.hasWeight && !s.isPin && s.targetWeight
                            ? Number(s.targetWeight)
                            : null,
                        targetPin:
                          flags.hasWeight && s.isPin && s.targetPin
                            ? Number(s.targetPin)
                            : null,
                        targetReps:
                          flags.hasReps && s.targetReps
                            ? Number(s.targetReps)
                            : null,
                        targetTimeMinutes:
                          flags.hasTime && s.targetTimeMinutes
                            ? Number(s.targetTimeMinutes)
                            : null,
                        targetTimeSeconds:
                          flags.hasTime && s.targetTimeMinutes
                            ? Number(s.targetTimeMinutes)
                            : null,
                        targetDistance:
                          flags.hasDistance && s.targetDistance
                            ? Number(s.targetDistance)
                            : null,
                        restSeconds: 90,
                      })),
                    };
                  }),
                }));

                const currentRoutine: Routine = {
                  id: routineToEdit?.id || createId("routine"),
                  name: name.trim() || "Routine Split",
                  notes: notes.trim(),
                  days: formattedDays,
                  schedule,
                  createdAt:
                    routineToEdit?.createdAt || new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                };

                exportRoutineToPdf({
                  routine: currentRoutine,
                  exercises: data.exercises,
                  profile: data.profile,
                });
              }}
              className="gap-1.5 text-xs font-medium"
            >
              <Share2 className="size-3.5" />
              Share & Export PDF
            </Button>

            <div className="flex items-center gap-2 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="button" onClick={handleSave}>
                Save Routine & Schedule
              </Button>
            </div>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
