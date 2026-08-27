"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  BookOpen,
  ChevronDown,
  Cog,
  Dumbbell,
  Edit2,
  Layers,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { STARTER_EXERCISES } from "@/lib/starter-exercises";
import { EXERCISE_TYPE_OPTIONS } from "@/lib/constants";
import type { Exercise } from "@/lib/types";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { NewExerciseDialog } from "./new-exercise-dialog";

const PAGE_SIZE = 50;

export function ExercisesView() {
  const { data, replaceData } = useIronForge();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedEquipment, setSelectedEquipment] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(
    null,
  );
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

  // Single delete handler
  const handleConfirmDelete = () => {
    if (!exerciseToDelete) return;
    const targetId = exerciseToDelete.id;

    replaceData({
      ...data,
      exercises: data.exercises.filter((item) => item.id !== targetId),
    });

    if (selectedExercise?.id === targetId) setSelectedExercise(null);
    setExerciseToDelete(null);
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

  const activeTypeLabel = selectedExercise
    ? EXERCISE_TYPE_OPTIONS.find((t) => t.value === selectedExercise.type)
        ?.label || selectedExercise.type
    : "";

  return (
    <div className="w-full max-w-7xl mx-auto space-y-4">
      {/* 2-Column Split View (Hevy Layout) */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* LEFT / MAIN COLUMN: Selected Exercise Details or Placeholder */}
        <div className="flex-1 w-full min-w-0 space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Dumbbell className="size-5 text-primary" />
              Exercise
            </h1>

            {selectedExercise && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => setSelectedExercise(null)}
                className="text-xs text-muted-foreground gap-1"
              >
                <X className="size-3.5" />
                Clear Selection
              </Button>
            )}
          </div>

          {selectedExercise ? (
            /* Selected Exercise Details Card */
            <Card className="rounded-2xl border bg-card shadow-xs overflow-hidden">
              <CardHeader className="border-b bg-muted/10 p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        variant="secondary"
                        className="text-xs font-semibold"
                      >
                        {getCategoryName(selectedExercise.categoryId)}
                      </Badge>
                      {selectedExercise.level && (
                        <Badge variant="outline" className="capitalize text-xs">
                          {selectedExercise.level}
                        </Badge>
                      )}
                      {selectedExercise.force && (
                        <Badge variant="outline" className="capitalize text-xs">
                          {selectedExercise.force}
                        </Badge>
                      )}
                      {selectedExercise.mechanic && (
                        <Badge variant="outline" className="capitalize text-xs">
                          {selectedExercise.mechanic}
                        </Badge>
                      )}
                      {selectedExercise.isMachine &&
                        selectedExercise.machineName && (
                          <Badge
                            variant="outline"
                            className="text-xs text-primary border-primary/30 font-mono flex items-center gap-1"
                          >
                            <Cog className="size-3" />
                            {selectedExercise.machineName}
                          </Badge>
                        )}
                    </div>

                    <CardTitle className="text-xl sm:text-2xl font-bold text-foreground">
                      {selectedExercise.name}
                    </CardTitle>

                    <p className="text-xs text-muted-foreground">
                      Tracking format:{" "}
                      <span className="font-semibold text-foreground">
                        {activeTypeLabel}
                      </span>
                    </p>
                  </div>

                  {/* Actions: Edit & Delete */}
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingExercise(selectedExercise)}
                      className="gap-1.5 text-xs font-medium"
                    >
                      <Edit2 className="size-3.5" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setExerciseToDelete(selectedExercise)}
                      className="text-destructive hover:bg-destructive/10 border-destructive/30 gap-1.5 text-xs font-medium"
                    >
                      <Trash2 className="size-3.5" />
                      Delete
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-4 sm:p-5 space-y-5">
                {/* Images Section */}
                {selectedExercise.images &&
                  selectedExercise.images.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-muted/20 p-3 rounded-xl border">
                      {selectedExercise.images.map((imgSrc, idx) => (
                        <div
                          key={idx}
                          className="relative aspect-4/3 rounded-lg overflow-hidden border bg-background flex items-center justify-center group"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={imgSrc}
                            alt={`${selectedExercise.name} step ${idx + 1}`}
                            className="object-contain w-full h-full p-2 transition-transform duration-200 group-hover:scale-105"
                            loading="lazy"
                          />
                          <span className="absolute bottom-2 left-2 text-[10px] font-semibold bg-background/90 backdrop-blur px-2 py-0.5 rounded border text-muted-foreground">
                            {idx === 0
                              ? "1. Start Position"
                              : "2. Peak Contraction"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                {/* Metadata Badges & Chips */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  {selectedExercise.equipment && (
                    <div className="flex items-center gap-2.5 p-2.5 rounded-lg border bg-card">
                      <Wrench className="size-4 text-primary shrink-0" />
                      <div className="truncate">
                        <p className="text-[10px] text-muted-foreground">
                          Equipment
                        </p>
                        <p className="font-semibold capitalize truncate">
                          {selectedExercise.equipment}
                        </p>
                      </div>
                    </div>
                  )}

                  {selectedExercise.primaryMuscles &&
                    selectedExercise.primaryMuscles.length > 0 && (
                      <div className="flex items-center gap-2.5 p-2.5 rounded-lg border bg-card">
                        <Activity className="size-4 text-primary shrink-0" />
                        <div className="truncate">
                          <p className="text-[10px] text-muted-foreground">
                            Primary Muscle
                          </p>
                          <p className="font-semibold capitalize truncate">
                            {selectedExercise.primaryMuscles.join(", ")}
                          </p>
                        </div>
                      </div>
                    )}

                  {selectedExercise.secondaryMuscles &&
                    selectedExercise.secondaryMuscles.length > 0 && (
                      <div className="flex items-center gap-2.5 p-2.5 rounded-lg border bg-card">
                        <Layers className="size-4 text-primary shrink-0" />
                        <div className="truncate">
                          <p className="text-[10px] text-muted-foreground">
                            Secondary Muscles
                          </p>
                          <p className="font-semibold capitalize truncate">
                            {selectedExercise.secondaryMuscles.join(", ")}
                          </p>
                        </div>
                      </div>
                    )}
                </div>

                {/* Step by Step Execution Instructions */}
                {selectedExercise.instructions &&
                  selectedExercise.instructions.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <BookOpen className="size-3.5 text-primary" />
                        Execution Instructions
                      </h4>
                      <div className="space-y-2 bg-muted/15 rounded-xl border p-3.5">
                        {selectedExercise.instructions.map((step, idx) => (
                          <div
                            key={idx}
                            className="flex items-start gap-2.5 text-xs"
                          >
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
                {selectedExercise.notes && (
                  <div className="space-y-1">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Notes
                    </h4>
                    <p className="text-xs text-foreground bg-muted/30 p-3 rounded-lg border italic">
                      &ldquo;{selectedExercise.notes}&rdquo;
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            /* Blank Placeholder State (Hevy Style) */
            <div className="rounded-2xl border border-dashed bg-card/40 p-12 min-h-[460px] flex flex-col items-center justify-center text-center shadow-xs">
              <div className="flex size-16 items-center justify-center rounded-full bg-muted/30 text-muted-foreground/60 mb-4">
                <Dumbbell className="size-8 stroke-[1.5]" />
              </div>
              <h3 className="text-base font-bold text-foreground">
                Select Exercise
              </h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                Click on an exercise in the library on the right to view its
                motion guides, instructions, and equipment details.
              </p>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Library Panel (Search, Filters, & Scrollable List) */}
        <div className="w-full lg:w-[380px] xl:w-[420px] shrink-0 space-y-3">
          {/* Header with Library Title & Custom Exercise Button */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold tracking-tight text-foreground">
                Library
              </h2>
              <span className="text-xs text-muted-foreground font-mono">
                ({data.exercises.length})
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {missingStarters.length > 0 && (
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={handleSyncAllStarterExercises}
                  title={`Restore ${missingStarters.length} missing starter exercises`}
                  className="text-[11px] text-primary gap-1 px-1.5"
                >
                  <RotateCcw className="size-3" />
                  Restore
                </Button>
              )}

              <NewExerciseDialog
                defaultCategoryId={
                  selectedCategory !== "all" ? selectedCategory : undefined
                }
              />
            </div>
          </div>

          {/* Filter Dropdowns */}
          <div className="space-y-2">
            {/* Equipment Select */}
            <div className="space-y-1">
              <select
                value={selectedEquipment}
                onChange={(e) => {
                  setSelectedEquipment(e.target.value);
                  setPage(1);
                }}
                className="w-full h-8 rounded-lg border border-input bg-card px-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring font-medium"
              >
                <option value="all">All Equipment</option>
                {equipmentOptions.map((eq) => (
                  <option key={eq} value={eq}>
                    {eq.charAt(0).toUpperCase() + eq.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            {/* Muscle / Category Select */}
            <div className="space-y-1">
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setPage(1);
                }}
                className="w-full h-8 rounded-lg border border-input bg-card px-2.5 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring font-medium"
              >
                <option value="all">
                  All Muscles & Categories ({data.exercises.length})
                </option>
                {data.categories.map((cat) => {
                  const count = data.exercises.filter(
                    (e) => e.categoryId === cat.id,
                  ).length;
                  return (
                    <option key={cat.id} value={cat.id}>
                      {cat.name} ({count})
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <Input
                placeholder="Search Exercises"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                className="pl-8 pr-7 text-xs h-8 bg-card"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* List Header */}
          <div className="flex items-center justify-between text-xs text-muted-foreground px-1 pt-1 font-medium">
            <span>All Exercises</span>
            <span className="font-mono text-[11px]">
              {filteredExercises.length} found
            </span>
          </div>

          {/* Scrollable Exercise Items List */}
          <div className="rounded-xl border bg-card overflow-hidden">
            <div className="max-h-[calc(100vh-290px)] min-h-[380px] overflow-y-auto divide-y divide-border/60">
              {filteredExercises.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground space-y-2">
                  <Dumbbell className="size-6 mx-auto opacity-40" />
                  <p>No exercises match your search and filter criteria.</p>
                </div>
              ) : (
                paginatedExercises.map((exercise) => {
                  const hasImages =
                    exercise.images && exercise.images.length > 0;
                  const thumbnail = hasImages ? exercise.images![0] : null;
                  const isSelected = selectedExercise?.id === exercise.id;
                  const primaryMuscle =
                    exercise.primaryMuscles &&
                    exercise.primaryMuscles.length > 0
                      ? exercise.primaryMuscles.join(", ")
                      : getCategoryName(exercise.categoryId);

                  return (
                    <div
                      key={exercise.id}
                      onClick={() => setSelectedExercise(exercise)}
                      className={`p-2.5 flex items-center gap-3 cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-primary/10 border-l-2 border-l-primary"
                          : "hover:bg-muted/40"
                      }`}
                    >
                      {/* Circular Avatar / Thumbnail */}
                      <div className="relative size-10 shrink-0 rounded-full border bg-muted/30 overflow-hidden flex items-center justify-center p-0.5">
                        {thumbnail ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumbnail}
                            alt={exercise.name}
                            className="object-contain w-full h-full"
                            loading="lazy"
                          />
                        ) : (
                          <Dumbbell className="size-4 text-muted-foreground/60" />
                        )}
                      </div>

                      {/* Exercise Name & Primary Muscle */}
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-xs font-semibold truncate ${
                            isSelected ? "text-primary" : "text-foreground"
                          }`}
                        >
                          {exercise.name}
                        </p>
                        <p className="text-[11px] text-muted-foreground capitalize truncate">
                          {primaryMuscle}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Load More Pagination */}
              {paginatedExercises.length < filteredExercises.length && (
                <div className="p-2 text-center border-t bg-muted/10">
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={() => setPage((p) => p + 1)}
                    className="w-full gap-1 text-[11px] text-muted-foreground"
                  >
                    <span>
                      Load More (
                      {filteredExercises.length - paginatedExercises.length}{" "}
                      remaining)
                    </span>
                    <ChevronDown className="size-3" />
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Exercise Dialog */}
      <NewExerciseDialog
        exerciseToEdit={editingExercise}
        open={Boolean(editingExercise)}
        onOpenChange={(open) => {
          if (!open) setEditingExercise(null);
        }}
        onExerciseSaved={(updated) => {
          if (selectedExercise?.id === updated.id) {
            setSelectedExercise(updated);
          }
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
    </div>
  );
}
