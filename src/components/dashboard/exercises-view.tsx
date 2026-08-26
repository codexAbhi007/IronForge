"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  Cog,
  Dumbbell,
  Edit2,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { STARTER_EXERCISES } from "@/lib/starter-exercises";
import type { Exercise } from "@/lib/types";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import { ExerciseDetailsDialog } from "./exercise-details-dialog";
import { NewExerciseDialog } from "./new-exercise-dialog";

const PAGE_SIZE = 36;

export function ExercisesView() {
  const { data, replaceData } = useIronForge();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedEquipment, setSelectedEquipment] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [previewExercise, setPreviewExercise] = useState<Exercise | null>(null);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [exerciseToDelete, setExerciseToDelete] = useState<Exercise | null>(
    null,
  );

  // Extract unique equipment types
  const equipmentOptions = useMemo(() => {
    const set = new Set<string>();
    data.exercises.forEach((ex) => {
      if (ex.equipment) set.add(ex.equipment);
    });
    return Array.from(set).sort();
  }, [data.exercises]);

  // Compute missing starter exercises
  const currentNames = useMemo(() => {
    return new Set(data.exercises.map((e) => e.name.trim().toLowerCase()));
  }, [data.exercises]);

  const missingStarters = useMemo(() => {
    return STARTER_EXERCISES.filter(
      (s) => !currentNames.has(s.name.trim().toLowerCase()),
    );
  }, [currentNames]);

  const filteredExercises = useMemo(() => {
    const q = search.trim().toLowerCase();

    return data.exercises.filter((ex) => {
      const matchesCat =
        selectedCategory === "all" || ex.categoryId === selectedCategory;
      const matchesEquipment =
        selectedEquipment === "all" || ex.equipment === selectedEquipment;

      if (!matchesCat || !matchesEquipment) return false;
      if (!q) return true;

      return (
        ex.name.toLowerCase().includes(q) ||
        (ex.notes && ex.notes.toLowerCase().includes(q)) ||
        (ex.machineName && ex.machineName.toLowerCase().includes(q)) ||
        (ex.equipment && ex.equipment.toLowerCase().includes(q)) ||
        (ex.primaryMuscles &&
          ex.primaryMuscles.some((m) => m.toLowerCase().includes(q)))
      );
    });
  }, [data.exercises, selectedCategory, selectedEquipment, search]);

  const paginatedExercises = useMemo(() => {
    return filteredExercises.slice(0, page * PAGE_SIZE);
  }, [filteredExercises, page]);

  const handleConfirmDelete = () => {
    if (!exerciseToDelete) return;
    const targetId = exerciseToDelete.id;

    replaceData({
      ...data,
      exercises: data.exercises.filter((item) => item.id !== targetId),
    });

    if (previewExercise?.id === targetId) setPreviewExercise(null);
    setExerciseToDelete(null);
  };

  const handleEditExercise = (exercise: Exercise, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingExercise(exercise);
  };

  const handleSyncAllStarterExercises = () => {
    if (missingStarters.length === 0) return;

    replaceData({
      ...data,
      exercises: [...data.exercises, ...missingStarters],
    });
  };

  const getCategoryName = (catId: string) => {
    return data.categories.find((c) => c.id === catId)?.name || "Other";
  };

  return (
    <div className="space-y-6 w-full max-w-full overflow-hidden">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <BookOpen className="size-5 text-primary" />
            Exercise Library
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Browse 870+ movements with dual illustration guides, muscle
            targeting, and custom gym machines.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {missingStarters.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleSyncAllStarterExercises}
              className="gap-1.5 text-xs font-medium border-primary/30 text-primary hover:bg-primary/10 transition-colors"
            >
              <RotateCcw className="size-3.5" />
              Restore Missing ({missingStarters.length}) Exercises
            </Button>
          )}
          <NewExerciseDialog
            defaultCategoryId={
              selectedCategory !== "all" ? selectedCategory : undefined
            }
          />
        </div>
      </div>

      {/* Category Filter Pills without ugly scrollbar track */}
      <div className="w-full max-w-full overflow-hidden">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <Button
            variant={selectedCategory === "all" ? "default" : "outline"}
            size="xs"
            onClick={() => {
              setSelectedCategory("all");
              setPage(1);
            }}
            className="rounded-full text-xs font-medium shrink-0"
          >
            All ({data.exercises.length})
          </Button>
          {data.categories.map((cat) => {
            const count = data.exercises.filter(
              (e) => e.categoryId === cat.id,
            ).length;
            return (
              <Button
                key={cat.id}
                variant={selectedCategory === cat.id ? "default" : "outline"}
                size="xs"
                onClick={() => {
                  setSelectedCategory(cat.id);
                  setPage(1);
                }}
                className="rounded-full text-xs font-medium shrink-0"
              >
                {cat.name} {count > 0 ? `(${count})` : ""}
              </Button>
            );
          })}
        </div>
      </div>

      {/* Search & Equipment Filter */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <Input
            placeholder="Search 870+ exercises, equipment, muscles..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-8 text-xs h-8"
          />
        </div>

        <div className="flex items-center gap-2">
          {equipmentOptions.length > 0 && (
            <select
              value={selectedEquipment}
              onChange={(e) => {
                setSelectedEquipment(e.target.value);
                setPage(1);
              }}
              className="h-8 rounded-lg border bg-background px-2.5 text-xs text-foreground font-medium capitalize"
            >
              <option value="all">All Equipment</option>
              {equipmentOptions.map((eq) => (
                <option key={eq} value={eq}>
                  {eq}
                </option>
              ))}
            </select>
          )}

          <span className="text-xs text-muted-foreground whitespace-nowrap">
            Showing {filteredExercises.length}{" "}
            {filteredExercises.length === 1 ? "exercise" : "exercises"}
          </span>
        </div>
      </div>

      {/* Exercise Grid */}
      {filteredExercises.length === 0 ? (
        <Card className="rounded-xl border bg-card p-10 text-center shadow-xs">
          <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto mb-3">
            <Dumbbell className="size-6" />
          </div>
          <h3 className="text-sm font-semibold">No Exercises Found</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-4">
            {search
              ? "No exercises match your filter criteria."
              : "No exercises loaded in this category."}
          </p>
          <div className="flex items-center justify-center gap-2">
            {missingStarters.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleSyncAllStarterExercises}
                className="gap-1.5 text-xs font-medium"
              >
                <Sparkles className="size-3.5 text-primary" />
                Restore {missingStarters.length} Starter Exercises
              </Button>
            )}
            <NewExerciseDialog
              defaultCategoryId={
                selectedCategory !== "all" ? selectedCategory : undefined
              }
            />
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {paginatedExercises.map((exercise) => {
              const hasImages =
                exercise.images && exercise.images.length > 0;
              const thumbnail = hasImages ? exercise.images![0] : null;

              return (
                <Card
                  key={exercise.id}
                  onClick={() => setPreviewExercise(exercise)}
                  className="rounded-xl border bg-card p-3 shadow-2xs transition-all hover:border-primary/50 hover:shadow-xs cursor-pointer flex flex-col justify-between group overflow-hidden"
                >
                  <div className="flex items-start gap-3">
                    {/* Thumbnail Image */}
                    <div className="relative size-14 shrink-0 rounded-lg border bg-muted/20 overflow-hidden flex items-center justify-center">
                      {thumbnail ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={thumbnail}
                          alt={exercise.name}
                          className="object-contain w-full h-full p-1 transition-transform duration-200 group-hover:scale-110"
                          loading="lazy"
                        />
                      ) : (
                        <Dumbbell className="size-6 text-muted-foreground/50" />
                      )}
                      {hasImages && exercise.images!.length > 1 && (
                        <span className="absolute bottom-0.5 right-0.5 bg-background/90 text-[8px] font-bold px-1 rounded border text-muted-foreground">
                          2 frames
                        </span>
                      )}
                    </div>

                    {/* Exercise Info */}
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-1">
                        <h4 className="font-semibold text-xs text-foreground truncate group-hover:text-primary transition-colors">
                          {exercise.name}
                        </h4>

                        {/* Edit & Delete Action Buttons */}
                        <div className="flex items-center gap-0.5 -mt-1 -mr-1 shrink-0">
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={(e) => handleEditExercise(exercise, e)}
                            className="text-muted-foreground hover:text-foreground hover:bg-muted"
                            title="Edit Exercise"
                          >
                            <Edit2 className="size-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExerciseToDelete(exercise);
                            }}
                            className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            title="Delete Exercise"
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Badge
                          variant="secondary"
                          className="text-[9px] py-0 px-1.5 font-medium"
                        >
                          {getCategoryName(exercise.categoryId)}
                        </Badge>
                        {exercise.equipment && (
                          <span className="text-[10px] text-muted-foreground capitalize">
                            · {exercise.equipment}
                          </span>
                        )}
                        {exercise.level && (
                          <span className="text-[10px] text-muted-foreground capitalize">
                            · {exercise.level}
                          </span>
                        )}
                      </div>

                      {exercise.primaryMuscles &&
                        exercise.primaryMuscles.length > 0 && (
                          <p className="text-[10px] text-muted-foreground truncate capitalize">
                            🎯 {exercise.primaryMuscles.join(", ")}
                          </p>
                        )}
                    </div>
                  </div>

                  {exercise.isMachine && exercise.machineName && (
                    <div className="mt-2 flex items-center gap-1.5 text-[10px] text-muted-foreground bg-muted/40 rounded px-2 py-0.5">
                      <Cog className="size-2.5 shrink-0" />
                      <span className="truncate">{exercise.machineName}</span>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>

          {/* Load More Button */}
          {paginatedExercises.length < filteredExercises.length && (
            <div className="flex justify-center pt-2 pb-6">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => p + 1)}
                className="gap-2 text-xs font-medium px-6"
              >
                <ChevronDown className="size-3.5" />
                Show More Exercises ({filteredExercises.length -
                  paginatedExercises.length}{" "}
                remaining)
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Exercise Details Modal */}
      <ExerciseDetailsDialog
        exercise={previewExercise}
        categoryName={
          previewExercise ? getCategoryName(previewExercise.categoryId) : ""
        }
        isOpen={Boolean(previewExercise)}
        onOpenChange={(open) => {
          if (!open) setPreviewExercise(null);
        }}
        onDelete={(id) => {
          const ex = data.exercises.find((item) => item.id === id);
          if (ex) setExerciseToDelete(ex);
        }}
        onEdit={(updated) => {
          setPreviewExercise(updated);
        }}
      />

      {/* Inline Edit Exercise Dialog */}
      <NewExerciseDialog
        open={Boolean(editingExercise)}
        onOpenChange={(open) => {
          if (!open) setEditingExercise(null);
        }}
        exerciseToEdit={editingExercise}
        onExerciseSaved={(updated) => {
          if (previewExercise?.id === updated.id) {
            setPreviewExercise(updated);
          }
          setEditingExercise(null);
        }}
      />

      {/* Shadcn Delete Confirmation Alert Dialog */}
      <AlertDialog
        open={Boolean(exerciseToDelete)}
        onOpenChange={(open) => {
          if (!open) setExerciseToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Exercise</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &ldquo;
              {exerciseToDelete?.name}&rdquo;?
              {missingStarters.length >= 0 && (
                <span className="block mt-1 text-primary">
                  You can restore deleted starter exercises anytime with 1 click.
                </span>
              )}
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
    </div>
  );
}
