import { LEGACY_STORAGE_KEY, STORAGE_KEY } from "./constants";
import { createInitialData, isIronForgeData } from "./seed";
import { STARTER_EXERCISES } from "./starter-exercises";
import { STARTER_FOODS } from "./starter-foods";
import { STARTER_ROUTINES } from "./starter-routines";
import type { IronForgeData } from "./types";

export function loadData(): IronForgeData {
  if (typeof window === "undefined") {
    return createInitialData();
  }

  try {
    let raw = window.localStorage.getItem(STORAGE_KEY);

    // Backward compatibility: fallback to legacy key if exists
    if (!raw) {
      raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    }

    if (!raw) {
      return createInitialData();
    }

    const parsed: unknown = JSON.parse(raw);

    if (!isIronForgeData(parsed)) {
      console.warn("Invalid Stärke local data. Resetting.");

      return createInitialData();
    }

    if (parsed.exercises.length === 0) {
      parsed.exercises = STARTER_EXERCISES;
    }

    if (!parsed.routines || parsed.routines.length === 0) {
      parsed.routines = STARTER_ROUTINES;
    }

    if (!parsed.savedFoods || parsed.savedFoods.length === 0) {
      parsed.savedFoods = STARTER_FOODS;
    }

    if (!parsed.foodLogs) {
      parsed.foodLogs = [];
    }

    if (!parsed.bodyMetrics) {
      parsed.bodyMetrics = [];
    }

    if (!parsed.stepLogs) {
      parsed.stepLogs = [];
    }

    return parsed;
  } catch (error) {
    console.error("Failed to load Stärke data:", error);

    return createInitialData();
  }
}

export function saveData(data: IronForgeData): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error("Failed to save Stärke data:", error);
  }
}

export function clearData(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(STORAGE_KEY);
  window.localStorage.removeItem(LEGACY_STORAGE_KEY);
}

/**
 * Export entire app state, profile, routines, workouts, exercises, nutrition logs, and settings to JSON file
 */
export function exportJson(data: IronForgeData): void {
  const jsonString = JSON.stringify(data, null, 2);
  const blob = new Blob([jsonString], {
    type: "application/json",
  });

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  const dateStr = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `starke-backup-${dateStr}.json`;

  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  URL.revokeObjectURL(url);
}

/**
 * Parse and validate an uploaded backup JSON file
 */
export async function parseJsonFile(file: File): Promise<IronForgeData> {
  const text = await file.text();
  const parsed: unknown = JSON.parse(text);

  if (!isIronForgeData(parsed)) {
    throw new Error(
      "Invalid file format. Please upload a valid Stärke backup JSON file.",
    );
  }

  if (parsed.exercises.length === 0) {
    parsed.exercises = STARTER_EXERCISES;
  }

  if (!parsed.routines || parsed.routines.length === 0) {
    parsed.routines = STARTER_ROUTINES;
  }

  if (!parsed.savedFoods || parsed.savedFoods.length === 0) {
    parsed.savedFoods = STARTER_FOODS;
  }

  if (!parsed.foodLogs) {
    parsed.foodLogs = [];
  }

  if (!parsed.bodyMetrics) {
    parsed.bodyMetrics = [];
  }

  if (!parsed.stepLogs) {
    parsed.stepLogs = [];
  }

  return parsed;
}

/**
 * Merge incoming backup data with existing local data
 */
export function mergeData(
  current: IronForgeData,
  incoming: IronForgeData,
): IronForgeData {
  // Merge categories
  const catMap = new Map(current.categories.map((c) => [c.id, c]));
  incoming.categories.forEach((c) => catMap.set(c.id, c));

  // Merge exercises by name
  const exMap = new Map(
    current.exercises.map((e) => [e.name.trim().toLowerCase(), e]),
  );
  incoming.exercises.forEach((e) => exMap.set(e.name.trim().toLowerCase(), e));

  // Merge routines by ID
  const routineMap = new Map(current.routines.map((r) => [r.id, r]));
  incoming.routines.forEach((r) => routineMap.set(r.id, r));

  // Merge workouts by ID
  const workoutMap = new Map(current.workouts.map((w) => [w.id, w]));
  incoming.workouts.forEach((w) => workoutMap.set(w.id, w));

  // Merge saved foods
  const savedFoodMap = new Map(
    (current.savedFoods || STARTER_FOODS).map((f) => [
      f.name.trim().toLowerCase(),
      f,
    ]),
  );
  (incoming.savedFoods || []).forEach((f) =>
    savedFoodMap.set(f.name.trim().toLowerCase(), f),
  );

  // Merge food logs by ID
  const foodLogMap = new Map((current.foodLogs || []).map((l) => [l.id, l]));
  (incoming.foodLogs || []).forEach((l) => foodLogMap.set(l.id, l));

  // Merge body metrics by ID & date
  const bodyMetricMap = new Map(
    (current.bodyMetrics || []).map((m) => [m.id, m]),
  );
  (incoming.bodyMetrics || []).forEach((m) => bodyMetricMap.set(m.id, m));

  // Merge step logs by ID & date
  const stepLogMap = new Map((current.stepLogs || []).map((s) => [s.id, s]));
  (incoming.stepLogs || []).forEach((s) => stepLogMap.set(s.id, s));

  return {
    version: 1,
    profile: incoming.profile
      ? {
          ...(current.profile || {}),
          ...incoming.profile,
          nutritionGoals:
            incoming.profile.nutritionGoals ||
            current.profile?.nutritionGoals ||
            null,
        }
      : current.profile,
    categories: Array.from(catMap.values()),
    exercises: Array.from(exMap.values()),
    routines: Array.from(routineMap.values()),
    workouts: Array.from(workoutMap.values()),
    savedFoods: Array.from(savedFoodMap.values()),
    foodLogs: Array.from(foodLogMap.values()),
    bodyMetrics: Array.from(bodyMetricMap.values()),
    stepLogs: Array.from(stepLogMap.values()),
  };
}
