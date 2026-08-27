import jsPDF from "jspdf";
import type { DayOfWeek, Exercise, Routine, UserProfile } from "./types";
import { getExerciseTrackingFlags } from "./exercise-tracking";

interface ExportRoutinePdfOptions {
  routine: Routine;
  exercises: Exercise[];
  profile?: UserProfile | null;
}

const DAYS_ORDER: { key: DayOfWeek; label: string; short: string }[] = [
  { key: "monday", label: "Monday", short: "Mon" },
  { key: "tuesday", label: "Tuesday", short: "Tue" },
  { key: "wednesday", label: "Wednesday", short: "Wed" },
  { key: "thursday", label: "Thursday", short: "Thu" },
  { key: "friday", label: "Friday", short: "Fri" },
  { key: "saturday", label: "Saturday", short: "Sat" },
  { key: "sunday", label: "Sunday", short: "Sun" },
];

export async function exportRoutineToPdf({
  routine,
  exercises,
  profile,
}: ExportRoutinePdfOptions): Promise<void> {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  let y = margin;
  const unit = profile?.unitSystem === "imperial" ? "lb" : "kg";

  // Helper: check page break
  const checkPageBreak = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 16) {
      doc.addPage();
      y = margin;
      drawHeaderWatermark();
    }
  };

  const drawHeaderWatermark = () => {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(160, 160, 160);
    doc.text("STÄRKE TRAINING SPLIT", margin, 9);
    doc.text(routine.name, pageWidth - margin, 9, { align: "right" });
    doc.setDrawColor(230, 230, 230);
    doc.line(margin, 10.5, pageWidth - margin, 10.5);
  };

  // --- TOP HEADER BANNER ---
  doc.setFillColor(24, 24, 27); // Zinc 900
  doc.roundedRect(margin, y, contentWidth, 24, 3, 3, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(249, 115, 22); // Orange 500
  doc.text("STÄRKE TRAINING LOG", margin + 5, y + 8);

  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text(routine.name, margin + 5, y + 15);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(200, 200, 200);

  const athleteStr = [
    profile?.firstName ? `Athlete: ${profile.firstName}` : null,
    profile?.gymName ? `Gym: ${profile.gymName}` : null,
    `Units: ${unit}`,
    `Generated: ${new Date().toLocaleDateString()}`,
  ]
    .filter(Boolean)
    .join("  |  ");

  doc.text(athleteStr, margin + 5, y + 20);
  y += 28;

  // --- ROUTINE NOTES ---
  if (routine.notes) {
    checkPageBreak(12);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    const splitNotes = doc.splitTextToSize(
      `Notes: "${routine.notes}"`,
      contentWidth,
    );
    doc.text(splitNotes, margin, y);
    y += splitNotes.length * 4.5 + 2;
  }

  // --- WEEKLY SCHEDULE SUMMARY ---
  if (routine.schedule) {
    checkPageBreak(22);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text("WEEKLY SCHEDULE", margin, y);
    y += 4;

    const colWidth = contentWidth / 7;
    const boxHeight = 12;

    DAYS_ORDER.forEach((d, i) => {
      const assignedDayId = routine.schedule?.[d.key];
      const assignedDay = routine.days.find((day) => day.id === assignedDayId);
      const boxX = margin + i * colWidth;

      if (assignedDay) {
        doc.setFillColor(255, 247, 237); // Light orange
        doc.setDrawColor(251, 146, 60);
      } else {
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(226, 232, 240);
      }

      doc.roundedRect(boxX, y, colWidth - 1.5, boxHeight, 1.5, 1.5, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(120, 120, 120);
      doc.text(d.short.toUpperCase(), boxX + (colWidth - 1.5) / 2, y + 4, {
        align: "center",
      });

      doc.setFont("helvetica", assignedDay ? "bold" : "normal");
      doc.setFontSize(7);
      doc.setTextColor(
        assignedDay ? 234 : 140,
        assignedDay ? 88 : 140,
        assignedDay ? 12 : 140,
      );
      const dayLabel = assignedDay ? assignedDay.name : "Rest";
      const truncated =
        dayLabel.length > 9 ? dayLabel.slice(0, 8) + "…" : dayLabel;
      doc.text(truncated, boxX + (colWidth - 1.5) / 2, y + 8.5, {
        align: "center",
      });
    });

    y += boxHeight + 6;
  }

  // --- SPLIT DAYS & EXERCISES ---
  routine.days.forEach((day, dayIndex) => {
    checkPageBreak(25);

    // Day Header Bar
    doc.setFillColor(241, 245, 249); // Slate 100
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, y, contentWidth, 8, 2, 2, "FD");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42); // Slate 900
    doc.text(
      `DAY ${dayIndex + 1}: ${day.name.toUpperCase()} (${day.exercises.length} Exercises)`,
      margin + 3,
      y + 5.5,
    );

    y += 11;

    if (day.notes) {
      doc.setFont("helvetica", "italic");
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      const dayNotes = doc.splitTextToSize(
        `Day Strategy: ${day.notes}`,
        contentWidth - 4,
      );
      doc.text(dayNotes, margin + 2, y);
      y += dayNotes.length * 4 + 2;
    }

    if (day.exercises.length === 0) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(148, 163, 184);
      doc.text("No planned exercises added for this day.", margin + 4, y + 3);
      y += 8;
    } else {
      day.exercises.forEach((ex, exIdx) => {
        const exDetail = exercises.find((item) => item.id === ex.exerciseId);
        const exName = exDetail?.name || "Exercise";
        const metaStr = [
          exDetail?.equipment ? `Equipment: ${exDetail.equipment}` : null,
          exDetail?.primaryMuscles && exDetail.primaryMuscles.length > 0
            ? `Muscle: ${exDetail.primaryMuscles.join(", ")}`
            : null,
          exDetail?.machineName ? `Machine: ${exDetail.machineName}` : null,
          ex.notes ? `Note: ${ex.notes}` : null,
        ]
          .filter(Boolean)
          .join("  ·  ");

        const setRowsCount = Math.max(ex.sets.length, 1);
        const estimatedHeight = 12 + setRowsCount * 5.5;
        checkPageBreak(estimatedHeight);

        // Exercise Card Box
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(226, 232, 240);
        doc.roundedRect(
          margin,
          y,
          contentWidth,
          estimatedHeight - 2,
          2,
          2,
          "FD",
        );

        // Exercise Title & Meta
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(30, 41, 59);
        doc.text(`${exIdx + 1}. ${exName}`, margin + 3, y + 5);

        if (metaStr) {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(7.5);
          doc.setTextColor(100, 116, 139);
          doc.text(metaStr, margin + 3, y + 9);
        }

        let setY = y + 13;

        // Sets Table Row
        ex.sets.forEach((s, sIdx) => {
          const flags = getExerciseTrackingFlags(exDetail?.type);
          const setTypeLabel =
            s.setType === "custom" && s.customSetName
              ? s.customSetName
              : s.setType.toUpperCase();

          const loadDisplay =
            s.targetPin !== null && s.targetPin !== undefined
              ? `Pin #${s.targetPin}`
              : s.targetWeight !== null && s.targetWeight !== undefined
                ? `${s.targetWeight} ${unit}`
                : `— ${unit}`;

          const repDisplay =
            s.targetReps !== null && s.targetReps !== undefined
              ? `${s.targetReps} reps`
              : "Target reps";

          const timeVal = s.targetTimeMinutes ?? s.targetTimeSeconds ?? 5;
          const distVal = s.targetDistance ?? 1.0;

          let metricsStr = `${loadDisplay} × ${repDisplay}`;
          if (
            flags.hasTime &&
            !flags.hasWeight &&
            !flags.hasReps &&
            !flags.hasDistance
          ) {
            metricsStr = `${timeVal} min`;
          } else if (
            flags.hasReps &&
            !flags.hasWeight &&
            !flags.hasTime &&
            !flags.hasDistance
          ) {
            metricsStr = `${s.targetReps ?? 10} reps`;
          } else if (
            flags.hasDistance &&
            !flags.hasWeight &&
            !flags.hasReps &&
            !flags.hasTime
          ) {
            metricsStr = `${distVal} km`;
          } else if (
            flags.hasWeight &&
            !flags.hasReps &&
            !flags.hasTime &&
            !flags.hasDistance
          ) {
            metricsStr = loadDisplay;
          } else if (
            flags.hasDistance &&
            flags.hasTime &&
            !flags.hasWeight &&
            !flags.hasReps
          ) {
            metricsStr = `${distVal} km in ${timeVal} min`;
          } else if (flags.hasWeight && flags.hasTime && !flags.hasReps) {
            metricsStr = `${loadDisplay} (${timeVal} min)`;
          } else if (
            flags.hasWeight &&
            flags.hasDistance &&
            !flags.hasReps &&
            !flags.hasTime
          ) {
            metricsStr = `${loadDisplay} × ${distVal} km`;
          } else if (flags.hasWeight && flags.hasReps && flags.hasDistance) {
            metricsStr = `${loadDisplay} × ${s.targetReps ?? 10} reps (${distVal} km)`;
          }

          doc.setFont("helvetica", "bold");
          doc.setFontSize(8);
          doc.setTextColor(71, 85, 105);
          doc.text(`Set ${sIdx + 1}:`, margin + 6, setY);

          doc.setFont("helvetica", "normal");
          doc.setTextColor(15, 23, 42);
          doc.text(`${setTypeLabel}  —  ${metricsStr}`, margin + 20, setY);

          if (s.restSeconds) {
            doc.setFont("helvetica", "italic");
            doc.setTextColor(148, 163, 184);
            doc.text(`(Rest: ${s.restSeconds}s)`, margin + 90, setY);
          }

          setY += 4.8;
        });

        y += estimatedHeight + 2;
      });
    }

    y += 4;
  });

  // --- FOOTER & PAGE NUMBERING ---
  const totalPages = doc.internal.pages.length - 1;
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, pageHeight - 10, pageWidth - margin, pageHeight - 10);
    doc.text(
      "Stärke Fitness Tracker · Workout Routine Split",
      margin,
      pageHeight - 6,
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 6, {
      align: "right",
    });
  }

  // --- SHARE / DOWNLOAD ACTION ---
  const cleanName = routine.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const fileName = `starke-routine-${cleanName || "split"}.pdf`;

  // Check if Web Share API with files is supported (mobile devices)
  if (
    typeof navigator !== "undefined" &&
    navigator.share &&
    navigator.canShare
  ) {
    try {
      const blob = doc.output("blob");
      const file = new File([blob], fileName, { type: "application/pdf" });

      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `${routine.name} - Stärke Routine`,
          text: `Here is my workout split for ${routine.name}.`,
          files: [file],
        });
        return;
      }
    } catch {
      // Fallback to standard download if user cancelled or browser share failed
    }
  }

  // Standard browser direct download
  doc.save(fileName);
}
