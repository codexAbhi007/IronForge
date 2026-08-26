"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  CheckSquare,
  ChevronDown,
  Cog,
  Dumbbell,
  Edit2,
  RotateCcw,
  Search,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { STARTER_EXERCISES } from "@/lib/starter-exercises";
import type { Exercise } from "@/lib/types";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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

  // Multi-select state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBatchDeleteAlert, setShowBatchDeleteAlert] = useState(false);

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

  // Multi-select handlers
  const handleToggleSelect = (id: string, e?: React.MouseEvent | boolean) => {
    if (e && typeof e === "object" && "stopPropagation" in e) {
      e.stopPropagation();
    }
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAllVisible = () => {
    const allVisibleSelected = paginatedExercises.every((ex) =>
      selectedIds.has(ex.id),
    );

    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        paginatedExercises.forEach((ex) => next.delete(ex.id));
      } else {
        paginatedExercises.forEach((ex) => next.add(ex.id));
      }
      return next;
    });
  };

  const handleSelectAllMatching = () => {
    const allMatching = new Set(filteredExercises.map((e) => e.id));
    setSelectedIds(allMatching);
  };

  const handleDeselectAll = () => {
    setSelectedIds(new Set());
  };

  // Single delete
  const handleConfirmDelete = () => {
    if (!exerciseToDelete) return;
    const targetId = exerciseToDelete.id;

    replaceData({
      ...data,
      exercises: data.exercises.filter((item) => item.id !== targetId),
    });

    if (previewExercise?.id === targetId) setPreviewExercise(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(targetId);
      return next;
    });
    setExerciseToDelete(null);
  };

  // Batch delete
  const handleConfirmBatchDelete = () => {
    if (selectedIds.size === 0) return;

    replaceData({
      ...data,
      exercises: data.exercises.filter((item) => !selectedIds.has(item.id)),
    });

    if (previewExercise && selectedIds.has(previewExercise.id)) {
      setPreviewExercise(null);
    }
    setSelectedIds(new Set());
    setShowBatchDeleteAlert(false);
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

  const allVisibleSelected =
    paginatedExercises.length > 0 &&
    paginatedExercises.every((ex) => selectedIds.has(ex.id));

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
            Browse {data.exercises.length} movements with dual illustration
            guides, muscle targeting, and multi-select deletion.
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

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <Input
            placeholder="Search exercises, muscles, equipment..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-8 text-xs h-8"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Equipment Dropdown */}
          <select
            value={selectedEquipment}
            onChange={(e) => {
              setSelectedEquipment(e.target.value);
              setPage(1);
            }}
            className="h-8 rounded-lg border border-input bg-card px-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="all">All Equipment</option>
            {equipmentOptions.map((eq) => (
              <option key={eq} value={eq}>
                {eq.charAt(0).toUpperCase() + eq.slice(1)}
              </option>
            ))}
          </select>

          {/* Select All Visible Toggle */}
          {filteredExercises.length > 0 && (
            <Button
              type="button"
              variant={allVisibleSelected ? "secondary" : "outline"}
              size="xs"
              onClick={handleSelectAllVisible}
              className="gap-1.5 text-xs h-8 px-2.5"
            >
              {allVisibleSelected ? (
                <CheckSquare className="size-3.5 text-primary" />
              ) : (
                <Square className="size-3.5 text-muted-foreground" />
              )}
              <span>
                {allVisibleSelected ? "Deselect Page" : "Select Page"}
              </span>
            </Button>
          )}
        </div>
      </div>

      {/* Category Pills (Horizontal Scroll without scrollbars) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        <button
          type="button"
          onClick={() => {
            setSelectedCategory("all");
            setPage(1);
          }}
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-all ${
            selectedCategory === "all"
              ? "bg-primary text-primary-foreground shadow-2xs"
              : "bg-muted/40 text-muted-foreground hover:bg-muted/70 hover:text-foreground"
          }`}
        >
          All Categories ({data.exercises.length})
        </button>

        {data.categories.map((cat) => {
          const count = data.exercises.filter(
            (e) => e.categoryId === cat.id,
          ).length;
          const isSelected = selectedCategory === cat.id;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.id);
                setPage(1);
              }}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-all ${
                isSelected
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "bg-muted/40 text-muted-foreground hover:bg-muted/70 hover:text-foreground"
              }`}
            >
              {cat.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Multi-Select Floating Action Bar */}
      {selectedIds.size > 0 && (
        <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/40 bg-card/95 p-3 shadow-md backdrop-blur-md animate-in fade-in-0 slide-in-from-top-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge className="bg-primary text-primary-foreground text-xs font-bold px-2 py-0.5">
              {selectedIds.size} Selected
            </Badge>
            <span className="text-xs text-muted-foreground">
              of {filteredExercises.length} matching exercises
            </span>

            {selectedIds.size < filteredExercises.length && (
              <button
                type="button"
                onClick={handleSelectAllMatching}
                className="text-xs text-primary hover:underline font-semibold ml-1"
              >
                Select all {filteredExercises.length}
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={handleDeselectAll}
              className="gap-1 text-xs"
            >
              <X className="size-3.5" />
              Deselect All
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="xs"
              onClick={() => setShowBatchDeleteAlert(true)}
              className="gap-1.5 text-xs font-semibold shadow-xs"
            >
              <Trash2 className="size-3.5" />
              Delete Selected ({selectedIds.size})
            </Button>
          </div>
        </div>
      )}

      {/* Exercise Grid */}
      {filteredExercises.length === 0 ? (
        <Card className="rounded-xl border bg-card p-12 text-center shadow-xs">
          <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto mb-3">
            <Dumbbell className="size-6" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            No Exercises Found
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-4">
            {search
              ? "No exercises match your search and filter criteria."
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
                <RotateCcw className="size-3.5 text-primary" />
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
              const hasImages = exercise.images && exercise.images.length > 0;
              const thumbnail = hasImages ? exercise.images![0] : null;
              const isSelected = selectedIds.has(exercise.id);

              return (
                <Card
                  key={exercise.id}
                  onClick={() => setPreviewExercise(exercise)}
                  className={`rounded-xl border p-3 shadow-2xs transition-all cursor-pointer flex flex-col justify-between group overflow-hidden ${
                    isSelected
                      ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                      : "bg-card hover:border-primary/50 hover:shadow-xs"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {/* Multi-Select Checkbox */}
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                      className="flex items-center pt-0.5 shrink-0"
                    >
                      <Checkbox
                        checked={isSelected}
                        onCheckedChange={() => handleToggleSelect(exercise.id)}
                        aria-label={`Select ${exercise.name}`}
                        className="rounded"
                      />
                    </div>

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
                        <h4
                          className={`font-semibold text-xs truncate transition-colors ${
                            isSelected
                              ? "text-primary font-bold"
                              : "text-foreground group-hover:text-primary"
                          }`}
                        >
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

                      {exercise.machineName && (
                        <p className="text-[10px] text-primary font-medium truncate flex items-center gap-1">
                          <Cog className="size-2.5" />
                          {exercise.machineName}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Muscle tags preview */}
                  {exercise.primaryMuscles &&
                    exercise.primaryMuscles.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t flex items-center gap-1 flex-wrap">
                        {exercise.primaryMuscles.slice(0, 3).map((m) => (
                          <span
                            key={m}
                            className="text-[9px] text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded capitalize"
                          >
                            {m}
                          </span>
                        ))}
                        {exercise.primaryMuscles.length > 3 && (
                          <span className="text-[9px] text-muted-foreground">
                            +{exercise.primaryMuscles.length - 3} more
                          </span>
                        )}
                      </div>
                    )}
                </Card>
              );
            })}
          </div>

          {/* Load More Pagination */}
          {paginatedExercises.length < filteredExercises.length && (
            <div className="pt-4 flex justify-center">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => p + 1)}
                className="gap-2 text-xs font-medium"
              >
                <span>
                  Load More (
                  {filteredExercises.length - paginatedExercises.length}{" "}
                  remaining)
                </span>
                <ChevronDown className="size-3.5" />
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Details Preview Dialog */}
      <ExerciseDetailsDialog
        exercise={previewExercise}
        categoryName={
          previewExercise ? getCategoryName(previewExercise.categoryId) : ""
        }
        isOpen={Boolean(previewExercise)}
        onOpenChange={(open) => {
          if (!open) setPreviewExercise(null);
        }}
        onEdit={(ex) => setEditingExercise(ex)}
      />

      {/* Edit Exercise Dialog */}
      <NewExerciseDialog
        exerciseToEdit={editingExercise}
        open={Boolean(editingExercise)}
        onOpenChange={(open) => {
          if (!open) setEditingExercise(null);
        }}
      />

      {/* Single Delete Confirmation Alert Dialog */}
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
              Are you sure you want to delete &ldquo;{exerciseToDelete?.name}
              &rdquo;? You can restore starter exercises anytime.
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

      {/* Batch Delete Confirmation Alert Dialog */}
      <AlertDialog
        open={showBatchDeleteAlert}
        onOpenChange={setShowBatchDeleteAlert}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete {selectedIds.size} Selected Exercises
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete these {selectedIds.size} exercises
              from your library? Starter exercises can be restored anytime with
              the &ldquo;Restore Missing Exercises&rdquo; button.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmBatchDelete}>
              Delete {selectedIds.size} Exercises
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
