import type { ExerciseType } from "@/lib/types";

export interface ExerciseTrackingFlags {
  hasWeight: boolean;
  hasReps: boolean;
  hasTime: boolean;
  hasDistance: boolean;
}

export function getExerciseTrackingFlags(type?: ExerciseType | null): ExerciseTrackingFlags {
  switch (type) {
    case "time_only":
      return { hasWeight: false, hasReps: false, hasTime: true, hasDistance: false };
    case "reps_only":
      return { hasWeight: false, hasReps: true, hasTime: false, hasDistance: false };
    case "weight_only":
      return { hasWeight: true, hasReps: false, hasTime: false, hasDistance: false };
    case "distance_only":
      return { hasWeight: false, hasReps: false, hasTime: false, hasDistance: true };
    case "distance_time":
      return { hasWeight: false, hasReps: false, hasTime: true, hasDistance: true };
    case "weight_time":
      return { hasWeight: true, hasReps: false, hasTime: true, hasDistance: false };
    case "weight_distance":
      return { hasWeight: true, hasReps: false, hasTime: false, hasDistance: true };
    case "weight_reps_distance":
      return { hasWeight: true, hasReps: true, hasTime: false, hasDistance: true };
    case "weight_reps":
    default:
      return { hasWeight: true, hasReps: true, hasTime: false, hasDistance: false };
  }
}
