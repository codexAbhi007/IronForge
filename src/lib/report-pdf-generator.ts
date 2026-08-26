import { jsPDF } from "jspdf";
import type { BodyMetricEntry, IronForgeData } from "./types";

export function exportFitnessReportToPdf(
  data: IronForgeData,
  currentMetrics?: BodyMetricEntry | null,
) {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const profile = data.profile;
  const metrics =
    currentMetrics || (data.bodyMetrics && data.bodyMetrics[0]) || null;

  // Palette
  const PRIMARY = [15, 23, 42]; // Slate 900
  const ACCENT = [249, 115, 22]; // Orange 500
  const SECONDARY = [59, 130, 246]; // Blue 500
  const TEXT_DARK = [30, 41, 59];
  const TEXT_MUTED = [100, 116, 139];
  const BORDER = [226, 232, 240];

  let y = 18;

  // Header Banner
  doc.setFillColor(PRIMARY[0], PRIMARY[1], PRIMARY[2]);
  doc.rect(0, 0, 210, 24, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text("IRON FORGE | COMPREHENSIVE FITNESS REPORT", 14, 15);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  const todayStr = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  doc.text(`Generated: ${todayStr}`, 160, 15);

  y = 34;

  // Athlete Profile Summary Box
  doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, y, 182, 28, 3, 3, "FD");

  doc.setTextColor(TEXT_DARK[0], TEXT_DARK[1], TEXT_DARK[2]);
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text(`Athlete: ${profile?.firstName || "Athlete"}`, 18, y + 8);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(TEXT_MUTED[0], TEXT_MUTED[1], TEXT_MUTED[2]);

  const genderStr = profile?.gender
    ? profile.gender.toUpperCase()
    : "NOT SPECIFIED";
  const heightStr = profile?.height ? `${profile.height} cm` : "Not specified";
  const ageStr = profile?.age ? `${profile.age} yrs` : "Not specified";
  const weightStr = metrics
    ? `${metrics.weight} kg`
    : profile?.weight
      ? `${profile.weight} kg`
      : "—";

  doc.text(
    `Age: ${ageStr}   |   Gender: ${genderStr}   |   Height: ${heightStr}   |   Weight: ${weightStr}`,
    18,
    y + 15,
  );
  doc.text(
    `Gym Center: ${profile?.gymName || "Iron Forge Facility"}   |   Total Logged Workouts: ${data.workouts.length}`,
    18,
    y + 22,
  );

  y += 36;

  // Section 1: Body Composition & Physiological Analysis
  doc.setTextColor(ACCENT[0], ACCENT[1], ACCENT[2]);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("1. BODY COMPOSITION & PHYSIOLOGICAL METRICS", 14, y);

  y += 6;

  const metricCards = [
    {
      label: "BMI",
      val: metrics?.bmi ? `${metrics.bmi}` : "—",
      sub: metrics?.obesityLevel || "Normal",
    },
    {
      label: "BODY FAT",
      val: metrics?.bodyFatPercentage ? `${metrics.bodyFatPercentage}%` : "—",
      sub: `Fat Mass: ${metrics?.fatMass || "—"} kg`,
    },
    {
      label: "MUSCLE RATE",
      val: metrics?.muscleRate ? `${metrics.muscleRate}%` : "—",
      sub: `Muscle: ${metrics?.muscleMass || "—"} kg`,
    },
    {
      label: "LEAN MASS",
      val: metrics?.weightWithoutFat ? `${metrics.weightWithoutFat} kg` : "—",
      sub: "Weight without fat",
    },
    {
      label: "BODY WATER",
      val: metrics?.bodyWater ? `${metrics.bodyWater}%` : "—",
      sub: `Water: ${metrics?.waterWeight || "—"} kg`,
    },
    {
      label: "BMR (METABOLIC)",
      val: metrics?.bmr ? `${metrics.bmr} kcal` : "—",
      sub: "Basal burn rate",
    },
    {
      label: "SKELETAL MUSCLE",
      val: metrics?.skeletalMuscleMass
        ? `${metrics.skeletalMuscleMass} kg`
        : "—",
      sub: "Functional tissue",
    },
    {
      label: "BONE MASS",
      val: metrics?.boneMass ? `${metrics.boneMass} kg` : "—",
      sub: "Mineral bone mass",
    },
    {
      label: "BODY SCORE",
      val: metrics?.bodyScore ? `${metrics.bodyScore} / 100` : "85 / 100",
      sub: "Holistic rating",
    },
  ];

  let cardX = 14;
  let cardY = y;
  const cardW = 58;
  const cardH = 20;

  metricCards.forEach((card, idx) => {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
    doc.roundedRect(cardX, cardY, cardW, cardH, 2, 2, "FD");

    doc.setFontSize(7.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(TEXT_MUTED[0], TEXT_MUTED[1], TEXT_MUTED[2]);
    doc.text(card.label, cardX + 4, cardY + 5.5);

    doc.setFontSize(11);
    doc.setTextColor(PRIMARY[0], PRIMARY[1], PRIMARY[2]);
    doc.text(card.val, cardX + 4, cardY + 12);

    doc.setFontSize(6.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(TEXT_MUTED[0], TEXT_MUTED[1], TEXT_MUTED[2]);
    doc.text(card.sub, cardX + 4, cardY + 17);

    if ((idx + 1) % 3 === 0) {
      cardX = 14;
      cardY += cardH + 3;
    } else {
      cardX += cardW + 4;
    }
  });

  y = cardY + 6;

  // Section 2: Daily Nutrition & Caloric Targets
  doc.setTextColor(SECONDARY[0], SECONDARY[1], SECONDARY[2]);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("2. NUTRITION & MACRO TARGETS", 14, y);

  y += 6;

  const nutritionGoals = profile?.nutritionGoals || {
    targetCalories: 2200,
    targetProtein: 150,
    targetCarbs: 220,
    targetFat: 65,
    targetWaterMl: 3000,
  };

  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, y, 182, 22, 2, 2, "FD");

  doc.setFontSize(9);
  doc.setTextColor(TEXT_DARK[0], TEXT_DARK[1], TEXT_DARK[2]);
  doc.setFont("helvetica", "bold");

  doc.text(
    `Daily Calorie Goal: ${nutritionGoals.targetCalories} kcal`,
    20,
    y + 8,
  );
  doc.text(`Target Protein: ${nutritionGoals.targetProtein} g`, 85, y + 8);
  doc.text(
    `Target Water: ${nutritionGoals.targetWaterMl || 3000} ml`,
    145,
    y + 8,
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(TEXT_MUTED[0], TEXT_MUTED[1], TEXT_MUTED[2]);
  doc.text(
    `Target Carbohydrates: ${nutritionGoals.targetCarbs} g   |   Target Fats: ${nutritionGoals.targetFat} g`,
    20,
    y + 16,
  );

  y += 30;

  // Section 3: Historical Body Metrics Log (Recent 8 Entries)
  doc.setTextColor(PRIMARY[0], PRIMARY[1], PRIMARY[2]);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("3. RECENT BODY COMPOSITION LOG HISTORY", 14, y);

  y += 6;

  const logEntries = (data.bodyMetrics || []).slice(0, 8);

  if (logEntries.length === 0) {
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(TEXT_MUTED[0], TEXT_MUTED[1], TEXT_MUTED[2]);
    doc.text("No historical body metric entries logged yet.", 14, y + 5);
    y += 15;
  } else {
    // Table Header
    doc.setFillColor(PRIMARY[0], PRIMARY[1], PRIMARY[2]);
    doc.rect(14, y, 182, 7, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "bold");

    doc.text("Date", 18, y + 5);
    doc.text("Weight", 45, y + 5);
    doc.text("BMI", 70, y + 5);
    doc.text("Body Fat %", 95, y + 5);
    doc.text("Muscle %", 125, y + 5);
    doc.text("Lean Mass", 155, y + 5);
    doc.text("Score", 180, y + 5);

    y += 7;

    logEntries.forEach((entry, i) => {
      if (i % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(14, y, 182, 6.5, "F");
      }
      doc.setDrawColor(BORDER[0], BORDER[1], BORDER[2]);
      doc.line(14, y + 6.5, 196, y + 6.5);

      doc.setTextColor(TEXT_DARK[0], TEXT_DARK[1], TEXT_DARK[2]);
      doc.setFontSize(7.5);
      doc.setFont("helvetica", "normal");

      doc.text(entry.date, 18, y + 4.5);
      doc.text(`${entry.weight} kg`, 45, y + 4.5);
      doc.text(`${entry.bmi || "—"}`, 70, y + 4.5);
      doc.text(
        entry.bodyFatPercentage ? `${entry.bodyFatPercentage}%` : "—",
        95,
        y + 4.5,
      );
      doc.text(entry.muscleRate ? `${entry.muscleRate}%` : "—", 125, y + 4.5);
      doc.text(
        entry.weightWithoutFat ? `${entry.weightWithoutFat} kg` : "—",
        155,
        y + 4.5,
      );
      doc.text(entry.bodyScore ? `${entry.bodyScore}` : "—", 180, y + 4.5);

      y += 6.5;
    });
  }

  // Footer Note
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFontSize(7.5);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(TEXT_MUTED[0], TEXT_MUTED[1], TEXT_MUTED[2]);
  doc.text(
    "Iron Forge Fitness Platform · Designed for high performance athlete tracking and body composition analytics.",
    14,
    pageHeight - 8,
  );

  const dateStr = new Date().toISOString().slice(0, 10);
  doc.save(`iron-forge-fitness-report-${dateStr}.pdf`);
}
