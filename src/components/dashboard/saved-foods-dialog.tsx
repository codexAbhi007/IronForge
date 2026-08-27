"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { createId } from "@/lib/utils";
import { STARTER_FOODS } from "@/lib/starter-foods";
import type { SavedFood } from "@/lib/types";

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

interface SavedFoodsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SavedFoodsDialog({
  open,
  onOpenChange,
}: SavedFoodsDialogProps) {
  const { data, replaceData } = useIronForge();
  const savedFoods = data.savedFoods || STARTER_FOODS;

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isCreating, setIsCreating] = useState(false);

  // New Food form state
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("Custom");
  const [servingSize, setServingSize] = useState("100");
  const [servingUnit, setServingUnit] = useState("g");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [fiber, setFiber] = useState("");
  const [error, setError] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>();
    savedFoods.forEach((f) => {
      if (f.category) set.add(f.category);
    });
    return Array.from(set);
  }, [savedFoods]);

  const filteredFoods = useMemo(() => {
    const q = search.trim().toLowerCase();
    return savedFoods.filter((f) => {
      if (selectedCategory !== "all" && f.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        (f.brand && f.brand.toLowerCase().includes(q)) ||
        (f.category && f.category.toLowerCase().includes(q))
      );
    });
  }, [savedFoods, selectedCategory, search]);

  const handleCreateFood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please enter food name.");
      return;
    }

    const newFood: SavedFood = {
      id: createId("food"),
      name: name.trim(),
      brand: brand.trim() || undefined,
      category: category.trim() || "Custom",
      servingSize: Number(servingSize) || 100,
      servingUnit: servingUnit.trim() || "g",
      calories: Number(calories) || 0,
      protein: Number(protein) || 0,
      carbs: Number(carbs) || 0,
      fat: Number(fat) || 0,
      fiber: fiber ? Number(fiber) : null,
      isStarter: false,
    };

    replaceData({
      ...data,
      savedFoods: [newFood, ...savedFoods],
    });

    setName("");
    setBrand("");
    setCalories("");
    setProtein("");
    setCarbs("");
    setFat("");
    setFiber("");
    setError(null);
    setIsCreating(false);
  };

  const handleDeleteFood = (foodId: string) => {
    replaceData({
      ...data,
      savedFoods: savedFoods.filter((f) => f.id !== foodId),
    });
  };

  const handleRestoreStarterFoods = () => {
    const existingNames = new Set(
      savedFoods.map((f) => f.name.trim().toLowerCase()),
    );
    const missing = STARTER_FOODS.filter(
      (sf) => !existingNames.has(sf.name.trim().toLowerCase()),
    );

    replaceData({
      ...data,
      savedFoods: [...savedFoods, ...missing],
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-w-[96vw] p-0 overflow-hidden flex flex-col max-h-[85vh]">
        <DialogHeader className="p-4 pr-10 pb-3 border-b bg-muted/10">
          <div className="flex items-center justify-between gap-3">
            <DialogTitle className="text-base font-bold flex items-center gap-2 truncate">
              <BookOpen className="size-4 text-primary shrink-0" />
              <span className="truncate">
                Saved Food & Nutrition Library ({savedFoods.length})
              </span>
            </DialogTitle>

            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => setIsCreating(!isCreating)}
              className="gap-1 text-xs shrink-0 mr-1"
            >
              {isCreating ? (
                <X className="size-3" />
              ) : (
                <Plus className="size-3" />
              )}
              {isCreating ? "Cancel" : "New Custom Food"}
            </Button>
          </div>
          <DialogDescription className="text-xs">
            Manage your custom food items, standard macro references, and
            portions.
          </DialogDescription>

          {/* Search and Filters */}
          <div className="pt-2 space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Search food library..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-8 h-8 text-xs"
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

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-all ${
                  selectedCategory === "all"
                    ? "bg-primary text-primary-foreground font-semibold"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                All ({savedFoods.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-all ${
                    selectedCategory === cat
                      ? "bg-primary text-primary-foreground font-semibold"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </DialogHeader>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Create New Food Collapsible Form */}
          {isCreating && (
            <form
              onSubmit={handleCreateFood}
              className="rounded-xl border border-primary/40 bg-primary/5 p-3.5 space-y-3 animate-in fade-in-50"
            >
              <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Plus className="size-3.5 text-primary" />
                Create Custom Food Reference
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="f-name" className="text-[11px] font-medium">
                    Food Name *
                  </Label>
                  <Input
                    id="f-name"
                    placeholder="e.g. Grass-Fed Whey Concentrate"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-8 text-xs bg-background"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="f-cat" className="text-[11px] font-medium">
                    Category
                  </Label>
                  <Input
                    id="f-cat"
                    placeholder="e.g. Supplements / Snacks"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="h-8 text-xs bg-background"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                <div className="space-y-1">
                  <Label
                    htmlFor="f-sz"
                    className="text-[10px] text-muted-foreground"
                  >
                    Serving Size
                  </Label>
                  <Input
                    id="f-sz"
                    type="number"
                    value={servingSize}
                    onChange={(e) => setServingSize(e.target.value)}
                    className="h-7 text-xs bg-background"
                  />
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor="f-un"
                    className="text-[10px] text-muted-foreground"
                  >
                    Unit
                  </Label>
                  <Input
                    id="f-un"
                    placeholder="g, ml, scoop"
                    value={servingUnit}
                    onChange={(e) => setServingUnit(e.target.value)}
                    className="h-7 text-xs bg-background"
                  />
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor="f-cal"
                    className="text-[10px] text-orange-500 font-bold"
                  >
                    Calories
                  </Label>
                  <Input
                    id="f-cal"
                    type="number"
                    placeholder="kcal"
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                    className="h-7 text-xs bg-background font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor="f-p"
                    className="text-[10px] text-blue-500 font-bold"
                  >
                    Protein (g)
                  </Label>
                  <Input
                    id="f-p"
                    type="number"
                    step="0.1"
                    placeholder="0"
                    value={protein}
                    onChange={(e) => setProtein(e.target.value)}
                    className="h-7 text-xs bg-background"
                  />
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor="f-c"
                    className="text-[10px] text-amber-500 font-bold"
                  >
                    Carbs (g)
                  </Label>
                  <Input
                    id="f-c"
                    type="number"
                    step="0.1"
                    placeholder="0"
                    value={carbs}
                    onChange={(e) => setCarbs(e.target.value)}
                    className="h-7 text-xs bg-background"
                  />
                </div>
                <div className="space-y-1">
                  <Label
                    htmlFor="f-f"
                    className="text-[10px] text-rose-500 font-bold"
                  >
                    Fat (g)
                  </Label>
                  <Input
                    id="f-f"
                    type="number"
                    step="0.1"
                    placeholder="0"
                    value={fat}
                    onChange={(e) => setFat(e.target.value)}
                    className="h-7 text-xs bg-background"
                  />
                </div>
              </div>

              {error && <p className="text-xs text-destructive">{error}</p>}

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => setIsCreating(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="xs">
                  Save to Library
                </Button>
              </div>
            </form>
          )}

          {/* Foods Table */}
          <div className="rounded-xl border divide-y bg-card overflow-hidden">
            {filteredFoods.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground space-y-2">
                <Utensils className="size-6 mx-auto opacity-30" />
                <p>No foods found matching &ldquo;{search}&rdquo;</p>
              </div>
            ) : (
              filteredFoods.map((f) => (
                <div
                  key={f.id}
                  className="p-3 flex items-center justify-between gap-3 hover:bg-muted/30 transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-semibold text-xs text-foreground">
                        {f.name}
                      </span>
                      {f.category && (
                        <Badge
                          variant="secondary"
                          className="text-[9px] py-0 px-1 font-normal"
                        >
                          {f.category}
                        </Badge>
                      )}
                      {f.isStarter && (
                        <Badge
                          variant="outline"
                          className="text-[9px] py-0 px-1 text-muted-foreground"
                        >
                          Starter
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground font-mono">
                      Per {f.servingSize}
                      {f.servingUnit}:{" "}
                      <span className="font-bold text-foreground">
                        {f.calories} kcal
                      </span>{" "}
                      ·{" "}
                      <span className="text-foreground/90 font-medium">
                        P: {f.protein}g
                      </span>{" "}
                      ·{" "}
                      <span className="text-foreground/90 font-medium">
                        C: {f.carbs}g
                      </span>{" "}
                      ·{" "}
                      <span className="text-foreground/90 font-medium">
                        F: {f.fat}g
                      </span>
                    </p>
                  </div>

                  {!f.isStarter && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => handleDeleteFood(f.id)}
                      className="text-muted-foreground hover:text-destructive shrink-0"
                      title="Delete Custom Food"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Footer */}
        <DialogFooter className="p-3 border-t bg-muted/10 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={handleRestoreStarterFoods}
            className="text-[11px] gap-1 text-muted-foreground"
          >
            <RotateCcw className="size-3" />
            Restore Starter Foods
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
