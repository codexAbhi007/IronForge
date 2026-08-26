"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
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
  onExerciseCreated?: (exercise: Exercise) => void;
}

export function NewExerciseDialog({
  open: openProp,
  onOpenChange: setOpenProp,
  trigger,
  defaultCategoryId,
  onExerciseCreated,
}: NewExerciseDialogProps) {
  const { data, replaceData } = useIronForge();
  const [internalOpen, setInternalOpen] = useState(false);

  const open = openProp !== undefined ? openProp : internalOpen;
  const setOpen = setOpenProp || setInternalOpen;

  const [name, setName] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [type, setType] = useState<ExerciseType>("weight_reps");
  const [isMachine, setIsMachine] = useState(false);
  const [machineName, setMachineName] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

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
    const newExercise: Exercise = {
      id: createId("ex"),
      name: name.trim(),
      categoryId: activeCategoryId,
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

    onExerciseCreated?.(newExercise);
    setName("");
    setNotes("");
    setMachineName("");
    setIsMachine(false);
    setSelectedCategory(null);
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
            <Button size="sm" className="gap-1.5 font-medium">
              <Plus className="size-3.5" />
              Add Exercise
            </Button>
          }
        />
      )}

      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSave} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Add Custom Exercise</DialogTitle>
            <DialogDescription>
              Create a new exercise to track in your workouts and routines.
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

            <div className="flex items-center space-x-2 pt-1">
              <Checkbox
                id="ex-machine"
                checked={isMachine}
                onCheckedChange={(checked) => setIsMachine(Boolean(checked))}
              />
              <label
                htmlFor="ex-machine"
                className="text-xs font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
              >
                Is this a gym machine with weight pins?
              </label>
            </div>

            {isMachine && (
              <div className="space-y-1.5 pl-6">
                <Label htmlFor="ex-machine-name">Machine Brand / Model</Label>
                <Input
                  id="ex-machine-name"
                  placeholder="e.g. Cybex Eagle Chest Press"
                  value={machineName}
                  onChange={(e) => setMachineName(e.target.value)}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="ex-notes">Notes (Optional)</Label>
              <Input
                id="ex-notes"
                placeholder="e.g. Seat height 4, 30° bench incline"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleSave}>
              Save Exercise
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
