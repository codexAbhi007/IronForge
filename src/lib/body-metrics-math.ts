import type { ActivityLevel, BodyMetricEntry, Gender } from "./types";

export const ACTIVITY_LEVEL_OPTIONS: {
  key: ActivityLevel;
  label: string;
  multiplier: number;
  description: string;
}[] = [
  {
    key: "bmr",
    label: "Basal Metabolic Rate (BMR)",
    multiplier: 1.0,
    description: "Energy consumed at absolute rest",
  },
  {
    key: "sedentary",
    label: "Sedentary: little or no exercise",
    multiplier: 1.2,
    description: "Desk job, minimal physical activity",
  },
  {
    key: "light",
    label: "Light: exercise 1-3 times/week",
    multiplier: 1.375,
    description: "Light training or sports 1 to 3 days a week",
  },
  {
    key: "moderate",
    label: "Moderate: exercise 4-5 times/week",
    multiplier: 1.55,
    description: "Moderate workout routine 4 to 5 days a week",
  },
  {
    key: "active",
    label: "Active: daily exercise or intense exercise 3-4 times/week",
    multiplier: 1.725,
    description: "Daily exercise or high intensity training 3 to 4 days",
  },
  {
    key: "very_active",
    label: "Very Active: intense exercise 6-7 times/week",
    multiplier: 1.9,
    description: "Heavy exercise or sports nearly every single day",
  },
  {
    key: "extra_active",
    label: "Extra Active: very intense exercise daily, or physical job",
    multiplier: 2.0,
    description: "Endurance athletes or heavy labor job plus workout",
  },
];

/**
 * Calculate BMI = weight (kg) / (height (m))^2
 */
export function calculateBmi(weightKg: number, heightCm: number): number {
  if (weightKg <= 0 || heightCm <= 0) return 0;
  const heightM = heightCm / 100;
  return Math.round((weightKg / (heightM * heightM)) * 10) / 10;
}

export function getBmiCategory(bmi: number): {
  label: string;
  color: string;
  badgeClass: string;
} {
  if (bmi <= 0) {
    return {
      label: "Unknown",
      color: "text-muted-foreground",
      badgeClass: "bg-muted text-muted-foreground",
    };
  }
  if (bmi < 18.5) {
    return {
      label: "Underweight",
      color: "text-blue-500",
      badgeClass: "bg-blue-500/15 text-blue-600 border-blue-500/30",
    };
  }
  if (bmi < 25) {
    return {
      label: "Normal Weight",
      color: "text-emerald-500",
      badgeClass: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30",
    };
  }
  if (bmi < 30) {
    return {
      label: "Overweight",
      color: "text-amber-500",
      badgeClass: "bg-amber-500/15 text-amber-600 border-amber-500/30",
    };
  }
  if (bmi < 35) {
    return {
      label: "Obese Class I",
      color: "text-orange-500",
      badgeClass: "bg-orange-500/15 text-orange-600 border-orange-500/30",
    };
  }
  if (bmi < 40) {
    return {
      label: "Obese Class II",
      color: "text-rose-500",
      badgeClass: "bg-rose-500/15 text-rose-600 border-rose-500/30",
    };
  }
  return {
    label: "Obese Class III",
    color: "text-purple-500",
    badgeClass: "bg-purple-500/15 text-purple-600 border-purple-500/30",
  };
}

/**
 * Devine Formula for Ideal Body Weight (kg)
 * Men: 50.0 kg + 2.3 kg per inch over 5 feet (60 inches)
 * Women: 45.5 kg + 2.3 kg per inch over 5 feet (60 inches)
 */
export function calculateIdealBodyWeight(
  heightCm: number,
  gender: Gender | null | undefined,
): number {
  if (heightCm <= 0) return 0;
  const heightInches = heightCm / 2.54;
  const inchesOver60 = Math.max(0, heightInches - 60);

  const base = gender === "female" ? 45.5 : 50.0;
  const ibw = base + 2.3 * inchesOver60;
  return Math.round(ibw * 10) / 10;
}

/**
 * Mifflin-St Jeor BMR Equation (Standard Medical Baseline)
 * Men: 10 * weight(kg) + 6.25 * height(cm) - 5 * age(y) + 5
 * Women: 10 * weight(kg) + 6.25 * height(cm) - 5 * age(y) - 161
 */
export function calculateBmrMifflin(
  weightKg: number,
  heightCm: number,
  age: number,
  gender: Gender | null | undefined,
): number {
  if (weightKg <= 0 || heightCm <= 0) return 0;
  const safeAge = age > 0 ? age : 25;
  const genderModifier = gender === "female" ? -161 : 5;
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * safeAge + genderModifier;
  return Math.max(800, Math.round(bmr));
}

/**
 * Katch-McArdle Formula (Takes lean body mass / body fat % into account)
 * BMR = 370 + 21.6 * (Lean Body Mass in kg)
 */
export function calculateBmrKatchMcArdle(
  weightKg: number,
  bodyFatPercentage: number,
): number {
  if (weightKg <= 0 || bodyFatPercentage <= 0) return 0;
  const leanMassKg = weightKg * (1 - bodyFatPercentage / 100);
  const bmr = 370 + 21.6 * leanMassKg;
  return Math.max(800, Math.round(bmr));
}

/**
 * Calculate TDEE = BMR * Activity Multiplier
 */
export function calculateTdee(
  bmr: number,
  activityLevel: ActivityLevel = "moderate",
): number {
  const match = ACTIVITY_LEVEL_OPTIONS.find((a) => a.key === activityLevel);
  const multiplier = match ? match.multiplier : 1.55;
  return Math.round(bmr * multiplier);
}

/**
 * Derives comprehensive body composition metrics from available inputs
 */
export function deriveFullBodyMetrics(inputs: {
  weight: number;
  height?: number | null;
  age?: number | null;
  gender?: Gender | null;
  bodyFatPercentage?: number | null;
  muscleRate?: number | null;
  bodyWater?: number | null;
  boneMass?: number | null;
  subcutaneousFat?: number | null;
  visceralFat?: number | null;
}): Omit<BodyMetricEntry, "id" | "date" | "notes"> {
  const { weight, height, age, gender } = inputs;
  const safeHeight = height && height > 0 ? height : 175;
  const safeAge = age && age > 0 ? age : 25;

  const bmi = calculateBmi(weight, safeHeight);
  const bmiCategory = getBmiCategory(bmi);
  const idealBodyWeight = calculateIdealBodyWeight(safeHeight, gender);

  // Obesity grade = % deviation from ideal weight
  const obesityGrade =
    idealBodyWeight > 0
      ? Math.round(((weight - idealBodyWeight) / idealBodyWeight) * 100)
      : 0;

  // Body Fat % (default estimate based on BMI, age, gender if not provided)
  let bodyFat = inputs.bodyFatPercentage;
  if (!bodyFat || bodyFat <= 0) {
    const isMale = gender !== "female";
    // Deurenberg formula for body fat estimate from BMI
    const estimatedBf =
      1.2 * bmi + 0.23 * safeAge - 10.8 * (isMale ? 1 : 0) - 5.4;
    bodyFat = Math.max(5, Math.min(60, Math.round(estimatedBf * 10) / 10));
  }

  const fatMass = Math.round(weight * (bodyFat / 100) * 10) / 10;
  const weightWithoutFat = Math.round((weight - fatMass) * 10) / 10; // Lean body mass

  // Body Water % (standard average ~55-65% for men, ~50-60% for women, derived from lean mass)
  let bodyWater = inputs.bodyWater;
  if (!bodyWater || bodyWater <= 0) {
    bodyWater =
      Math.round(((weightWithoutFat * 0.73) / weight) * 100 * 10) / 10;
    bodyWater = Math.max(35, Math.min(75, bodyWater));
  }
  const waterWeight = Math.round(weight * (bodyWater / 100) * 10) / 10;

  // Muscle Rate % & Muscle Mass (kg)
  let muscleRate = inputs.muscleRate;
  if (!muscleRate || muscleRate <= 0) {
    muscleRate =
      Math.round(((weightWithoutFat * 0.76) / weight) * 100 * 10) / 10;
  }
  const muscleMass = Math.round(weight * (muscleRate / 100) * 10) / 10;
  const skeletalMuscleMass = Math.round(muscleMass * 0.65 * 10) / 10;

  // Bone mass estimate (usually 2.5kg - 3.5kg based on lean mass)
  let boneMass = inputs.boneMass;
  if (!boneMass || boneMass <= 0) {
    boneMass = Math.round(weightWithoutFat * 0.055 * 10) / 10;
  }

  // Protein Mass % (standard ~16-20% of lean mass)
  const proteinMass =
    Math.round(((weightWithoutFat * 0.2) / weight) * 100 * 10) / 10;

  // Subcutaneous fat %
  let subcutaneousFat = inputs.subcutaneousFat;
  if (!subcutaneousFat || subcutaneousFat <= 0) {
    subcutaneousFat = Math.round(bodyFat * 0.85 * 10) / 10;
  }

  // Visceral fat rating (1-20 scale)
  let visceralFat = inputs.visceralFat;
  if (!visceralFat || visceralFat <= 0) {
    if (bmi < 25) visceralFat = Math.max(1, Math.round(bodyFat / 3));
    else if (bmi < 30) visceralFat = Math.round(bodyFat / 2.2);
    else visceralFat = Math.min(20, Math.round(bodyFat / 1.8));
  }

  // BMR Calculation
  const bmr = calculateBmrMifflin(weight, safeHeight, safeAge, gender);

  // Body Score Calculation (0-100 holistic rating)
  let bodyScore = 80;
  if (bmi >= 18.5 && bmi <= 24.9) bodyScore += 10;
  else if (bmi >= 25 && bmi < 30) bodyScore -= 5;
  else if (bmi >= 30) bodyScore -= 15;

  if (gender === "female") {
    if (bodyFat >= 18 && bodyFat <= 24) bodyScore += 10;
    else if (bodyFat > 32) bodyScore -= 10;
  } else {
    if (bodyFat >= 10 && bodyFat <= 17) bodyScore += 10;
    else if (bodyFat > 25) bodyScore -= 10;
  }

  if (bodyWater >= 50) bodyScore += 5;
  if (muscleRate >= 70) bodyScore += 5;
  bodyScore = Math.max(30, Math.min(100, Math.round(bodyScore)));

  return {
    weight,
    height: safeHeight,
    bmi,
    bodyFatPercentage: bodyFat,
    muscleRate,
    bodyWater,
    waterWeight,
    boneMass,
    bmr,
    subcutaneousFat,
    proteinMass,
    muscleMass,
    weightWithoutFat,
    obesityLevel: bmiCategory.label,
    obesityGrade,
    skeletalMuscleMass,
    idealBodyWeight,
    fatMass,
    bodyScore,
    visceralFat,
  };
}

/**
 * Calorie deficit & surplus tiers from TDEE
 */
export interface CalorieTargets {
  maintenance: number;
  mildWeightLoss: number; // -250 kcal (0.25 kg/week)
  weightLoss: number; // -500 kcal (0.5 kg/week)
  extremeWeightLoss: number; // -1000 kcal (1 kg/week)
  mildWeightGain: number; // +250 kcal (0.25 kg/week)
  weightGain: number; // +500 kcal (0.5 kg/week)
  fastBulking: number; // +1000 kcal (1 kg/week)
}

export function calculateCalorieTargets(tdee: number): CalorieTargets {
  return {
    maintenance: tdee,
    mildWeightLoss: Math.max(1200, tdee - 250),
    weightLoss: Math.max(1200, tdee - 500),
    extremeWeightLoss: Math.max(1000, tdee - 1000),
    mildWeightGain: tdee + 250,
    weightGain: tdee + 500,
    fastBulking: tdee + 1000,
  };
}

export type MacroSplitType =
  | "balanced"
  | "high_protein"
  | "low_carb"
  | "keto"
  | "custom";

export function calculateMacroDistribution(
  calories: number,
  type: MacroSplitType = "high_protein",
  customRatio = { proteinPct: 35, carbsPct: 40, fatPct: 25 },
): {
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  proteinCalories: number;
  carbsCalories: number;
  fatCalories: number;
  proteinPct: number;
  carbsPct: number;
  fatPct: number;
} {
  let pPct = 35;
  let cPct = 40;
  let fPct = 25;

  if (type === "balanced") {
    pPct = 30;
    cPct = 40;
    fPct = 30;
  } else if (type === "high_protein") {
    pPct = 40;
    cPct = 35;
    fPct = 25;
  } else if (type === "low_carb") {
    pPct = 40;
    cPct = 20;
    fPct = 40;
  } else if (type === "keto") {
    pPct = 25;
    cPct = 5;
    fPct = 70;
  } else if (type === "custom") {
    pPct = customRatio.proteinPct;
    cPct = customRatio.carbsPct;
    fPct = customRatio.fatPct;
  }

  const proteinCalories = Math.round((calories * pPct) / 100);
  const carbsCalories = Math.round((calories * cPct) / 100);
  const fatCalories = Math.round((calories * fPct) / 100);

  const proteinGrams = Math.round(proteinCalories / 4);
  const carbsGrams = Math.round(carbsCalories / 4);
  const fatGrams = Math.round(fatCalories / 9);

  return {
    proteinGrams,
    carbsGrams,
    fatGrams,
    proteinCalories,
    carbsCalories,
    fatCalories,
    proteinPct: pPct,
    carbsPct: cPct,
    fatPct: fPct,
  };
}

/**
 * Energy Converter: 1 kcal = 4.1868 kJ
 */
export function kcalToKj(kcal: number): number {
  return Math.round(kcal * 4.1868 * 10) / 10;
}

export function kjToKcal(kj: number): number {
  return Math.round((kj / 4.1868) * 10) / 10;
}

/**
 * 1-Rep Max (1RM) Estimations
 */
export function calculateOneRepMax(
  weightLifted: number,
  reps: number,
): {
  brzycki: number;
  epley: number;
  lander: number;
  wathan: number;
  average: number;
  percentages: { pct: number; weight: number; repsEstimated: number }[];
} {
  if (reps <= 1) {
    return {
      brzycki: weightLifted,
      epley: weightLifted,
      lander: weightLifted,
      wathan: weightLifted,
      average: weightLifted,
      percentages: [100, 95, 90, 85, 80, 75, 70, 65, 60].map((pct) => ({
        pct,
        weight: Math.round((weightLifted * pct) / 100),
        repsEstimated:
          pct === 100 ? 1 : pct >= 90 ? 3 : pct >= 80 ? 7 : pct >= 70 ? 10 : 15,
      })),
    };
  }

  const brzycki = weightLifted * (36 / (37 - reps));
  const epley = weightLifted * (1 + 0.0333 * reps);
  const lander = (100 * weightLifted) / (101.3 - 2.67123 * reps);
  const wathan = (100 * weightLifted) / (48.8 + 53.8 * Math.exp(-0.075 * reps));

  const average =
    Math.round(((brzycki + epley + lander + wathan) / 4) * 10) / 10;

  const percentages = [100, 95, 90, 85, 80, 75, 70, 65, 60].map((pct) => ({
    pct,
    weight: Math.round((average * pct) / 100),
    repsEstimated:
      pct === 100 ? 1 : pct >= 90 ? 3 : pct >= 80 ? 7 : pct >= 70 ? 10 : 15,
  }));

  return {
    brzycki: Math.round(brzycki * 10) / 10,
    epley: Math.round(epley * 10) / 10,
    lander: Math.round(lander * 10) / 10,
    wathan: Math.round(wathan * 10) / 10,
    average,
    percentages,
  };
}
