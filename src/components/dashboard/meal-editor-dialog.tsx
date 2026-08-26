"use client";

import { useState } from "react";
import { Clock, Plus, Tag, UtensilsCrossed, X } from "lucide-react";
import { PRESET_MEAL_TAGS } from "@/lib/starter-foods";
import { createId } from "@/lib/utils";
import type { LoggedMeal } from "@/lib/types";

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

interface MealEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mealToEdit?: LoggedMeal | null;
  onSaveMeal: (meal: LoggedMeal) => void;
}

const PRESET_MEAL_TEMPLATES = [
  { name: "Breakfast", defaultTime: "08:00", tag: "breakfast" },
  { name: "Tiffin", defaultTime: "11:00", tag: "tiffin" },
  { name: "Lunch", defaultTime: "13:30", tag: "lunch" },
  { name: "Pre-Workout Meal", defaultTime: "16:30", tag: "pre-workout" },
  { name: "Post-Workout Shake", defaultTime: "18:30", tag: "post-workout" },
  { name: "Dinner", defaultTime: "20:30", tag: "dinner" },
  { name: "Snack", defaultTime: "16:00", tag: "snack" },
];

function getCurrentTimeString() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(
    now.getMinutes(),
  ).padStart(2, "0")}`;
}

interface InnerMealFormProps {
  mealToEdit?: LoggedMeal | null;
  onSaveMeal: (meal: LoggedMeal) => void;
  onClose: () => void;
}

function InnerMealForm({
  mealToEdit,
  onSaveMeal,
  onClose,
}: InnerMealFormProps) {
  const [name, setName] = useState(mealToEdit?.name || "Breakfast");
  const [time, setTime] = useState(mealToEdit?.time || getCurrentTimeString());
  const [tags, setTags] = useState<string[]>(mealToEdit?.tags || ["breakfast"]);
  const [customTagInput, setCustomTagInput] = useState("");
  const [notes, setNotes] = useState(mealToEdit?.notes || "");
  const [error, setError] = useState<string | null>(null);

  const toggleTag = (tagKey: string) => {
    setTags((curr) =>
      curr.includes(tagKey)
        ? curr.filter((t) => t !== tagKey)
        : [...curr, tagKey],
    );
  };

  const addCustomTag = () => {
    const clean = customTagInput
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "");
    if (!clean) return;
    if (!tags.includes(clean)) {
      setTags((curr) => [...curr, clean]);
    }
    setCustomTagInput("");
  };

  const handleApplyTemplate = (template: (typeof PRESET_MEAL_TEMPLATES)[0]) => {
    setName(template.name);
    setTime(template.defaultTime);
    if (!tags.includes(template.tag)) {
      setTags([template.tag]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter a meal name.");
      return;
    }

    const savedMeal: LoggedMeal = {
      id: mealToEdit?.id || createId("meal"),
      name: name.trim(),
      time: time || getCurrentTimeString(),
      tags: tags.length > 0 ? tags : ["snack"],
      notes: notes.trim() || undefined,
      items: mealToEdit?.items || [],
    };

    onSaveMeal(savedMeal);
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle className="text-base font-bold flex items-center gap-2">
          <UtensilsCrossed className="size-4 text-primary" />
          {mealToEdit ? "Edit Meal Details" : "Log New Meal"}
        </DialogTitle>
        <DialogDescription className="text-xs">
          Set meal title, timing, and custom tags.
        </DialogDescription>
      </DialogHeader>

      {/* Quick Preset Templates */}
      {!mealToEdit && (
        <div className="space-y-1.5">
          <Label className="text-[11px] text-muted-foreground">
            Quick Preset Templates
          </Label>
          <div className="flex items-center gap-1.5 flex-wrap">
            {PRESET_MEAL_TEMPLATES.map((tmpl) => (
              <button
                key={tmpl.name}
                type="button"
                onClick={() => handleApplyTemplate(tmpl)}
                className="rounded-lg border bg-muted/30 px-2.5 py-1 text-xs font-medium hover:bg-primary/10 hover:border-primary/40 transition-colors"
              >
                {tmpl.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Meal Name & Time */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="m-name" className="text-xs font-medium">
            Meal Name *
          </Label>
          <Input
            id="m-name"
            placeholder="e.g. Breakfast, Post-Workout"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError(null);
            }}
            className="h-8 text-xs"
            autoFocus
            required
          />
        </div>

        <div className="space-y-1">
          <Label
            htmlFor="m-time"
            className="text-xs font-medium flex items-center gap-1"
          >
            <Clock className="size-3 text-primary" />
            Time
          </Label>
          <Input
            id="m-time"
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="h-8 text-xs font-mono"
            required
          />
        </div>
      </div>

      {/* Tags Selection */}
      <div className="space-y-2">
        <Label className="text-xs font-medium flex items-center gap-1">
          <Tag className="size-3 text-primary" />
          Meal Tags (Select or Create)
        </Label>

        <div className="flex items-center gap-1.5 flex-wrap">
          {PRESET_MEAL_TAGS.map((tag) => {
            const isSelected = tags.includes(tag.key);
            return (
              <button
                key={tag.key}
                type="button"
                onClick={() => toggleTag(tag.key)}
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-all ${
                  isSelected
                    ? "bg-primary text-primary-foreground font-semibold"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {isSelected ? "✓ " : ""}
                {tag.label}
              </button>
            );
          })}

          {/* Custom tags entered by user */}
          {tags
            .filter((t) => !PRESET_MEAL_TAGS.some((p) => p.key === t))
            .map((customTag) => (
              <Badge
                key={customTag}
                variant="secondary"
                className="gap-1 text-xs py-0.5 px-2 bg-primary/20 text-primary border-primary/30"
              >
                #{customTag}
                <button
                  type="button"
                  onClick={() => toggleTag(customTag)}
                  className="hover:text-destructive"
                >
                  <X className="size-2.5" />
                </button>
              </Badge>
            ))}
        </div>

        {/* Add Custom Tag Input */}
        <div className="flex items-center gap-2 pt-1">
          <Input
            placeholder="Create new custom tag e.g. cheat-meal, keto..."
            value={customTagInput}
            onChange={(e) => setCustomTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addCustomTag();
              }
            }}
            className="h-7 text-xs flex-1"
          />
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={addCustomTag}
            disabled={!customTagInput.trim()}
            className="gap-1 text-xs"
          >
            <Plus className="size-3" />
            Add Tag
          </Button>
        </div>
      </div>

      {/* Notes */}
      <div className="space-y-1">
        <Label htmlFor="m-notes" className="text-xs font-medium">
          Notes (Optional)
        </Label>
        <Input
          id="m-notes"
          placeholder="e.g. Felt well energized after this meal"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="h-8 text-xs"
        />
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      <DialogFooter className="pt-2 flex items-center justify-between gap-2 border-t">
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" size="sm" className="font-medium">
          {mealToEdit ? "Save Changes" : "Create Meal"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function MealEditorDialog({
  open,
  onOpenChange,
  mealToEdit,
  onSaveMeal,
}: MealEditorDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-w-[95vw] p-5 space-y-4">
        {open && (
          <InnerMealForm
            key={mealToEdit?.id || "new"}
            mealToEdit={mealToEdit}
            onSaveMeal={onSaveMeal}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
