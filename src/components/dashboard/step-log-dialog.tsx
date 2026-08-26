"use client";

import { useEffect, useState } from "react";
import { Flame, Footprints, MapPin, Timer } from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { createId, todayKey } from "@/lib/utils";
import type { DailyStepEntry } from "@/lib/types";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface StepLogDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entryToEdit?: DailyStepEntry | null;
  defaultDate?: string;
}

export function StepLogDialog({
  open,
  onOpenChange,
  entryToEdit,
  defaultDate,
}: StepLogDialogProps) {
  const { data, replaceData } = useIronForge();

  const [date, setDate] = useState<string>(defaultDate || todayKey());
  const [steps, setSteps] = useState<string>("");
  const [distanceKm, setDistanceKm] = useState<string>("");
  const [caloriesBurned, setCaloriesBurned] = useState<string>("");
  const [activeMinutes, setActiveMinutes] = useState<string>("");
  const [notes, setNotes] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (open) {
      if (entryToEdit) {
        setDate(entryToEdit.date);
        setSteps(String(entryToEdit.steps));
        setDistanceKm(
          entryToEdit.distanceKm ? String(entryToEdit.distanceKm) : "",
        );
        setCaloriesBurned(
          entryToEdit.caloriesBurned ? String(entryToEdit.caloriesBurned) : "",
        );
        setActiveMinutes(
          entryToEdit.activeMinutes ? String(entryToEdit.activeMinutes) : "",
        );
        setNotes(entryToEdit.notes || "");
      } else {
        const targetDate = defaultDate || todayKey();
        setDate(targetDate);
        // Check if there is already an entry for this date
        const existing = data.stepLogs?.find((s) => s.date === targetDate);
        if (existing) {
          setSteps(String(existing.steps));
          setDistanceKm(existing.distanceKm ? String(existing.distanceKm) : "");
          setCaloriesBurned(
            existing.caloriesBurned ? String(existing.caloriesBurned) : "",
          );
          setActiveMinutes(
            existing.activeMinutes ? String(existing.activeMinutes) : "",
          );
          setNotes(existing.notes || "");
        } else {
          setSteps("");
          setDistanceKm("");
          setCaloriesBurned("");
          setActiveMinutes("");
          setNotes("");
        }
      }
      setError(null);
    }
  }, [open, entryToEdit, defaultDate, data.stepLogs]);

  const handleStepsChange = (val: string) => {
    setSteps(val);
    const num = Number(val);
    if (!isNaN(num) && num > 0) {
      // Auto estimate distance (~0.78m per step)
      setDistanceKm((Math.round(num * 0.00078 * 100) / 100).toFixed(2));
      // Auto estimate calories (~0.04 kcal per step)
      setCaloriesBurned(String(Math.round(num * 0.04)));
      // Auto estimate active minutes (~100 steps per min)
      setActiveMinutes(String(Math.round(num / 100)));
    }
  };

  const handleAddPreset = (increment: number) => {
    const current = Number(steps) || 0;
    handleStepsChange(String(current + increment));
  };

  const handleSave = () => {
    const numSteps = Number(steps);
    if (isNaN(numSteps) || numSteps <= 0) {
      setError("Please enter a valid step count (greater than 0).");
      return;
    }

    const currentLogs = [...(data.stepLogs || [])];
    const existingIndex = currentLogs.findIndex(
      (s) => (entryToEdit && s.id === entryToEdit.id) || s.date === date,
    );

    const updatedEntry: DailyStepEntry = {
      id:
        existingIndex >= 0
          ? currentLogs[existingIndex].id
          : entryToEdit?.id || createId("step"),
      date,
      steps: Math.round(numSteps),
      distanceKm: distanceKm ? Number(distanceKm) : null,
      caloriesBurned: caloriesBurned ? Number(caloriesBurned) : null,
      activeMinutes: activeMinutes ? Number(activeMinutes) : null,
      notes: notes.trim() || null,
    };

    if (existingIndex >= 0) {
      currentLogs[existingIndex] = updatedEntry;
    } else {
      currentLogs.push(updatedEntry);
    }

    currentLogs.sort((a, b) => b.date.localeCompare(a.date));

    replaceData({
      ...data,
      stepLogs: currentLogs,
    });

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-w-[95vw] p-5">
        <DialogHeader className="border-b pb-3">
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Footprints className="size-5 text-primary" />
            {entryToEdit ? "Edit Daily Steps" : "Log Daily Steps & Activity"}
          </DialogTitle>
          <DialogDescription className="text-xs">
            Record your daily step count to track active recovery and daily
            movement.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {error && (
            <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-xs font-semibold">
              {error}
            </div>
          )}

          {/* Date & Step Input */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="step-date" className="text-xs font-medium">
                Date
              </Label>
              <Input
                id="step-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-9 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <Label
                htmlFor="step-count"
                className="text-xs font-bold text-foreground"
              >
                Steps Count
              </Label>
              <Input
                id="step-count"
                type="number"
                placeholder="e.g. 10000"
                value={steps}
                onChange={(e) => handleStepsChange(e.target.value)}
                className="h-9 text-xs font-mono font-bold"
                autoFocus
              />
            </div>
          </div>

          {/* Quick Increment Buttons */}
          <div className="space-y-1.5">
            <span className="text-[11px] text-muted-foreground font-medium">
              Quick Add Presets:
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => handleAddPreset(1000)}
                className="text-[11px] font-mono"
              >
                +1,000
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => handleAddPreset(2500)}
                className="text-[11px] font-mono"
              >
                +2,500
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => handleAddPreset(5000)}
                className="text-[11px] font-mono"
              >
                +5,000
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                onClick={() => handleAddPreset(10000)}
                className="text-[11px] font-mono"
              >
                +10,000
              </Button>
            </div>
          </div>

          {/* Estimated Metrics: Distance, Calories, Active Minutes */}
          <div className="grid grid-cols-3 gap-2.5 p-3 rounded-xl border bg-muted/15 text-xs">
            <div className="space-y-1">
              <Label
                htmlFor="step-dist"
                className="text-[10px] text-muted-foreground flex items-center gap-1"
              >
                <MapPin className="size-3 text-blue-500" />
                Distance (km)
              </Label>
              <Input
                id="step-dist"
                type="number"
                step="0.01"
                placeholder="7.8"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className="h-7 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <Label
                htmlFor="step-cals"
                className="text-[10px] text-muted-foreground flex items-center gap-1"
              >
                <Flame className="size-3 text-amber-500" />
                Active (kcal)
              </Label>
              <Input
                id="step-cals"
                type="number"
                placeholder="400"
                value={caloriesBurned}
                onChange={(e) => setCaloriesBurned(e.target.value)}
                className="h-7 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <Label
                htmlFor="step-mins"
                className="text-[10px] text-muted-foreground flex items-center gap-1"
              >
                <Timer className="size-3 text-emerald-500" />
                Active (mins)
              </Label>
              <Input
                id="step-mins"
                type="number"
                placeholder="60"
                value={activeMinutes}
                onChange={(e) => setActiveMinutes(e.target.value)}
                className="h-7 text-xs font-mono"
              />
            </div>
          </div>

          {/* Optional Notes */}
          <div className="space-y-1">
            <Label htmlFor="step-notes" className="text-xs font-medium">
              Notes (Optional)
            </Label>
            <Input
              id="step-notes"
              placeholder="e.g. Evening walk, morning jog..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="h-8 text-xs"
            />
          </div>
        </div>

        <DialogFooter className="border-t pt-3 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={handleSave}
            className="gap-1.5 font-medium shadow-xs"
          >
            <Footprints className="size-3.5" />
            {entryToEdit ? "Update Steps" : "Save Daily Steps"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
