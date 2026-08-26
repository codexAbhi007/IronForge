"use client";

import { useState } from "react";
import {
  Activity,
  BookOpen,
  Edit2,
  Layers,
  Plus,
  Trash2,
  Wrench,
} from "lucide-react";
import type { Exercise } from "@/lib/types";
import { EXERCISE_TYPE_OPTIONS } from "@/lib/constants";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { NewExerciseDialog } from "./new-exercise-dialog";

interface ExerciseDetailsDialogProps {
  exercise: Exercise | null;
  categoryName: string;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit?: (exercise: Exercise) => void;
  onDelete?: (exerciseId: string) => void;
  onSelect?: (exerciseId: string) => void;
  selectButtonText?: string;
}

export function ExerciseDetailsDialog({
  exercise,
  categoryName,
  isOpen,
  onOpenChange,
  onEdit,
  onDelete,
  onSelect,
  selectButtonText = "+ Add to Routine",
}: ExerciseDetailsDialogProps) {
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  if (!exercise) return null;

  const images = exercise.images || [];
  const typeLabel =
    EXERCISE_TYPE_OPTIONS.find((t) => t.value === exercise.type)?.label ||
    exercise.type;

  const handleConfirmDelete = () => {
    onDelete?.(exercise.id);
    setIsDeleteDialogOpen(false);
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-2xl max-w-[95vw] max-h-[90vh] overflow-y-auto p-5">
          <DialogHeader className="border-b pb-3">
            <div className="flex items-center gap-2 flex-wrap pr-8">
              <Badge variant="secondary" className="text-xs font-semibold">
                {categoryName}
              </Badge>
              {exercise.level && (
                <Badge variant="outline" className="capitalize text-xs">
                  {exercise.level}
                </Badge>
              )}
              {exercise.force && (
                <Badge variant="outline" className="capitalize text-xs">
                  {exercise.force}
                </Badge>
              )}
              {exercise.mechanic && (
                <Badge variant="outline" className="capitalize text-xs">
                  {exercise.mechanic}
                </Badge>
              )}
            </div>

            <DialogTitle className="text-lg font-bold text-foreground mt-2">
              {exercise.name}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Tracking format: {typeLabel}
              {exercise.isMachine && exercise.machineName
                ? ` · ${exercise.machineName}`
                : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Images Section */}
            {images.length > 0 && (
              <div className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-muted/20 p-3 rounded-xl border">
                  {images.map((imgSrc, idx) => (
                    <div
                      key={idx}
                      className="relative aspect-4/3 rounded-lg overflow-hidden border bg-background flex items-center justify-center group"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={imgSrc}
                        alt={`${exercise.name} step ${idx + 1}`}
                        className="object-contain w-full h-full p-2 transition-transform duration-200 group-hover:scale-105"
                        loading="lazy"
                      />
                      <span className="absolute bottom-2 left-2 text-[10px] font-semibold bg-background/80 backdrop-blur px-2 py-0.5 rounded border text-muted-foreground">
                        {idx === 0
                          ? "1. Start Position"
                          : "2. Peak Contraction"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Exercise Metadata Chips */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              {exercise.equipment && (
                <div className="flex items-center gap-2 p-2 rounded-lg border bg-card">
                  <Wrench className="size-4 text-primary shrink-0" />
                  <div className="truncate">
                    <p className="text-[10px] text-muted-foreground">
                      Equipment
                    </p>
                    <p className="font-semibold capitalize truncate">
                      {exercise.equipment}
                    </p>
                  </div>
                </div>
              )}

              {exercise.primaryMuscles &&
                exercise.primaryMuscles.length > 0 && (
                  <div className="flex items-center gap-2 p-2 rounded-lg border bg-card">
                    <Activity className="size-4 text-primary shrink-0" />
                    <div className="truncate">
                      <p className="text-[10px] text-muted-foreground">
                        Primary Muscle
                      </p>
                      <p className="font-semibold capitalize truncate">
                        {exercise.primaryMuscles.join(", ")}
                      </p>
                    </div>
                  </div>
                )}

              {exercise.secondaryMuscles &&
                exercise.secondaryMuscles.length > 0 && (
                  <div className="flex items-center gap-2 p-2 rounded-lg border bg-card col-span-2 sm:col-span-1">
                    <Layers className="size-4 text-primary shrink-0" />
                    <div className="truncate">
                      <p className="text-[10px] text-muted-foreground">
                        Secondary Muscles
                      </p>
                      <p className="font-semibold capitalize truncate">
                        {exercise.secondaryMuscles.join(", ")}
                      </p>
                    </div>
                  </div>
                )}
            </div>

            {/* Step by Step Instructions */}
            {exercise.instructions && exercise.instructions.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <BookOpen className="size-3.5 text-primary" />
                  Execution Instructions
                </h4>
                <div className="space-y-2 bg-card rounded-xl border p-3.5">
                  {exercise.instructions.map((step, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 text-xs">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-[10px] font-bold mt-0.5">
                        {idx + 1}
                      </span>
                      <p className="text-foreground leading-relaxed flex-1">
                        {step}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* User Notes */}
            {exercise.notes &&
              (!exercise.instructions ||
                exercise.instructions.length === 0) && (
                <div className="space-y-1">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Notes
                  </h4>
                  <p className="text-xs text-foreground bg-muted/30 p-3 rounded-lg border italic">
                    &ldquo;{exercise.notes}&rdquo;
                  </p>
                </div>
              )}
          </div>

          <DialogFooter className="border-t pt-3 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5">
            {onDelete ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsDeleteDialogOpen(true)}
                className="text-destructive hover:bg-destructive/10 border-destructive/30 gap-1.5 text-xs font-medium justify-center"
              >
                <Trash2 className="size-3.5" />
                Delete Exercise
              </Button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2 justify-end flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
              >
                Close
              </Button>

              {onEdit && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsEditDialogOpen(true)}
                  className="gap-1.5 font-medium shadow-xs"
                >
                  <Edit2 className="size-3.5" />
                  Edit Exercise
                </Button>
              )}

              {onSelect && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => {
                    onSelect(exercise.id);
                    onOpenChange(false);
                  }}
                  className="gap-1.5 font-medium shadow-xs"
                >
                  <Plus className="size-3.5" />
                  {selectButtonText}
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Exercise Dialog */}
      <NewExerciseDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        exerciseToEdit={exercise}
        onExerciseSaved={(updated) => {
          onEdit?.(updated);
        }}
      />

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Exercise</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &ldquo;{exercise.name}&rdquo;? You
              can restore starter exercises anytime from the exercise library.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete}>
              Delete Exercise
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
