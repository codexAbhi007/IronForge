"use client";

import { useState } from "react";
import { CalendarDays, Dumbbell, Flame, Plus, Trash2 } from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { createId } from "@/lib/utils";
import type { Routine, RoutineDay } from "@/lib/types";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { NewWorkoutDialog } from "./new-workout-dialog";

export function RoutinesView() {
  const { data, replaceData } = useIronForge();
  const [openNewRoutine, setOpenNewRoutine] = useState(false);
  const [routineName, setRoutineName] = useState("");
  const [routineNotes, setRoutineNotes] = useState("");
  const [days, setDays] = useState<{ name: string; notes: string }[]>([
    { name: "Day A - Push", notes: "Chest, Shoulders, Triceps" },
    { name: "Day B - Pull", notes: "Back, Biceps, Rear Delts" },
    { name: "Day C - Legs", notes: "Quads, Hamstrings, Calves" },
  ]);

  const handleAddDay = () => {
    setDays((curr) => [
      ...curr,
      { name: `Day ${String.fromCharCode(65 + curr.length)}`, notes: "" },
    ]);
  };

  const handleRemoveDay = (index: number) => {
    setDays((curr) => curr.filter((_, i) => i !== index));
  };

  const handleSaveRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!routineName.trim()) return;

    const now = new Date().toISOString();
    const formattedDays: RoutineDay[] = days.map((d, idx) => ({
      id: createId("rday"),
      name: d.name.trim() || `Day ${idx + 1}`,
      notes: d.notes.trim(),
      order: idx + 1,
      exercises: [],
    }));

    const newRoutine: Routine = {
      id: createId("routine"),
      name: routineName.trim(),
      notes: routineNotes.trim(),
      days: formattedDays,
      createdAt: now,
      updatedAt: now,
    };

    replaceData({
      ...data,
      routines: [...data.routines, newRoutine],
    });

    setRoutineName("");
    setRoutineNotes("");
    setOpenNewRoutine(false);
  };

  const handleDeleteRoutine = (id: string) => {
    replaceData({
      ...data,
      routines: data.routines.filter((r) => r.id !== id),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <CalendarDays className="size-5 text-primary" />
            Routine Splits & Templates
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Organize workouts into structured weekly splits and routine days.
          </p>
        </div>

        <Dialog open={openNewRoutine} onOpenChange={setOpenNewRoutine}>
          <DialogTrigger
            render={
              <Button size="sm" className="gap-1.5">
                <Plus className="size-3.5" />
                Create New Split
              </Button>
            }
          />
          <DialogContent className="sm:max-w-md">
            <form onSubmit={handleSaveRoutine} className="space-y-4">
              <DialogHeader>
                <DialogTitle>Create Routine Split</DialogTitle>
                <DialogDescription>
                  Define a multi-day workout split (e.g. Push/Pull/Legs,
                  Upper/Lower).
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="r-name">Routine Name</Label>
                  <Input
                    id="r-name"
                    placeholder="e.g. 3-Day Push / Pull / Legs"
                    value={routineName}
                    onChange={(e) => setRoutineName(e.target.value)}
                    autoFocus
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="r-notes">Description / Goal (Optional)</Label>
                  <Input
                    id="r-notes"
                    placeholder="e.g. Hypertrophy focus with 48h recovery between lifts"
                    value={routineNotes}
                    onChange={(e) => setRoutineNotes(e.target.value)}
                  />
                </div>

                <div className="space-y-2 pt-2 border-t">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">
                      Routine Days ({days.length})
                    </Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={handleAddDay}
                      className="text-xs text-primary"
                    >
                      + Add Day
                    </Button>
                  </div>

                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {days.map((d, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <Input
                          placeholder="Day Title"
                          value={d.name}
                          onChange={(e) =>
                            setDays((curr) =>
                              curr.map((item, i) =>
                                i === idx
                                  ? { ...item, name: e.target.value }
                                  : item,
                              ),
                            )
                          }
                          className="text-xs h-7 flex-1"
                        />
                        <Input
                          placeholder="Focus areas"
                          value={d.notes}
                          onChange={(e) =>
                            setDays((curr) =>
                              curr.map((item, i) =>
                                i === idx
                                  ? { ...item, notes: e.target.value }
                                  : item,
                              ),
                            )
                          }
                          className="text-xs h-7 flex-1"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          disabled={days.length <= 1}
                          onClick={() => handleRemoveDay(idx)}
                        >
                          <Trash2 className="size-3 text-muted-foreground" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpenNewRoutine(false)}
                >
                  Cancel
                </Button>
                <Button type="submit">Save Split</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {data.routines.length === 0 ? (
        <Card className="rounded-xl border bg-card p-10 text-center shadow-xs">
          <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto mb-3">
            <Flame className="size-6" />
          </div>
          <h3 className="text-sm font-semibold">
            No Routine Splits Configured
          </h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-4">
            Create structured routines for your weekly workouts to stay
            organized and disciplined.
          </p>
          <Button
            size="sm"
            onClick={() => setOpenNewRoutine(true)}
            className="gap-1.5"
          >
            <Plus className="size-3.5" />
            Create Your First Split
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.routines.map((routine) => (
            <Card
              key={routine.id}
              className="rounded-xl border bg-card shadow-xs transition-all hover:border-foreground/20 flex flex-col justify-between"
            >
              <CardHeader className="border-b pb-3">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-sm font-bold">
                      {routine.name}
                    </CardTitle>
                    {routine.notes && (
                      <CardDescription className="text-xs mt-1">
                        {routine.notes}
                      </CardDescription>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => handleDeleteRoutine(routine.id)}
                    className="text-destructive hover:bg-destructive/10 -mr-1"
                  >
                    <Trash2 className="size-3" />
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="pt-3.5 flex-1 space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Days in Split ({routine.days.length})
                </p>

                <div className="space-y-1.5">
                  {routine.days.map((day) => (
                    <div
                      key={day.id}
                      className="flex items-center justify-between rounded-lg border bg-muted/20 px-2.5 py-1.5 text-xs"
                    >
                      <div>
                        <span className="font-medium text-foreground">
                          {day.name}
                        </span>
                        {day.notes && (
                          <span className="text-[11px] text-muted-foreground block">
                            {day.notes}
                          </span>
                        )}
                      </div>

                      <NewWorkoutDialog
                        defaultWorkoutName={`${routine.name} - ${day.name}`}
                        initialRoutineId={routine.id}
                        initialRoutineDayId={day.id}
                        trigger={
                          <Button
                            size="xs"
                            variant="outline"
                            className="gap-1 text-[11px]"
                          >
                            <Dumbbell className="size-2.5" />
                            Start
                          </Button>
                        }
                      />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
