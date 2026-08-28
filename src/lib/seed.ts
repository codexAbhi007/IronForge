import { DEFAULT_CATEGORIES, STORAGE_KEY } from "./constants";
import { STARTER_EXERCISES } from "./starter-exercises";
import { STARTER_FOODS } from "./starter-foods";
import { STARTER_ROUTINES } from "./starter-routines";
import { STARTER_PROGRAMS } from "./starter-programs";
import type { ExerciseCategory, IronForgeData } from "./types";

export function createInitialData(): IronForgeData {
  const now = new Date().toISOString();

  const categories: ExerciseCategory[] = DEFAULT_CATEGORIES.map((name) => ({
    id: `category_${name.toLowerCase().replace(/\s+/g, "_")}`,
    name,
    isCustom: false,
    createdAt: now,
  }));

  return {
    version: 1,

    profile: null,

    categories,

    exercises: STARTER_EXERCISES,

    routines: STARTER_ROUTINES,

    programs: STARTER_PROGRAMS,

    workouts: [],

    foodLogs: [],

    savedFoods: STARTER_FOODS,

    bodyMetrics: [],

    stepLogs: [],
  };
}

export function isIronForgeData(value: unknown): value is IronForgeData {
  if (!value || typeof value !== "object") {
    return false;
  }

  const data = value as Partial<IronForgeData>;

  return (
    typeof data.version === "number" &&
    Array.isArray(data.categories) &&
    Array.isArray(data.exercises) &&
    Array.isArray(data.routines) &&
    Array.isArray(data.workouts)
  );
}

export { STORAGE_KEY };
