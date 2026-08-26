"use client";

import { useEffect, useState } from "react";
import { Edit2, Plus } from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { EXERCISE_TYPE_OPTIONS } from "@/lib/constants";
import { createId } from "@/lib/utils";
import type { Exercise, ExerciseType } from "@/lib/types";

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
import { Checkbox } from "@/components/ui/checkbox";

interface NewExerciseDialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactNode;
  defaultCategoryId?: string;
  exerciseToEdit?: Exercise | null;
  onExerciseSaved?: (exercise: Exercise) => void;
  onExerciseCreated?: (exercise: Exercise) => void;
}

export function NewExerciseDialog({
  open: openProp,
  onOpenChange: setOpenProp,
  trigger,
  defaultCategoryId,
  exerciseToEdit,
  onExerciseSaved,
  onExerciseCreated,
}: NewExerciseDialogProps) {
  const { data, replaceData } = useIronForge();
  const [internalOpen, setInternalOpen] = useState(false);

  const open = openProp !== undefined ? openProp : internalOpen;
  const setOpen = setOpenProp || setInternalOpen;

  const isEditing = Boolean(exerciseToEdit);

  const [name, setName] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [type, setType] = useState<ExerciseType>("weight_reps");
  const [equipment, setEquipment] = useState("");
  const [isMachine, setIsMachine] = useState(false);
  const [machineName, setMachineName] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Sync state whenever exerciseToEdit or open state changes
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (exerciseToEdit) {
      setName(exerciseToEdit.name || "");
      setSelectedCategory(exerciseToEdit.categoryId || null);
      setType(exerciseToEdit.type || "weight_reps");
      setEquipment(exerciseToEdit.equipment || "");
      setIsMachine(Boolean(exerciseToEdit.isMachine));
      setMachineName(exerciseToEdit.machineName || "");
      setNotes(exerciseToEdit.notes || "");
    } else {
      setName("");
      setSelectedCategory(defaultCategoryId || null);
      setType("weight_reps");
      setEquipment("");
      setIsMachine(false);
      setMachineName("");
      setNotes("");
    }
    setError(null);
  }, [exerciseToEdit, defaultCategoryId, open]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const activeCategoryId =
    selectedCategory ||
    defaultCategoryId ||
    data.categories[0]?.id ||
    "category_chest";

  const handleSave = (e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.preventDefault();
    if (!name.trim()) {
      setError("Please enter an exercise name.");
      return;
    }

    const now = new Date().toISOString();

    if (isEditing && exerciseToEdit) {
      // Update existing exercise
      const updatedExercise: Exercise = {
        ...exerciseToEdit,
        name: name.trim(),
        categoryId: activeCategoryId,
        equipment: equipment.trim() || null,
        type,
        isMachine,
        machineName: isMachine ? machineName.trim() : "",
        notes: notes.trim(),
        updatedAt: now,
      };

      replaceData({
        ...data,
        exercises: data.exercises.map((ex) =>
          ex.id === exerciseToEdit.id ? updatedExercise : ex,
        ),
      });

      onExerciseSaved?.(updatedExercise);
      onExerciseCreated?.(updatedExercise);
    } else {
      // Create new exercise
      const newExercise: Exercise = {
        id: createId("ex"),
        name: name.trim(),
        categoryId: activeCategoryId,
        equipment: equipment.trim() || null,
        notes: notes.trim(),
        type,
        isMachine,
        machineName: isMachine ? machineName.trim() : "",
        createdAt: now,
        updatedAt: now,
      };

      replaceData({
        ...data,
        exercises: [...data.exercises, newExercise],
      });

      onExerciseSaved?.(newExercise);
      onExerciseCreated?.(newExercise);
    }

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
        isEditing ? (
          <DialogTrigger
            render={
              <Button variant="ghost" size="icon-xs" title="Edit Exercise">
                <Edit2 className="size-3" />
              </Button>
            }
          />
        ) : (
          <DialogTrigger
            render={
              <Button size="sm" className="gap-1.5 font-medium">
                <Plus className="size-3.5" />
                Add Exercise
              </Button>
            }
          />
        )
      ) : null}

      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSave} className="space-y-4">
          <DialogHeader>
            <DialogTitle>
              {isEditing ? "Edit Exercise" : "Add Custom Exercise"}
            </DialogTitle>
            <DialogDescription>
              {isEditing
                ? "Update exercise details, muscle targeting, or machine configuration."
                : "Create a new exercise to track in your workouts and routines."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="ex-name">Exercise Name</Label>
              <Input
                id="ex-name"
                placeholder="e.g. Incline Dumbbell Press"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(null);
                }}
                autoFocus
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ex-category">Muscle Group / Category</Label>
              <Select
                value={activeCategoryId}
                onValueChange={(val: unknown) => {
                  if (typeof val === "string" && val) setSelectedCategory(val);
                }}
              >
                <SelectTrigger id="ex-category" className="w-full">
                  <span>
                    {data.categories.find((c) => c.id === activeCategoryId)
                      ?.name || "Select Category"}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  {data.categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="ex-type">Tracking Type</Label>
                <Select
                  value={type}
                  onValueChange={(val: unknown) => {
                    if (typeof val === "string" && val)
                      setType(val as ExerciseType);
                  }}
                >
                  <SelectTrigger id="ex-type" className="w-full">
                    <span>
                      {EXERCISE_TYPE_OPTIONS.find((opt) => opt.value === type)
                        ?.label || "Weight + Reps"}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {EXERCISE_TYPE_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ex-equipment">Equipment (Optional)</Label>
                <Input
                  id="ex-equipment"
                  placeholder="e.g. dumbbell, barbell"
                  value={equipment}
                  onChange={(e) => setEquipment(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center space-x-2 pt-1">
              <Checkbox
                id="ex-machine"
                checked={isMachine}
                onCheckedChange={(checked) => setIsMachine(Boolean(checked))}
              />
              <Label
                htmlFor="ex-machine"
                className="text-xs font-medium cursor-pointer"
              >
                Is Gym Machine (Pin-loaded / specific brand)?
              </Label>
            </div>

            {isMachine && (
              <div className="space-y-1.5 pl-6 border-l-2 border-primary/20">
                <Label htmlFor="ex-machinename">
                  Machine Model / Plate Brand (Optional)
                </Label>
                <Input
                  id="ex-machinename"
                  placeholder="e.g. Evost Fitness IWON Pro"
                  value={machineName}
                  onChange={(e) => setMachineName(e.target.value)}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="ex-notes">Form Notes / Cue (Optional)</Label>
              <Input
                id="ex-notes"
                placeholder="e.g. Pin 4 on seat height, flared elbows"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            {error && (
              <p className="text-xs text-destructive font-medium">{error}</p>
            )}
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleSave}>
              {isEditing ? "Save Changes" : "Save Exercise"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
