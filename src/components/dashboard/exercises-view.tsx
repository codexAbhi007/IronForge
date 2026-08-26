"use client";

import { useState } from "react";
import {
  BookOpen,
  Cog,
  Dumbbell,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { EXERCISE_TYPE_OPTIONS } from "@/lib/constants";
import { createId } from "@/lib/utils";
import type { Exercise } from "@/lib/types";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NewExerciseDialog } from "./new-exercise-dialog";

const STARTER_EXERCISES = [
  {
    name: "Barbell Bench Press",
    cat: "category_chest",
    type: "weight_reps" as const,
    notes: "Flat bench, grip slightly wider than shoulder width",
  },
  {
    name: "Incline Dumbbell Press",
    cat: "category_chest",
    type: "weight_reps" as const,
    notes: "30 degree incline",
  },
  {
    name: "Barbell Back Squat",
    cat: "category_legs",
    type: "weight_reps" as const,
    notes: "High bar or low bar, hit parallel",
  },
  {
    name: "Romanian Deadlift",
    cat: "category_legs",
    type: "weight_reps" as const,
    notes: "Hinge at hips, slight knee bend",
  },
  {
    name: "Pull-up",
    cat: "category_back",
    type: "weight_reps" as const,
    notes: "Full range of motion, pronated grip",
  },
  {
    name: "Barbell Bent-Over Row",
    cat: "category_back",
    type: "weight_reps" as const,
    notes: "Torso at 45 degrees, pull to lower ribcage",
  },
  {
    name: "Overhead Barbell Press",
    cat: "category_shoulders",
    type: "weight_reps" as const,
    notes: "Standing strict overhead press",
  },
  {
    name: "Dumbbell Lateral Raise",
    cat: "category_shoulders",
    type: "weight_reps" as const,
    notes: "Lead with elbows, slight forward lean",
  },
  {
    name: "Dumbbell Bicep Curl",
    cat: "category_biceps",
    type: "weight_reps" as const,
    notes: "Supinate at top of movement",
  },
  {
    name: "Tricep Rope Pushdown",
    cat: "category_triceps",
    type: "weight_reps" as const,
    notes: "Flare ropes out at the bottom",
  },
  {
    name: "Leg Press",
    cat: "category_legs",
    type: "weight_reps" as const,
    notes: "45-degree sled, full depth",
    isMachine: true,
    machineName: "Plate-Loaded Leg Press",
  },
  {
    name: "Hanging Leg Raise",
    cat: "category_abs",
    type: "reps_only" as const,
    notes: "Control the eccentric, avoid swinging",
  },
];

export function ExercisesView() {
  const { data, replaceData } = useIronForge();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [search, setSearch] = useState("");

  const filteredExercises = data.exercises.filter((ex) => {
    const matchesCat =
      selectedCategory === "all" || ex.categoryId === selectedCategory;
    const matchesSearch =
      ex.name.toLowerCase().includes(search.toLowerCase()) ||
      ex.notes.toLowerCase().includes(search.toLowerCase()) ||
      (ex.machineName &&
        ex.machineName.toLowerCase().includes(search.toLowerCase()));

    return matchesCat && matchesSearch;
  });

  const handleDeleteExercise = (id: string) => {
    replaceData({
      ...data,
      exercises: data.exercises.filter((e) => e.id !== id),
    });
  };

  const handleSeedStarterExercises = () => {
    const now = new Date().toISOString();
    const newExercises: Exercise[] = STARTER_EXERCISES.map((item) => ({
      id: createId("ex"),
      name: item.name,
      categoryId: item.cat,
      notes: item.notes,
      type: item.type,
      isMachine: Boolean(item.isMachine),
      machineName: item.machineName || "",
      createdAt: now,
      updatedAt: now,
    }));

    replaceData({
      ...data,
      exercises: [...data.exercises, ...newExercises],
    });
  };

  const getCategoryName = (catId: string) => {
    return data.categories.find((c) => c.id === catId)?.name || "Other";
  };

  const getTypeLabel = (typeVal: string) => {
    return (
      EXERCISE_TYPE_OPTIONS.find((t) => t.value === typeVal)?.label || typeVal
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <BookOpen className="size-5 text-primary" />
            Exercise Library
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Browse movements, custom gym machines, and configure your exercise
            arsenal.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {data.exercises.length === 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleSeedStarterExercises}
              className="gap-1.5 text-xs font-medium"
            >
              <Sparkles className="size-3.5 text-primary" />
              Load Starter Library
            </Button>
          )}
          <NewExerciseDialog
            defaultCategoryId={
              selectedCategory !== "all" ? selectedCategory : undefined
            }
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        <Button
          variant={selectedCategory === "all" ? "default" : "outline"}
          size="xs"
          onClick={() => setSelectedCategory("all")}
          className="rounded-full text-xs font-medium"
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
              onClick={() => setSelectedCategory(cat.id)}
              className="rounded-full text-xs font-medium shrink-0"
            >
              {cat.name} {count > 0 ? `(${count})` : ""}
            </Button>
          );
        })}
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <Input
            placeholder="Search exercises, machines, or notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 text-xs h-8"
          />
        </div>
        <span className="text-xs text-muted-foreground">
          {filteredExercises.length}{" "}
          {filteredExercises.length === 1 ? "exercise" : "exercises"}
        </span>
      </div>

      {filteredExercises.length === 0 ? (
        <Card className="rounded-xl border bg-card p-10 text-center shadow-xs">
          <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto mb-3">
            <Dumbbell className="size-6" />
          </div>
          <h3 className="text-sm font-semibold">No Exercises Found</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-4">
            {search
              ? "No exercises match your search query."
              : "No exercises in this category yet. Add a custom exercise or load our starter library!"}
          </p>
          <div className="flex items-center justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSeedStarterExercises}
              className="gap-1.5 text-xs font-medium"
            >
              <Sparkles className="size-3.5 text-primary" />
              Load Starter Library
            </Button>
            <NewExerciseDialog
              defaultCategoryId={
                selectedCategory !== "all" ? selectedCategory : undefined
              }
            />
          </div>
        </Card>
      ) : (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredExercises.map((exercise) => (
            <Card
              key={exercise.id}
              className="rounded-xl border bg-card p-3.5 shadow-xs transition-all hover:border-foreground/20 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <h4 className="font-semibold text-xs text-foreground">
                      {exercise.name}
                    </h4>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge
                        variant="secondary"
                        className="text-[10px] py-0 px-1.5"
                      >
                        {getCategoryName(exercise.categoryId)}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground">
                        {getTypeLabel(exercise.type)}
                      </span>
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => handleDeleteExercise(exercise.id)}
                    className="text-destructive hover:bg-destructive/10 -mt-1 -mr-1"
                  >
                    <Trash2 className="size-3" />
                  </Button>
                </div>

                {exercise.isMachine && exercise.machineName && (
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground bg-muted/40 rounded px-2 py-1">
                    <Cog className="size-3 shrink-0" />
                    <span className="truncate">{exercise.machineName}</span>
                  </div>
                )}

                {exercise.notes && (
                  <p className="text-[11px] text-muted-foreground italic line-clamp-2">
                    &ldquo;{exercise.notes}&rdquo;
                  </p>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
