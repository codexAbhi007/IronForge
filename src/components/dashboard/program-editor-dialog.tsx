"use client";

import { useEffect, useState } from "react";
import {
  Calendar,
  Copy,
  Dumbbell,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { todayKey } from "@/lib/utils";
import type { Program, ProgramWeek, Routine } from "@/lib/types";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ProgramEditorDialogProps {
  programToEdit: Program | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const FOCUS_PRESETS = [
  "Powerbuilding",
  "Hypertrophy",
  "Strength",
  "Recomposition",
  "Fat Loss",
  "Athletic Performance",
  "Deload & Recovery",
];

export function ProgramEditorDialog({
  programToEdit,
  open,
  onOpenChange,
}: ProgramEditorDialogProps) {
  const { data, replaceData } = useIronForge();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [durationWeeks, setDurationWeeks] = useState(8);
  const [focus, setFocus] = useState("Hypertrophy");
  const [startDate, setStartDate] = useState(todayKey());
  const [weeks, setWeeks] = useState<ProgramWeek[]>([]);
  const [selectedQuickFillRoutine, setSelectedQuickFillRoutine] = useState<string>("");

  useEffect(() => {
    if (programToEdit) {
      setName(programToEdit.name || "");
      setDescription(programToEdit.description || "");
      setDurationWeeks(programToEdit.durationWeeks || 8);
      setFocus(programToEdit.focus || "Hypertrophy");
      setStartDate(programToEdit.startDate || todayKey());
      setWeeks(programToEdit.weeks || []);
    } else {
      setName("");
      setDescription("");
      setDurationWeeks(8);
      setFocus("Hypertrophy");
      setStartDate(todayKey());

      const defaultRoutineId = data.routines[0]?.id || null;
      const initialWeeks: ProgramWeek[] = [];
      for (let i = 1; i <= 8; i++) {
        initialWeeks.push({
          weekNumber: i,
          name: i === 4 ? `Week ${i}: Deload & Recovery` : `Week ${i}: Progressive Block`,
          routineId: defaultRoutineId,
          focus: i === 4 ? "Deload & Active Recovery" : "Volume & Progressive Overload",
          notes: "",
        });
      }
      setWeeks(initialWeeks);
    }
  }, [programToEdit, open, data.routines]);

  // Adjust weeks array when durationWeeks changes
  const handleDurationChange = (newDuration: number) => {
    const num = Math.max(1, Math.min(24, newDuration));
    setDurationWeeks(num);

    const defaultRoutineId = data.routines[0]?.id || null;
    const updated = [...weeks];

    if (num > updated.length) {
      for (let i = updated.length + 1; i <= num; i++) {
        updated.push({
          weekNumber: i,
          name: `Week ${i}: Progressive Block`,
          routineId: defaultRoutineId,
          focus: "Volume & Progressive Overload",
          notes: "",
        });
      }
    } else if (num < updated.length) {
      updated.splice(num);
    }

    setWeeks(updated);
  };

  const handleUpdateWeek = (weekNumber: number, updates: Partial<ProgramWeek>) => {
    setWeeks((prev) =>
      prev.map((w) => (w.weekNumber === weekNumber ? { ...w, ...updates } : w)),
    );
  };

  // Quick fill all weeks with chosen routine
  const handleQuickFillAll = () => {
    if (!selectedQuickFillRoutine) return;
    setWeeks((prev) =>
      prev.map((w) => ({
        ...w,
        routineId: selectedQuickFillRoutine,
      })),
    );
  };

  const handleSave = () => {
    if (!name.trim()) return;

    const now = new Date().toISOString();
    const updatedPrograms = [...(data.programs || [])];

    const programPayload: Program = {
      id: programToEdit ? programToEdit.id : `program_${Date.now()}`,
      name: name.trim(),
      description: description.trim(),
      durationWeeks,
      focus,
      isActive: programToEdit ? Boolean(programToEdit.isActive) : false,
      startDate: programToEdit?.startDate || startDate,
      currentWeekNumber: programToEdit?.currentWeekNumber || 1,
      weeks: weeks.map((w, idx) => ({
        ...w,
        weekNumber: idx + 1,
      })),
      createdAt: programToEdit ? programToEdit.createdAt : now,
      updatedAt: now,
    };

    if (programToEdit) {
      const idx = updatedPrograms.findIndex((p) => p.id === programToEdit.id);
      if (idx >= 0) {
        updatedPrograms[idx] = programPayload;
      } else {
        updatedPrograms.push(programPayload);
      }
    } else {
      updatedPrograms.push(programPayload);
    }

    replaceData({
      ...data,
      programs: updatedPrograms,
    });

    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 gap-0 overflow-hidden rounded-2xl bg-card border shadow-xl">
        <DialogHeader className="p-4 sm:p-6 border-b bg-muted/15 shrink-0">
          <DialogTitle className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
            <Layers className="size-5 text-primary" />
            {programToEdit ? "Edit Program & Periodization" : "Create New Training Program"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Schedule routines across weeks, structure progressive overload blocks, and plan strategic deloads.
          </DialogDescription>
        </DialogHeader>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {/* General Metadata Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs font-semibold">Program Name *</Label>
              <Input
                placeholder="e.g. 10-Week Powerbuilding Periodization"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="text-xs h-9"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs font-semibold">Program Description & Notes</Label>
              <Input
                placeholder="e.g. Alternating hypertrophy accumulation with strength intensification."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="text-xs h-9"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Duration (Weeks)</Label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min={1}
                  max={24}
                  value={durationWeeks}
                  onChange={(e) => handleDurationChange(parseInt(e.target.value) || 1)}
                  className="text-xs h-9 w-24 font-mono font-bold"
                />
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[4, 6, 8, 10, 12].map((preset) => (
                    <Button
                      key={preset}
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => handleDurationChange(preset)}
                      className={`text-[11px] h-7 px-2 ${
                        durationWeeks === preset
                          ? "border-primary text-primary font-bold bg-primary/10"
                          : ""
                      }`}
                    >
                      {preset}w
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Primary Goal / Focus</Label>
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={focus}
                  onChange={(e) => setFocus(e.target.value)}
                  className="w-full text-xs h-9 rounded-lg border bg-background px-3 font-medium text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                >
                  {FOCUS_PRESETS.map((preset) => (
                    <option key={preset} value={preset}>
                      {preset}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Quick Fill Tool Bar */}
          <div className="p-3.5 rounded-xl border bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Zap className="size-3.5 text-amber-500" />
                Batch Assign Routine
              </span>
              <p className="text-[11px] text-muted-foreground">
                Quickly apply a base routine across all {durationWeeks} weeks
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedQuickFillRoutine}
                onChange={(e) => setSelectedQuickFillRoutine(e.target.value)}
                className="text-xs h-8 rounded-md border bg-background px-2 font-medium text-foreground focus:outline-hidden"
              >
                <option value="">Select Routine...</option>
                {data.routines.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.days.length} days)
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleQuickFillAll}
                disabled={!selectedQuickFillRoutine}
                className="text-xs h-8 font-semibold gap-1 shrink-0"
              >
                <Copy className="size-3" />
                Apply All
              </Button>
            </div>
          </div>

          {/* Week-by-Week Timeline Builder */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold uppercase tracking-wider text-foreground">
                Week-by-Week Schedule & Routines ({weeks.length} Weeks)
              </Label>
              <span className="text-[11px] text-muted-foreground">
                Assign specific routines per week
              </span>
            </div>

            <div className="space-y-2.5">
              {weeks.map((w) => {
                const assignedRoutine = data.routines.find((r) => r.id === w.routineId);
                const isDeload =
                  w.name?.toLowerCase().includes("deload") ||
                  w.focus?.toLowerCase().includes("deload");

                return (
                  <div
                    key={w.weekNumber}
                    className={`p-3 sm:p-4 rounded-xl border space-y-3 transition-all ${
                      isDeload
                        ? "bg-emerald-500/5 border-emerald-500/30"
                        : "bg-card border-border"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          variant="outline"
                          className="font-mono font-bold text-xs bg-primary/10 text-primary border-primary/30"
                        >
                          Week {w.weekNumber}
                        </Badge>
                        <Input
                          placeholder={`Week ${w.weekNumber} Name`}
                          value={w.name || ""}
                          onChange={(e) =>
                            handleUpdateWeek(w.weekNumber, { name: e.target.value })
                          }
                          className="text-xs h-8 w-60 font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (isDeload) {
                              handleUpdateWeek(w.weekNumber, {
                                name: `Week ${w.weekNumber}: Progressive Block`,
                                focus: "Volume & Progressive Overload",
                              });
                            } else {
                              handleUpdateWeek(w.weekNumber, {
                                name: `Week ${w.weekNumber}: Deload & Recovery`,
                                focus: "Deload & Active Recovery",
                              });
                            }
                          }}
                          className={`text-[10px] font-semibold px-2 py-1 rounded-md border transition-all ${
                            isDeload
                              ? "bg-emerald-500/20 text-emerald-600 border-emerald-500/40"
                              : "bg-muted/40 text-muted-foreground hover:text-foreground border-transparent"
                          }`}
                        >
                          {isDeload ? "✓ Deload Week" : "Set as Deload"}
                        </button>
                      </div>

                      {assignedRoutine && (
                        <div className="text-[11px] text-muted-foreground font-medium">
                          {assignedRoutine.days.length} days / week
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground font-medium">
                          Assigned Routine Split
                        </Label>
                        <select
                          value={w.routineId || ""}
                          onChange={(e) =>
                            handleUpdateWeek(w.weekNumber, {
                              routineId: e.target.value || null,
                            })
                          }
                          className="w-full text-xs h-8 rounded-md border bg-background px-2.5 font-medium text-foreground focus:outline-hidden focus:ring-1 focus:ring-primary"
                        >
                          <option value="">-- No Routine (Rest / Off-Cycle) --</option>
                          {data.routines.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.name} ({r.days.length} splits/days)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground font-medium">
                          Weekly Focus / Target Notes
                        </Label>
                        <Input
                          placeholder="e.g. +2.5% progressive overload on main compound"
                          value={w.focus || ""}
                          onChange={(e) =>
                            handleUpdateWeek(w.weekNumber, { focus: e.target.value })
                          }
                          className="text-xs h-8"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <DialogFooter className="p-3 sm:p-4 border-t bg-muted/10 shrink-0 flex flex-row items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs"
          >
            Cancel
          </Button>

          <Button
            size="sm"
            onClick={handleSave}
            disabled={!name.trim()}
            className="gap-1.5 text-xs font-semibold shadow-xs"
          >
            <Save className="size-3.5" />
            Save Program
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
