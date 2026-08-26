import type { ExerciseType, Goal } from "./types";

export const APP_NAME = "Stärke";
export const APP_TAGLINE = "Forged in Strength";
export const APP_MEANING = "Strength (German)";

export const APP_VERSION = "0.1.0";

export const STORAGE_KEY = "starke:v1";
export const LEGACY_STORAGE_KEY = "iron-forge:v1";

export const DEFAULT_CATEGORIES = [
  "Chest",
  "Back",
  "Shoulders",
  "Biceps",
  "Triceps",
  "Legs",
  "Glutes",
  "Abs",
  "Calves",
  "Forearms",
  "Cardio",
  "Full Body",
  "Other",
] as const;

export const GOAL_OPTIONS: {
  id: Goal;
  label: string;
  description: string;
}[] = [
  {
    id: "build_muscle",
    label: "Build Muscle",
    description: "Increase muscle size and hypertrophy.",
  },
  {
    id: "gain_strength",
    label: "Gain Strength",
    description: "Get stronger on your main lifts.",
  },
  {
    id: "lose_fat",
    label: "Lose Fat",
    description: "Reduce body fat while preserving muscle.",
  },
  {
    id: "improve_fitness",
    label: "Improve Fitness",
    description: "Become fitter and more active overall.",
  },
  {
    id: "increase_endurance",
    label: "Increase Endurance",
    description: "Improve work capacity and stamina.",
  },
  {
    id: "maintain_weight",
    label: "Maintain Weight",
    description: "Maintain your current body weight.",
  },
  {
    id: "general_health",
    label: "General Health",
    description: "Train for long-term health and wellbeing.",
  },
];

export const EXERCISE_TYPE_OPTIONS: {
  value: ExerciseType;
  label: string;
}[] = [
  {
    value: "weight_reps",
    label: "Weight + Reps",
  },
  {
    value: "weight_time",
    label: "Weight + Time",
  },
  {
    value: "distance_time",
    label: "Distance + Time",
  },
  {
    value: "weight_distance",
    label: "Weight + Distance",
  },
  {
    value: "weight_reps_distance",
    label: "Weight + Reps + Distance",
  },
  {
    value: "weight_only",
    label: "Weight Only",
  },
  {
    value: "reps_only",
    label: "Reps Only",
  },
  {
    value: "time_only",
    label: "Time Only",
  },
  {
    value: "distance_only",
    label: "Distance Only",
  },
];
