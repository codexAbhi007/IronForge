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

export function exportJson(data: IronForgeData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });

  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = `iron-forge-backup-${new Date()
    .toISOString()
    .slice(0, 10)}.json`;

  document.body.appendChild(anchor);

  anchor.click();

  anchor.remove();

  URL.revokeObjectURL(url);
}
