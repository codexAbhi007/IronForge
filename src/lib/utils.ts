import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function createId(prefix = "id"): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

export function todayKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function formatDate(
  value: string,
  options?: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...options,
  }).format(new Date(value));
}

/* ---------- Unit conversion ---------- */

export function kgToLb(kg: number): number {
  return kg * 2.2046226218;
}

export function lbToKg(lb: number): number {
  return lb / 2.2046226218;
}

export function cmToInches(cm: number): number {
  return cm / 2.54;
}

export function inchesToCm(inches: number): number {
  return inches * 2.54;
}

export function round(value: number, decimals = 1): number {
  const multiplier = 10 ** decimals;

  return Math.round(value * multiplier) / multiplier;
}

export function cmToFeetAndInches(cm: number): {
  feet: number;
  inches: number;
} {
  const totalInches = cmToInches(cm);

  const feet = Math.floor(totalInches / 12);

  const inches = round(totalInches % 12, 1);

  return {
    feet,
    inches,
  };
}

export function feetAndInchesToCm(
  feet: number,
  inches: number,
): number {
  return inchesToCm(feet * 12 + inches);
}