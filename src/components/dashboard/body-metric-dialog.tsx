"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  Calendar as CalendarIcon,
  Check,
  Scale,
  Sliders,
  Sparkles,
} from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { deriveFullBodyMetrics } from "@/lib/body-metrics-math";
import { createId, todayKey } from "@/lib/utils";
import type { BodyMetricEntry } from "@/lib/types";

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

interface BodyMetricDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entryToEdit?: BodyMetricEntry | null;
  onSaveSuccess?: () => void;
}

interface InnerFormProps {
  entryToEdit?: BodyMetricEntry | null;
  onSave: (entry: BodyMetricEntry) => void;
  onClose: () => void;
}

function InnerMetricForm({ entryToEdit, onSave, onClose }: InnerFormProps) {
  const { data } = useIronForge();
  const profile = data.profile;

  const [date, setDate] = useState(entryToEdit?.date || todayKey());
  const [weight, setWeight] = useState(
    entryToEdit
      ? String(entryToEdit.weight)
      : profile?.weight
        ? String(profile.weight)
        : "75",
  );
  const [height, setHeight] = useState(
    entryToEdit?.height
      ? String(entryToEdit.height)
      : profile?.height
        ? String(profile.height)
        : "175",
  );
  const [bodyFat, setBodyFat] = useState(
    entryToEdit?.bodyFatPercentage ? String(entryToEdit.bodyFatPercentage) : "",
  );
  const [muscleRate, setMuscleRate] = useState(
    entryToEdit?.muscleRate ? String(entryToEdit.muscleRate) : "",
  );
  const [bodyWater, setBodyWater] = useState(
    entryToEdit?.bodyWater ? String(entryToEdit.bodyWater) : "",
  );
  const [boneMass, setBoneMass] = useState(
    entryToEdit?.boneMass ? String(entryToEdit.boneMass) : "",
  );
  const [visceralFat, setVisceralFat] = useState(
    entryToEdit?.visceralFat ? String(entryToEdit.visceralFat) : "",
  );
  const [notes, setNotes] = useState(entryToEdit?.notes || "");

  const [showAdvancedManual, setShowAdvancedManual] = useState(false);
  const [manualBmr, setManualBmr] = useState(
    entryToEdit?.bmr ? String(entryToEdit.bmr) : "",
  );
  const [manualScore, setManualScore] = useState(
    entryToEdit?.bodyScore ? String(entryToEdit.bodyScore) : "",
  );

  // Live Auto-Calculation
  const calculated = useMemo(() => {
    const w = Number(weight) || 75;
    const h = Number(height) || 175;
    const bf = bodyFat ? Number(bodyFat) : null;
    const mr = muscleRate ? Number(muscleRate) : null;
    const bw = bodyWater ? Number(bodyWater) : null;
    const bm = boneMass ? Number(boneMass) : null;
    const vf = visceralFat ? Number(visceralFat) : null;

    return deriveFullBodyMetrics({
      weight: w,
      height: h,
      age: profile?.age,
      gender: profile?.gender,
      bodyFatPercentage: bf,
      muscleRate: mr,
      bodyWater: bw,
      boneMass: bm,
      visceralFat: vf,
    });
  }, [
    weight,
    height,
    bodyFat,
    muscleRate,
    bodyWater,
    boneMass,
    visceralFat,
    profile,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const wNum = Number(weight);
    if (!wNum || wNum <= 0) return;

    const savedEntry: BodyMetricEntry = {
      id: entryToEdit?.id || createId("metric"),
      date: date || todayKey(),
      ...calculated,
      weight: wNum,
      height: Number(height) || calculated.height,
      bmr: manualBmr ? Number(manualBmr) : calculated.bmr,
      bodyScore: manualScore ? Number(manualScore) : calculated.bodyScore,
      notes: notes.trim() || undefined,
    };

    onSave(savedEntry);
    onClose();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col h-full overflow-hidden"
    >
      <DialogHeader className="p-4 pb-3 border-b bg-muted/10">
        <div className="flex items-center justify-between">
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Scale className="size-4 text-primary" />
            {entryToEdit
              ? "Edit Body Metric Entry"
              : "Log Body Composition & Metrics"}
          </DialogTitle>
        </div>
        <DialogDescription className="text-xs">
          Record weight and smart scale metrics. Missing metrics are
          automatically computed.
        </DialogDescription>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Core Inputs: Date, Weight, Height */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label
              htmlFor="m-date"
              className="text-xs font-medium flex items-center gap-1"
            >
              <CalendarIcon className="size-3 text-primary" />
              Log Date *
            </Label>
            <Input
              id="m-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-8 text-xs font-mono"
              required
            />
          </div>

          <div className="space-y-1">
            <Label
              htmlFor="m-wt"
              className="text-xs font-bold text-foreground flex items-center gap-1"
            >
              <Scale className="size-3 text-primary" />
              Body Weight (kg) *
            </Label>
            <Input
              id="m-wt"
              type="number"
              step="0.1"
              placeholder="e.g. 75.5"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              className="h-8 text-xs font-mono font-bold"
              required
              autoFocus
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="m-ht" className="text-xs font-medium">
              Height (cm)
            </Label>
            <Input
              id="m-ht"
              type="number"
              step="0.5"
              placeholder="175"
              value={height}
              onChange={(e) => setHeight(e.target.value)}
              className="h-8 text-xs font-mono"
            />
          </div>
        </div>

        {/* Smart Scale Composition Inputs */}
        <div className="rounded-xl border bg-muted/15 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Activity className="size-3.5 text-primary" />
              Smart Scale & Bio-Impedance Inputs (Optional)
            </span>
            <Badge variant="outline" className="text-[10px] py-0">
              Auto-Calculated if empty
            </Badge>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="space-y-1">
              <Label
                htmlFor="m-bf"
                className="text-[11px] font-medium text-amber-500"
              >
                Body Fat (%)
              </Label>
              <Input
                id="m-bf"
                type="number"
                step="0.1"
                placeholder={`Est: ${calculated.bodyFatPercentage}%`}
                value={bodyFat}
                onChange={(e) => setBodyFat(e.target.value)}
                className="h-7 text-xs bg-background"
              />
            </div>

            <div className="space-y-1">
              <Label
                htmlFor="m-mr"
                className="text-[11px] font-medium text-blue-500"
              >
                Muscle Rate (%)
              </Label>
              <Input
                id="m-mr"
                type="number"
                step="0.1"
                placeholder={`Est: ${calculated.muscleRate}%`}
                value={muscleRate}
                onChange={(e) => setMuscleRate(e.target.value)}
                className="h-7 text-xs bg-background"
              />
            </div>

            <div className="space-y-1">
              <Label
                htmlFor="m-bw"
                className="text-[11px] font-medium text-cyan-500"
              >
                Body Water (%)
              </Label>
              <Input
                id="m-bw"
                type="number"
                step="0.1"
                placeholder={`Est: ${calculated.bodyWater}%`}
                value={bodyWater}
                onChange={(e) => setBodyWater(e.target.value)}
                className="h-7 text-xs bg-background"
              />
            </div>

            <div className="space-y-1">
              <Label
                htmlFor="m-bm"
                className="text-[11px] font-medium text-purple-500"
              >
                Bone Mass (kg)
              </Label>
              <Input
                id="m-bm"
                type="number"
                step="0.1"
                placeholder={`Est: ${calculated.boneMass} kg`}
                value={boneMass}
                onChange={(e) => setBoneMass(e.target.value)}
                className="h-7 text-xs bg-background"
              />
            </div>
          </div>
        </div>

        {/* Live Derived Summary Card */}
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-primary" />
              Live Derived Physiological Metrics
            </span>
            <Badge className="bg-primary/20 text-primary border-primary/30 text-xs font-mono font-bold">
              Score: {calculated.bodyScore} / 100
            </Badge>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
            <div className="p-2 rounded-lg bg-background border">
              <span className="text-[10px] text-muted-foreground block font-medium uppercase">
                BMI & Category
              </span>
              <span className="font-bold text-foreground">
                {calculated.bmi} ({calculated.obesityLevel})
              </span>
            </div>

            <div className="p-2 rounded-lg bg-background border">
              <span className="text-[10px] text-muted-foreground block font-medium uppercase">
                Lean Body Mass
              </span>
              <span className="font-bold text-blue-500">
                {calculated.weightWithoutFat} kg
              </span>
            </div>

            <div className="p-2 rounded-lg bg-background border">
              <span className="text-[10px] text-muted-foreground block font-medium uppercase">
                Fat Mass
              </span>
              <span className="font-bold text-rose-500">
                {calculated.fatMass} kg ({calculated.bodyFatPercentage}%)
              </span>
            </div>

            <div className="p-2 rounded-lg bg-background border">
              <span className="text-[10px] text-muted-foreground block font-medium uppercase">
                BMR
              </span>
              <span className="font-bold text-orange-500">
                {calculated.bmr} kcal
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
            <div className="p-2 rounded-lg bg-background border">
              <span className="text-[10px] text-muted-foreground block font-medium uppercase">
                Skeletal Muscle
              </span>
              <span className="font-bold text-foreground">
                {calculated.skeletalMuscleMass} kg
              </span>
            </div>

            <div className="p-2 rounded-lg bg-background border">
              <span className="text-[10px] text-muted-foreground block font-medium uppercase">
                Water Weight
              </span>
              <span className="font-bold text-cyan-600">
                {calculated.waterWeight} kg
              </span>
            </div>

            <div className="p-2 rounded-lg bg-background border">
              <span className="text-[10px] text-muted-foreground block font-medium uppercase">
                Ideal Weight
              </span>
              <span className="font-bold text-emerald-600">
                {calculated.idealBodyWeight} kg
              </span>
            </div>
          </div>
        </div>

        {/* Toggle Manual Overrides */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => setShowAdvancedManual(!showAdvancedManual)}
            className="text-xs text-primary font-medium hover:underline flex items-center gap-1"
          >
            <Sliders className="size-3" />
            {showAdvancedManual
              ? "Hide Manual Overrides"
              : "Advanced / Manual Overrides"}
          </button>

          {showAdvancedManual && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3 rounded-lg border bg-muted/10 animate-in fade-in-50">
              <div className="space-y-1">
                <Label
                  htmlFor="m-visc"
                  className="text-[11px] text-muted-foreground"
                >
                  Visceral Fat (1-20)
                </Label>
                <Input
                  id="m-visc"
                  type="number"
                  placeholder={String(calculated.visceralFat)}
                  value={visceralFat}
                  onChange={(e) => setVisceralFat(e.target.value)}
                  className="h-7 text-xs bg-background"
                />
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="m-bmr"
                  className="text-[11px] text-muted-foreground"
                >
                  Custom BMR (kcal)
                </Label>
                <Input
                  id="m-bmr"
                  type="number"
                  placeholder={String(calculated.bmr)}
                  value={manualBmr}
                  onChange={(e) => setManualBmr(e.target.value)}
                  className="h-7 text-xs bg-background"
                />
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="m-sc"
                  className="text-[11px] text-muted-foreground"
                >
                  Body Score (0-100)
                </Label>
                <Input
                  id="m-sc"
                  type="number"
                  placeholder={String(calculated.bodyScore)}
                  value={manualScore}
                  onChange={(e) => setManualScore(e.target.value)}
                  className="h-7 text-xs bg-background"
                />
              </div>
            </div>
          )}
        </div>

        {/* Notes */}
        <div className="space-y-1">
          <Label htmlFor="m-notes" className="text-xs font-medium">
            Notes / Morning Fasted State (Optional)
          </Label>
          <Input
            id="m-notes"
            placeholder="e.g. Weighed immediately after waking up, hydrated"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="h-8 text-xs"
          />
        </div>
      </div>

      <DialogFooter className="p-3 border-t bg-muted/10 flex items-center justify-between gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>

        <Button type="submit" size="sm" className="font-medium gap-1.5">
          <Check className="size-3.5" />
          {entryToEdit ? "Update Metrics" : "Save Body Metrics"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function BodyMetricDialog({
  open,
  onOpenChange,
  entryToEdit,
  onSaveSuccess,
}: BodyMetricDialogProps) {
  const { data, replaceData } = useIronForge();

  const handleSave = (savedEntry: BodyMetricEntry) => {
    const existing = data.bodyMetrics || [];
    const index = existing.findIndex(
      (e) => e.id === savedEntry.id || e.date === savedEntry.date,
    );

    let updatedMetrics: BodyMetricEntry[];
    if (index >= 0) {
      updatedMetrics = existing.map((e, idx) =>
        idx === index ? savedEntry : e,
      );
    } else {
      updatedMetrics = [savedEntry, ...existing];
    }

    // Sort newest date first
    updatedMetrics.sort((a, b) => b.date.localeCompare(a.date));

    // Update profile current weight & body fat with latest entry
    const latest = updatedMetrics[0];
    const updatedProfile = {
      ...(data.profile || {
        firstName: "Athlete",
        unitSystem: "metric" as const,
        weekStartsOn: "monday" as const,
        gender: "prefer_not_to_say" as const,
        goals: [],
        weight: latest.weight,
        height: latest.height || null,
        goalWeight: null,
        dailySteps: null,
        age: null,
      }),
      weight: latest.weight,
      height: latest.height || data.profile?.height || null,
      bodyFatPercentage: latest.bodyFatPercentage || null,
    };

    replaceData({
      ...data,
      profile: updatedProfile,
      bodyMetrics: updatedMetrics,
    });

    if (onSaveSuccess) onSaveSuccess();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-w-[96vw] p-0 overflow-hidden flex flex-col max-h-[90vh]">
        {open && (
          <InnerMetricForm
            key={entryToEdit?.id || "new"}
            entryToEdit={entryToEdit}
            onSave={handleSave}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
