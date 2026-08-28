export type UnitSystem = "metric" | "imperial";

export type WeekStartsOn = "monday" | "sunday";

export type Gender = "male" | "female" | "non_binary" | "prefer_not_to_say";

export type Goal =
  | "build_muscle"
  | "gain_strength"
  | "lose_fat"
  | "improve_fitness"
  | "increase_endurance"
  | "maintain_weight"
  | "general_health";

export type ExerciseType =
  | "weight_reps"
  | "weight_time"
  | "distance_time"
  | "weight_distance"
  | "weight_reps_distance"
  | "weight_only"
  | "reps_only"
  | "time_only"
  | "distance_only";

export type SetType = "normal" | "warmup" | "failure" | "dropset" | "custom";

export interface UserProfile {
  firstName: string;

  /**
   * Canonical storage units:
   * weight      -> kilograms
   * height      -> centimeters
   * goalWeight  -> kilograms
   */
  weight: number | null;
  height: number | null;
  age: number | null;

  unitSystem: UnitSystem;
  weekStartsOn: WeekStartsOn;
  gender: Gender | null;

  goals: Goal[];

  goalWeight: number | null;
  dailySteps: number | null;

  /**
   * Home gym / Fitness center name
   */
  gymName?: string | null;

  /**
   * Gym Entry / Exit QR payload strings
   */
  entryQrPayload?: string | null;
  exitQrPayload?: string | null;

  /**
   * Active Gym session check-in
   */
  activeGymSession?: {
    workoutId?: string | null;
    checkInTime: string;
    routineId?: string | null;
    routineDayId?: string | null;
    workoutName?: string | null;
    currentExerciseIndex?: number | null;
    exercises?: WorkoutExercise[] | null;
  } | null;

  nutritionGoals?: NutritionGoals | null;
  activityLevel?: ActivityLevel | null;
  bodyFatPercentage?: number | null;
}
export interface ExerciseCategory {
  id: string;
  name: string;
  isCustom: boolean;
  createdAt: string;
}

export interface Exercise {
  id: string;
  name: string;

  categoryId: string;
  notes: string;

  type: ExerciseType;

  isMachine: boolean;

  /**
   * Optional description for machines where the gym
   * doesn't expose meaningful plate weights.
   *
   * Example:
   * "Evost Fitness IWON Pro"
   */
  machineName: string;

  /**
   * Exercise demonstration images
   */
  images?: string[];

  /**
   * Step-by-step instructions
   */
  instructions?: string[];

  /**
   * Target equipment
   */
  equipment?: string | null;

  /**
   * Primary target muscles
   */
  primaryMuscles?: string[];

  /**
   * Secondary supporting muscles
   */
  secondaryMuscles?: string[];

  /**
   * Movement force type
   */
  force?: "push" | "pull" | "static" | null;

  /**
   * Difficulty level
   */
  level?: "beginner" | "intermediate" | "expert" | null;

  /**
   * Compound vs Isolation mechanic
   */
  mechanic?: "compound" | "isolation" | null;

  createdAt: string;
  updatedAt: string;
}

export interface PlannedSet {
  id: string;

  setType: SetType;
  customSetName: string;

  targetWeight: number | null;
  targetPin?: number | null;
  targetReps: number | null;
  targetTimeMinutes?: number | null;
  targetTimeSeconds?: number | null;
  targetDistance: number | null;

  restSeconds: number | null;
}

export interface RoutineExercise {
  id: string;

  exerciseId: string;

  order: number;

  notes: string;

  supersetGroupId: string | null;

  sets: PlannedSet[];
}

export interface RoutineDay {
  id: string;

  name: string;
  notes: string;

  order: number;

  exercises: RoutineExercise[];
}

export type DayOfWeek =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

export interface Routine {
  id: string;

  name: string;
  notes: string;

  isActive?: boolean;
  schedule?: Record<DayOfWeek, string | null>;

  days: RoutineDay[];

  createdAt: string;
  updatedAt: string;
}

export interface ProgramWeek {
  weekNumber: number; // 1, 2, 3...
  name?: string; // e.g. "Week 1: Accumulation Phase", "Week 5: Deload Week"
  routineId: string | null; // Selected routine ID for this week
  focus?: string; // e.g. "Hypertrophy focus", "Max strength", "Deload & Active Recovery"
  notes?: string;
}

export interface Program {
  id: string;
  name: string;
  description: string;
  durationWeeks: number; // e.g. 4, 8, 10, 12, 16
  focus?: string; // e.g. "Hypertrophy", "Strength", "Powerbuilding", "Recomp", "Fat Loss"
  isActive?: boolean;
  startDate?: string | null; // YYYY-MM-DD
  currentWeekNumber?: number; // 1-indexed (1 to durationWeeks)
  weeks: ProgramWeek[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkoutSet {
  id: string;

  setType: SetType;
  customSetName: string;

  completed: boolean;

  weight: number | null;
  reps: number | null;
  timeMinutes?: number | null;
  timeSeconds: number | null;
  distance: number | null;

  /**
   * Machine pin / stack selector.
   *
   * Example:
   * pin = 8
   */
  pin: number | null;

  notes: string;
}

export interface WorkoutExercise {
  id: string;

  exerciseId: string;

  order: number;

  supersetGroupId: string | null;

  notes: string;

  sets: WorkoutSet[];
}

export interface Workout {
  id: string;

  date: string;

  name: string;

  notes: string;

  routineId: string | null;
  routineDayId: string | null;

  startedAt: string | null;
  completedAt: string | null;

  startTime?: string | null;
  endTime?: string | null;
  place?: string | null;

  checkInTime?: string | null;
  checkOutTime?: string | null;
  durationMinutes?: number | null;
  isAttendanceOnly?: boolean;

  exercises: WorkoutExercise[];
}

export interface NutritionGoals {
  targetCalories: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
  targetWaterMl?: number;
}

export interface FoodItem {
  id: string;
  foodId?: string;
  name: string;
  brand?: string;
  servingSize: number;
  servingUnit: string;
  servings: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number | null;
}

export interface LoggedMeal {
  id: string;
  name: string;
  time: string;
  tags: string[];
  notes?: string;
  items: FoodItem[];
}

export interface FoodLogDay {
  id: string;
  date: string; // YYYY-MM-DD
  meals: LoggedMeal[];
  waterMl?: number;
  notes?: string;
}

export interface SavedFood {
  id: string;
  name: string;
  brand?: string;
  category?: string;
  servingSize: number;
  servingUnit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number | null;
  isStarter?: boolean;
}

export type ActivityLevel =
  | "bmr"
  | "sedentary"
  | "light"
  | "moderate"
  | "active"
  | "very_active"
  | "extra_active";

export interface BodyMetricEntry {
  id: string;
  date: string; // YYYY-MM-DD
  weight: number; // kg
  height?: number | null; // cm
  bmi?: number | null;
  bodyFatPercentage?: number | null; // %
  muscleRate?: number | null; // %
  bodyWater?: number | null; // %
  waterWeight?: number | null; // kg
  boneMass?: number | null; // kg
  bmr?: number | null; // kcal
  subcutaneousFat?: number | null; // %
  proteinMass?: number | null; // %
  muscleMass?: number | null; // kg
  weightWithoutFat?: number | null; // Lean Body Mass (kg)
  obesityLevel?: string | null; // Underweight, Normal, Overweight, Obese I/II/III
  obesityGrade?: number | null; // percentage relative to normal
  skeletalMuscleMass?: number | null; // kg
  idealBodyWeight?: number | null; // kg
  fatMass?: number | null; // kg
  bodyScore?: number | null; // 0-100 composition score
  visceralFat?: number | null; // rating 1-20
  notes?: string | null;
}

export interface DailyStepEntry {
  id: string;
  date: string; // YYYY-MM-DD
  steps: number;
  distanceKm?: number | null;
  caloriesBurned?: number | null;
  activeMinutes?: number | null;
  notes?: string | null;
}

export interface StarkeData {
  version: number;
  profile: UserProfile | null;
  categories: ExerciseCategory[];
  exercises: Exercise[];
  routines: Routine[];
  workouts: Workout[];
  foodLogs?: FoodLogDay[];
  savedFoods?: SavedFood[];
  bodyMetrics?: BodyMetricEntry[];
  stepLogs?: DailyStepEntry[];
  programs?: Program[];
}

export type IronForgeData = StarkeData;
