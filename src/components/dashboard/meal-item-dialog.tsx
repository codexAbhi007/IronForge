"use client";

import { useMemo, useState } from "react";
import {
  Calculator,
  Check,
  Flame,
  Plus,
  Search,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { createId } from "@/lib/utils";
import { STARTER_FOODS } from "@/lib/starter-foods";
import type { FoodItem, SavedFood } from "@/lib/types";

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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface MealItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mealName: string;
  itemToEdit?: FoodItem | null;
  onSaveItem: (item: FoodItem) => void;
}

interface InnerMealItemFormProps {
  mealName: string;
  itemToEdit?: FoodItem | null;
  onSaveItem: (item: FoodItem) => void;
  onClose: () => void;
}

function InnerMealItemForm({
  mealName,
  itemToEdit,
  onSaveItem,
  onClose,
}: InnerMealItemFormProps) {
  const { data, replaceData } = useIronForge();
  const savedFoods = data.savedFoods || STARTER_FOODS;

  const initialFoodMatch = itemToEdit?.foodId
    ? savedFoods.find((f) => f.id === itemToEdit.foodId) || null
    : null;

  const [activeTab, setActiveTab] = useState<"search" | "custom">(
    itemToEdit && !initialFoodMatch ? "custom" : "search",
  );
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  // Selected food from database
  const [selectedFood, setSelectedFood] = useState<SavedFood | null>(
    initialFoodMatch,
  );
  const [servings, setServings] = useState<string>(
    itemToEdit ? String(itemToEdit.servings) : "1",
  );

  // Custom food fields
  const [customName, setCustomName] = useState(
    itemToEdit && !initialFoodMatch ? itemToEdit.name : "",
  );
  const [customBrand, setCustomBrand] = useState(
    itemToEdit && !initialFoodMatch ? itemToEdit.brand || "" : "",
  );
  const [customServingSize, setCustomServingSize] = useState(
    itemToEdit && !initialFoodMatch ? String(itemToEdit.servingSize) : "100",
  );
  const [customServingUnit, setCustomServingUnit] = useState(
    itemToEdit && !initialFoodMatch ? itemToEdit.servingUnit : "g",
  );
  const [customCalories, setCustomCalories] = useState(
    itemToEdit && !initialFoodMatch
      ? String(Math.round(itemToEdit.calories / (itemToEdit.servings || 1)))
      : "",
  );
  const [customProtein, setCustomProtein] = useState(
    itemToEdit && !initialFoodMatch
      ? String(
          Math.round((itemToEdit.protein / (itemToEdit.servings || 1)) * 10) /
            10,
        )
      : "",
  );
  const [customCarbs, setCustomCarbs] = useState(
    itemToEdit && !initialFoodMatch
      ? String(
          Math.round((itemToEdit.carbs / (itemToEdit.servings || 1)) * 10) / 10,
        )
      : "",
  );
  const [customFat, setCustomFat] = useState(
    itemToEdit && !initialFoodMatch
      ? String(
          Math.round((itemToEdit.fat / (itemToEdit.servings || 1)) * 10) / 10,
        )
      : "",
  );
  const [customFiber, setCustomFiber] = useState(
    itemToEdit && !initialFoodMatch && itemToEdit.fiber
      ? String(
          Math.round((itemToEdit.fiber / (itemToEdit.servings || 1)) * 10) / 10,
        )
      : "",
  );
  const [saveToLibrary, setSaveToLibrary] = useState(true);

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

  const parsedServings = Math.max(0.1, Number(servings) || 1);

  // Live calculated macros
  const calculatedMacros = useMemo(() => {
    if (activeTab === "search" && selectedFood) {
      return {
        calories: Math.round(selectedFood.calories * parsedServings),
        protein: Math.round(selectedFood.protein * parsedServings * 10) / 10,
        carbs: Math.round(selectedFood.carbs * parsedServings * 10) / 10,
        fat: Math.round(selectedFood.fat * parsedServings * 10) / 10,
        fiber: selectedFood.fiber
          ? Math.round(selectedFood.fiber * parsedServings * 10) / 10
          : 0,
      };
    }

    if (activeTab === "custom") {
      const baseCal = Number(customCalories) || 0;
      const baseP = Number(customProtein) || 0;
      const baseC = Number(customCarbs) || 0;
      const baseF = Number(customFat) || 0;
      const baseFib = Number(customFiber) || 0;
      return {
        calories: Math.round(baseCal * parsedServings),
        protein: Math.round(baseP * parsedServings * 10) / 10,
        carbs: Math.round(baseC * parsedServings * 10) / 10,
        fat: Math.round(baseF * parsedServings * 10) / 10,
        fiber: Math.round(baseFib * parsedServings * 10) / 10,
      };
    }

    return null;
  }, [
    activeTab,
    selectedFood,
    parsedServings,
    customCalories,
    customProtein,
    customCarbs,
    customFat,
    customFiber,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (activeTab === "search") {
      if (!selectedFood) return;

      const item: FoodItem = {
        id: itemToEdit?.id || createId("fitem"),
        foodId: selectedFood.id,
        name: selectedFood.name,
        brand: selectedFood.brand,
        servingSize: selectedFood.servingSize,
        servingUnit: selectedFood.servingUnit,
        servings: parsedServings,
        calories: Math.round(selectedFood.calories * parsedServings),
        protein: Math.round(selectedFood.protein * parsedServings * 10) / 10,
        carbs: Math.round(selectedFood.carbs * parsedServings * 10) / 10,
        fat: Math.round(selectedFood.fat * parsedServings * 10) / 10,
        fiber: selectedFood.fiber
          ? Math.round(selectedFood.fiber * parsedServings * 10) / 10
          : null,
      };

      onSaveItem(item);
      onClose();
    } else {
      if (!customName.trim()) return;

      const baseCal = Number(customCalories) || 0;
      const baseP = Number(customProtein) || 0;
      const baseC = Number(customCarbs) || 0;
      const baseF = Number(customFat) || 0;
      const baseFib = customFiber ? Number(customFiber) : null;
      const servingSz = Number(customServingSize) || 100;
      const servingUn = customServingUnit.trim() || "g";

      let newFoodId: string | undefined;
      if (saveToLibrary) {
        newFoodId = createId("food");
        const newSavedFood: SavedFood = {
          id: newFoodId,
          name: customName.trim(),
          brand: customBrand.trim() || undefined,
          category: "Custom",
          servingSize: servingSz,
          servingUnit: servingUn,
          calories: baseCal,
          protein: baseP,
          carbs: baseC,
          fat: baseF,
          fiber: baseFib,
          isStarter: false,
        };

        replaceData({
          ...data,
          savedFoods: [newSavedFood, ...(data.savedFoods || STARTER_FOODS)],
        });
      }

      const item: FoodItem = {
        id: itemToEdit?.id || createId("fitem"),
        foodId: newFoodId,
        name: customName.trim(),
        brand: customBrand.trim() || undefined,
        servingSize: servingSz,
        servingUnit: servingUn,
        servings: parsedServings,
        calories: Math.round(baseCal * parsedServings),
        protein: Math.round(baseP * parsedServings * 10) / 10,
        carbs: Math.round(baseC * parsedServings * 10) / 10,
        fat: Math.round(baseF * parsedServings * 10) / 10,
        fiber: baseFib ? Math.round(baseFib * parsedServings * 10) / 10 : null,
      };

      onSaveItem(item);
      onClose();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col h-full overflow-hidden"
    >
      {/* Header */}
      <DialogHeader className="p-4 pb-3 border-b bg-muted/10">
        <DialogTitle className="text-base font-bold flex items-center gap-2">
          <Utensils className="size-4 text-primary" />
          {itemToEdit ? "Edit Food Item" : `Add Food to ${mealName}`}
        </DialogTitle>
        <DialogDescription className="text-xs">
          Search standard gym foods or create custom food with exact macros.
        </DialogDescription>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as "search" | "custom")}
          className="w-full mt-2"
        >
          <TabsList className="grid grid-cols-2 h-8">
            <TabsTrigger value="search" className="text-xs font-medium gap-1.5">
              <Search className="size-3.5" />
              Food Library
            </TabsTrigger>
            <TabsTrigger value="custom" className="text-xs font-medium gap-1.5">
              <Plus className="size-3.5" />
              Custom Food
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </DialogHeader>

      {/* Main Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeTab === "search" && (
          <div className="space-y-3">
            {/* Search Bar */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="Search e.g. Chicken breast, Eggs, Oats, Whey, Rice..."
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

            {/* Category Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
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
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-all ${
                      isSelected
                        ? "bg-primary text-primary-foreground font-semibold"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            {/* Food List */}
            <div className="rounded-xl border divide-y max-h-56 overflow-y-auto bg-card">
              {filteredFoods.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  No foods found matching &ldquo;{search}&rdquo;. Switch to the
                  &ldquo;Custom Food&rdquo; tab to create one.
                </div>
              ) : (
                filteredFoods.map((food) => {
                  const isSelected = selectedFood?.id === food.id;
                  return (
                    <div
                      key={food.id}
                      onClick={() => setSelectedFood(food)}
                      className={`p-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-primary/10 border-l-4 border-l-primary"
                          : "hover:bg-muted/50"
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-xs text-foreground truncate">
                            {food.name}
                          </span>
                          {food.category && (
                            <Badge
                              variant="secondary"
                              className="text-[9px] py-0 px-1 font-normal"
                            >
                              {food.category}
                            </Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Per {food.servingSize}
                          {food.servingUnit}:{" "}
                          <span className="font-medium text-foreground">
                            {food.calories} kcal
                          </span>{" "}
                          · P: {food.protein}g · C: {food.carbs}g · F:{" "}
                          {food.fat}g
                        </p>
                      </div>

                      <div className="shrink-0">
                        {isSelected ? (
                          <div className="size-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                            <Check className="size-3.5" />
                          </div>
                        ) : (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            className="text-muted-foreground"
                          >
                            <Plus className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Portion Multiplier */}
            {selectedFood && (
              <div className="rounded-xl border bg-muted/20 p-3.5 space-y-3 animate-in fade-in-50">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-bold flex items-center gap-1.5">
                    <Calculator className="size-3.5 text-primary" />
                    Portion & Servings
                  </Label>
                  <span className="text-xs text-muted-foreground">
                    Standard serving:{" "}
                    <span className="font-semibold text-foreground">
                      {selectedFood.servingSize} {selectedFood.servingUnit}
                    </span>
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 items-center">
                  <div className="space-y-1">
                    <Label
                      htmlFor="servings-inp"
                      className="text-[11px] text-muted-foreground"
                    >
                      Number of Servings
                    </Label>
                    <Input
                      id="servings-inp"
                      type="number"
                      step="0.1"
                      min="0.1"
                      max="100"
                      value={servings}
                      onChange={(e) => setServings(e.target.value)}
                      className="h-8 text-xs font-semibold"
                    />
                  </div>

                  <div className="space-y-1 text-right">
                    <span className="text-[11px] text-muted-foreground block">
                      Total Weight / Volume
                    </span>
                    <span className="text-xs font-bold text-foreground">
                      {Math.round(
                        selectedFood.servingSize * parsedServings * 10,
                      ) / 10}{" "}
                      {selectedFood.servingUnit}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "custom" && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="c-name" className="text-xs font-medium">
                  Food / Meal Name *
                </Label>
                <Input
                  id="c-name"
                  placeholder="e.g. Homemade Chicken Rice Bowl"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="h-8 text-xs"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="c-brand" className="text-xs font-medium">
                  Brand / Source (Optional)
                </Label>
                <Input
                  id="c-brand"
                  placeholder="e.g. MyProtein / Homemade"
                  value={customBrand}
                  onChange={(e) => setCustomBrand(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="c-ssize" className="text-xs font-medium">
                  Serving Size
                </Label>
                <Input
                  id="c-ssize"
                  type="number"
                  value={customServingSize}
                  onChange={(e) => setCustomServingSize(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="c-sunit" className="text-xs font-medium">
                  Unit
                </Label>
                <Input
                  id="c-sunit"
                  placeholder="g, scoop, ml, piece"
                  value={customServingUnit}
                  onChange={(e) => setCustomServingUnit(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="c-serv" className="text-xs font-medium">
                  Servings
                </Label>
                <Input
                  id="c-serv"
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={servings}
                  onChange={(e) => setServings(e.target.value)}
                  className="h-8 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div className="space-y-1">
                <Label
                  htmlFor="c-cal"
                  className="text-[11px] font-bold text-orange-500 flex items-center gap-1"
                >
                  <Flame className="size-3" />
                  Calories (kcal)
                </Label>
                <Input
                  id="c-cal"
                  type="number"
                  placeholder="0"
                  value={customCalories}
                  onChange={(e) => setCustomCalories(e.target.value)}
                  className="h-8 text-xs font-semibold"
                />
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="c-p"
                  className="text-[11px] font-bold text-blue-500"
                >
                  Protein (g)
                </Label>
                <Input
                  id="c-p"
                  type="number"
                  step="0.1"
                  placeholder="0"
                  value={customProtein}
                  onChange={(e) => setCustomProtein(e.target.value)}
                  className="h-8 text-xs font-semibold"
                />
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="c-c"
                  className="text-[11px] font-bold text-amber-500"
                >
                  Carbs (g)
                </Label>
                <Input
                  id="c-c"
                  type="number"
                  step="0.1"
                  placeholder="0"
                  value={customCarbs}
                  onChange={(e) => setCustomCarbs(e.target.value)}
                  className="h-8 text-xs font-semibold"
                />
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor="c-f"
                  className="text-[11px] font-bold text-rose-500"
                >
                  Fat (g)
                </Label>
                <Input
                  id="c-f"
                  type="number"
                  step="0.1"
                  placeholder="0"
                  value={customFat}
                  onChange={(e) => setCustomFat(e.target.value)}
                  className="h-8 text-xs font-semibold"
                />
              </div>

              <div className="space-y-1 col-span-2 sm:col-span-1">
                <Label
                  htmlFor="c-fib"
                  className="text-[11px] font-bold text-emerald-500"
                >
                  Fiber (g)
                </Label>
                <Input
                  id="c-fib"
                  type="number"
                  step="0.1"
                  placeholder="0"
                  value={customFiber}
                  onChange={(e) => setCustomFiber(e.target.value)}
                  className="h-8 text-xs font-semibold"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="save-lib"
                checked={saveToLibrary}
                onChange={(e) => setSaveToLibrary(e.target.checked)}
                className="size-3.5 accent-primary rounded"
              />
              <Label
                htmlFor="save-lib"
                className="text-xs text-muted-foreground cursor-pointer"
              >
                Save this food to my library for future 1-click logging
              </Label>
            </div>
          </div>
        )}

        {/* Calculated Macros Preview Badge Card */}
        {calculatedMacros && (
          <div className="rounded-xl border border-primary/30 bg-primary/5 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-primary" />
                Nutrition Total for this Entry
              </span>
              <Badge className="bg-primary/20 text-primary border-primary/30 text-xs font-mono font-bold">
                {calculatedMacros.calories} kcal
              </Badge>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center pt-1">
              <div className="rounded-lg bg-background p-2 border">
                <span className="text-[10px] text-muted-foreground block font-medium uppercase">
                  Protein
                </span>
                <span className="text-xs font-bold text-blue-500">
                  {calculatedMacros.protein}g
                </span>
              </div>

              <div className="rounded-lg bg-background p-2 border">
                <span className="text-[10px] text-muted-foreground block font-medium uppercase">
                  Carbs
                </span>
                <span className="text-xs font-bold text-amber-500">
                  {calculatedMacros.carbs}g
                </span>
              </div>

              <div className="rounded-lg bg-background p-2 border">
                <span className="text-[10px] text-muted-foreground block font-medium uppercase">
                  Fat
                </span>
                <span className="text-xs font-bold text-rose-500">
                  {calculatedMacros.fat}g
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <DialogFooter className="p-3 border-t bg-muted/10 flex items-center justify-between gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>

        <Button
          type="submit"
          size="sm"
          disabled={
            (activeTab === "search" && !selectedFood) ||
            (activeTab === "custom" && !customName.trim())
          }
          className="gap-1.5 font-medium"
        >
          <Check className="size-3.5" />
          {itemToEdit ? "Update Food Item" : "Add to Meal"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function MealItemDialog({
  open,
  onOpenChange,
  mealName,
  itemToEdit,
  onSaveItem,
}: MealItemDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-w-[96vw] p-0 overflow-hidden flex flex-col max-h-[90vh]">
        {open && (
          <InnerMealItemForm
            key={itemToEdit?.id || "new"}
            mealName={mealName}
            itemToEdit={itemToEdit}
            onSaveItem={onSaveItem}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
