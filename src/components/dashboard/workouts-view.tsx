"use client";

import { useState } from "react";
import { Dumbbell, Search, Trash2 } from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { formatDate } from "@/lib/utils";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NewWorkoutDialog } from "./new-workout-dialog";
import { ActivityHeatmap } from "./activity-heatmap";

export function WorkoutsView() {
  const { data, replaceData } = useIronForge();
  const [search, setSearch] = useState("");
  const unit = data.profile?.unitSystem === "imperial" ? "lb" : "kg";

  const filteredWorkouts = (data.workouts || []).filter(
    (w) =>
      w.name.toLowerCase().includes(search.toLowerCase()) ||
      (w.notes && w.notes.toLowerCase().includes(search.toLowerCase())),
  );

  const handleDeleteWorkout = (id: string) => {
    replaceData({
      ...data,
      workouts: data.workouts.filter((w) => w.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Dumbbell className="size-5 text-primary" />
            Workout History & Log
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            View past training sessions, sets, volume, and notes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <NewWorkoutDialog />
        </div>
      </div>

      <ActivityHeatmap />

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <Input
            placeholder="Search workouts or notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 text-xs h-8"
          />
        </div>
        <span className="text-xs text-muted-foreground">
          {filteredWorkouts.length}{" "}
          {filteredWorkouts.length === 1 ? "workout" : "workouts"}
        </span>
      </div>

      {filteredWorkouts.length === 0 ? (
        <Card className="rounded-xl border bg-card p-10 text-center shadow-xs">
          <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto mb-3">
            <Dumbbell className="size-6" />
          </div>
          <h3 className="text-sm font-semibold">No workouts found</h3>
          <p className="text-xs text-muted-foreground max-w-xs mx-auto mt-1 mb-4">
            {search
              ? "No workouts match your search query."
              : "You haven't logged any workouts yet. Hit the iron and log your sets!"}
          </p>
          {!search && <NewWorkoutDialog />}
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredWorkouts.map((workout) => {
            const totalSets = workout.exercises.reduce(
              (acc, ex) => acc + ex.sets.length,
              0,
            );
            const totalVolume = workout.exercises.reduce((acc, ex) => {
              return (
                acc +
                ex.sets.reduce((sAcc, s) => {
                  return s.completed && s.weight && s.reps
                    ? sAcc + s.weight * s.reps
                    : sAcc;
                }, 0)
              );
            }, 0);

            return (
              <Card
                key={workout.id}
                className="rounded-xl border bg-card shadow-xs transition-all hover:border-foreground/20"
              >
                <CardHeader className="border-b pb-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-sm font-bold">
                          {workout.name}
                        </CardTitle>
                        <Badge variant="outline" className="text-[10px] py-0">
                          {formatDate(workout.date)}
                        </Badge>
                      </div>
                      {workout.notes && (
                        <p className="text-xs text-muted-foreground mt-1 italic">
                          &ldquo;{workout.notes}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right text-[11px] text-muted-foreground">
                        <span className="font-semibold text-foreground">
                          {totalVolume > 0
                            ? `${totalVolume.toLocaleString()} ${unit}`
                            : "—"}
                        </span>{" "}
                        volume · {totalSets} sets
                      </div>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => handleDeleteWorkout(workout.id)}
                        className="text-destructive hover:bg-destructive/10"
                        title="Delete Workout"
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-3.5 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {workout.exercises.map((ex, idx) => {
                      const exDetail = data.exercises.find(
                        (item) => item.id === ex.exerciseId,
                      );

                      return (
                        <div
                          key={ex.id || idx}
                          className="rounded-lg border bg-muted/20 p-2.5 space-y-2 text-xs"
                        >
                          <div className="flex items-center justify-between border-b pb-1">
                            <span className="font-medium text-foreground">
                              {exDetail?.name || "Exercise"}
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                              {ex.sets.length} sets
                            </span>
                          </div>

                          <div className="space-y-1 text-[11px]">
                            {ex.sets.map((s, sIdx) => {
                              const setLabel =
                                s.setType === "custom" && s.customSetName
                                  ? s.customSetName
                                  : s.setType;

                              const loadDisplay =
                                s.pin !== null && s.pin !== undefined
                                  ? `Pin #${s.pin}`
                                  : `${s.weight ?? 0} ${unit}`;

                              return (
                                <div
                                  key={s.id || sIdx}
                                  className="flex items-center justify-between text-muted-foreground"
                                >
                                  <span>
                                    Set {sIdx + 1} ({setLabel}):
                                  </span>
                                  <span className="font-mono font-medium text-foreground">
                                    {loadDisplay} × {s.reps ?? 0} reps
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
