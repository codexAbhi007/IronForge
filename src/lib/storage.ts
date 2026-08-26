import { STORAGE_KEY } from "./constants";
import { createInitialData, isIronForgeData } from "./seed";
import { STARTER_EXERCISES } from "./starter-exercises";
import type { IronForgeData } from "./types";

export function loadData(): IronForgeData {
  if (typeof window === "undefined") {
    return createInitialData();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);

    if (!raw) {
      return createInitialData();
    }

    const parsed: unknown = JSON.parse(raw);

    if (!isIronForgeData(parsed)) {
      console.warn("Invalid Iron Forge local data. Resetting.");

      return createInitialData();
    }

    if (parsed.exercises.length === 0) {
      parsed.exercises = STARTER_EXERCISES;
    }

    return parsed;
  } catch (error) {
    console.error("Failed to load Iron Forge data:", error);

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
    console.error("Failed to save Iron Forge data:", error);
  }
}

export function clearData(): void {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(STORAGE_KEY);
}

/**
 * Export entire app state, profile, routines, workouts, exercises, and settings to JSON file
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
  anchor.download = `iron-forge-backup-${dateStr}.json`;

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
      "Invalid file format. Please upload a valid Iron Forge backup JSON file.",
    );
  }

  if (parsed.exercises.length === 0) {
    parsed.exercises = STARTER_EXERCISES;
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
  incoming.exercises.forEach((e) =>
    exMap.set(e.name.trim().toLowerCase(), e),
  );

  // Merge routines by ID
  const routineMap = new Map(current.routines.map((r) => [r.id, r]));
  incoming.routines.forEach((r) => routineMap.set(r.id, r));

  // Merge workouts by ID
  const workoutMap = new Map(current.workouts.map((w) => [w.id, w]));
  incoming.workouts.forEach((w) => workoutMap.set(w.id, w));

  return {
    version: 1,
    profile: incoming.profile || current.profile,
    categories: Array.from(catMap.values()),
    exercises: Array.from(exMap.values()),
    routines: Array.from(routineMap.values()),
    workouts: Array.from(workoutMap.values()),
  };
}
