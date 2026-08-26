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
    checkInTime: string;
    routineId?: string | null;
    routineDayId?: string | null;
    workoutName?: string | null;
  } | null;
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
  targetTimeSeconds: number | null;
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

export interface WorkoutSet {
  id: string;

  setType: SetType;
  customSetName: string;

  completed: boolean;

  weight: number | null;
  reps: number | null;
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

export interface IronForgeData {
  version: number;

  profile: UserProfile | null;

  categories: ExerciseCategory[];

  exercises: Exercise[];

  routines: Routine[];

  workouts: Workout[];
}
