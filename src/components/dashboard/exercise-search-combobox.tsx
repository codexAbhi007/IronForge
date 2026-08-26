"use client";

import { useMemo, useState } from "react";
import { Cog, Dumbbell, Plus, Search, Wrench, X } from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import type { Exercise } from "@/lib/types";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ExerciseDetailsDialog } from "./exercise-details-dialog";
import { NewExerciseDialog } from "./new-exercise-dialog";

interface ExerciseSearchComboboxProps {
  onSelectExercise: (exerciseId: string) => void;
  trigger?: React.ReactNode;
  buttonSize?: "xs" | "sm" | "default";
  buttonVariant?: "default" | "outline" | "secondary" | "ghost";
  buttonText?: string;
  className?: string;
  excludeExerciseIds?: string[];
}

export function ExerciseSearchCombobox({
  onSelectExercise,
  trigger,
  buttonSize = "sm",
  buttonVariant = "outline",
  buttonText = "+ Add Exercise",
  className,
  excludeExerciseIds = [],
}: ExerciseSearchComboboxProps) {
  const { data } = useIronForge();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [previewExercise, setPreviewExercise] = useState<Exercise | null>(null);

  const excludedSet = useMemo(
    () => new Set(excludeExerciseIds),
    [excludeExerciseIds],
  );

  const filteredExercises = useMemo(() => {
    const q = search.trim().toLowerCase();

    return data.exercises.filter((ex) => {
      if (excludedSet.has(ex.id)) return false;

      const matchesCat =
        selectedCategory === "all" || ex.categoryId === selectedCategory;
      if (!matchesCat) return false;

      if (!q) return true;

      return (
        ex.name.toLowerCase().includes(q) ||
        (ex.equipment && ex.equipment.toLowerCase().includes(q)) ||
        (ex.machineName && ex.machineName.toLowerCase().includes(q)) ||
        (ex.primaryMuscles &&
          ex.primaryMuscles.some((m) => m.toLowerCase().includes(q)))
      );
    });
  }, [data.exercises, excludedSet, selectedCategory, search]);

  const getCategoryName = (catId: string) => {
    return data.categories.find((c) => c.id === catId)?.name || "Other";
  };

  const handleSelect = (exerciseId: string) => {
    onSelectExercise(exerciseId);
    setOpen(false);
    setSearch("");
  };

  const handleExerciseCreated = (newExercise: Exercise) => {
    setIsCreatingNew(false);
    handleSelect(newExercise.id);
  };

  return (
    <>
      {trigger ? (
        <div onClick={() => setOpen(true)} className="inline-block">
          {trigger}
        </div>
      ) : (
        <Button
          type="button"
          variant={buttonVariant}
          size={buttonSize}
          onClick={() => setOpen(true)}
          className={`gap-1.5 font-medium shadow-2xs ${className || ""}`}
        >
          <Search className="size-3.5" />
          <span>{buttonText}</span>
        </Button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-xl max-w-[95vw] p-0 overflow-hidden flex flex-col max-h-[85vh]">
          {/* Header */}
          <DialogHeader className="p-4 pb-3 border-b bg-muted/10">
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Dumbbell className="size-4 text-primary" />
              Select Exercise
            </DialogTitle>
            <DialogDescription className="text-xs">
              Search by movement name, muscle group, equipment, or gym machine.
            </DialogDescription>

            {/* Search Input Box */}
            <div className="relative mt-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                autoFocus
                placeholder="Type to search e.g. Bench Press, Lat Pulldown, Quads..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-8 h-9 text-xs"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            {/* Category Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pt-2 pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-all ${
                  selectedCategory === "all"
                    ? "bg-primary text-primary-foreground font-semibold"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                All ({data.exercises.length})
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
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-all ${
                      isSelected
                        ? "bg-primary text-primary-foreground font-semibold"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {cat.name} ({count})
                  </button>
                );
              })}
            </div>
          </DialogHeader>

          {/* Scrollable Results List */}
          <div className="flex-1 overflow-y-auto p-3 space-y-1.5 divide-y divide-border/40">
            {filteredExercises.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <Dumbbell className="size-8 mx-auto opacity-30 text-muted-foreground" />
                <p className="text-xs font-semibold text-foreground">
                  No exercises matching &ldquo;{search}&rdquo;
                </p>
                <p className="text-[11px] text-muted-foreground max-w-xs mx-auto">
                  Can&apos;t find what you&apos;re looking for? Create a custom
                  exercise to add it to your library.
                </p>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setIsCreatingNew(true)}
                  className="gap-1.5 text-xs font-medium"
                >
                  <Plus className="size-3.5" />
                  Create Custom Exercise
                </Button>
              </div>
            ) : (
              filteredExercises.slice(0, 100).map((ex) => {
                const thumbnail =
                  ex.images && ex.images.length > 0 ? ex.images[0] : null;

                return (
                  <div
                    key={ex.id}
                    onClick={() => setPreviewExercise(ex)}
                    className="w-full text-left p-2.5 rounded-lg hover:bg-muted/50 transition-colors flex items-center justify-between gap-3 group cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="size-11 shrink-0 rounded-md border bg-muted/20 overflow-hidden flex items-center justify-center">
                        {thumbnail ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumbnail}
                            alt={ex.name}
                            className="object-contain w-full h-full p-0.5"
                            loading="lazy"
                          />
                        ) : (
                          <Dumbbell className="size-4 text-muted-foreground/60" />
                        )}
                      </div>

                      <div className="space-y-0.5 min-w-0 flex-1">
                        <div className="font-semibold text-xs text-foreground truncate group-hover:text-primary transition-colors">
                          {ex.name}
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap text-[10px] text-muted-foreground">
                          <Badge
                            variant="secondary"
                            className="text-[9px] py-0 px-1 font-medium"
                          >
                            {getCategoryName(ex.categoryId)}
                          </Badge>
                          {ex.equipment && (
                            <span className="flex items-center gap-0.5 capitalize">
                              <Wrench className="size-2.5 text-muted-foreground" />
                              {ex.equipment}
                            </span>
                          )}
                          {ex.machineName && (
                            <span className="flex items-center gap-0.5 text-primary font-medium truncate">
                              <Cog className="size-2.5" />
                              {ex.machineName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0">
                      <Button
                        type="button"
                        size="icon-xs"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelect(ex.id);
                        }}
                        title="Add to Routine"
                        className="text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                      >
                        <Plus className="size-4" />
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer with Create Custom Button */}
          <div className="p-3 border-t bg-muted/20 flex items-center justify-between gap-2">
            <span className="text-[11px] text-muted-foreground">
              Showing {Math.min(filteredExercises.length, 100)} of{" "}
              {filteredExercises.length} exercises
            </span>

            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => setIsCreatingNew(true)}
              className="gap-1 text-xs"
            >
              <Plus className="size-3" />
              Create Custom Exercise
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Exercise Details Card Modal Preview */}
      <ExerciseDetailsDialog
        exercise={previewExercise}
        categoryName={
          previewExercise ? getCategoryName(previewExercise.categoryId) : ""
        }
        isOpen={Boolean(previewExercise)}
        onOpenChange={(openState) => {
          if (!openState) setPreviewExercise(null);
        }}
        onSelect={(exerciseId) => {
          handleSelect(exerciseId);
          setPreviewExercise(null);
        }}
        selectButtonText="+ Add to Routine"
      />

      {/* New Exercise Modal */}
      <NewExerciseDialog
        open={isCreatingNew}
        onOpenChange={setIsCreatingNew}
        onExerciseSaved={handleExerciseCreated}
        defaultCategoryId={
          selectedCategory !== "all" ? selectedCategory : undefined
        }
      />
    </>
  );
}
