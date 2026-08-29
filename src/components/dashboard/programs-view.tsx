"use client";

import { useMemo, useState } from "react";
import {
  BarChart3,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Dumbbell,
  Edit2,
  Flame,
  Layers,
  Plus,
  RotateCcw,
  Sparkles,
  Trophy,
  Trash2,
  Zap,
} from "lucide-react";
import { useIronForge } from "@/hooks/use-iron-forge";
import { todayKey, formatDate } from "@/lib/utils";
import { STARTER_PROGRAMS } from "@/lib/starter-programs";
import type { Program, ProgramWeek, Routine } from "@/lib/types";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ProgramEditorDialog } from "./program-editor-dialog";
import { ProgramAnalyzerDialog } from "./program-analyzer-dialog";

export function ProgramsView() {
  const { data, replaceData } = useIronForge();

  const [openEditor, setOpenEditor] = useState(false);
  const [editingProgram, setEditingProgram] = useState<Program | null>(null);
  const [analyzingProgram, setAnalyzingProgram] = useState<Program | null>(
    null,
  );
  const [programToDelete, setProgramToDelete] = useState<Program | null>(null);

  const programs = data.programs || [];

  const activeProgram = useMemo(() => {
    return programs.find((p) => p.isActive) || null;
  }, [programs]);

  // Handle setting a program as active
  const handleSetActiveProgram = (programId: string) => {
    const today = todayKey();
    const updatedPrograms = programs.map((p) => {
      if (p.id === programId) {
        return {
          ...p,
          isActive: true,
          startDate: p.startDate || today,
          currentWeekNumber: p.currentWeekNumber || 1,
        };
      }
      return {
        ...p,
        isActive: false,
      };
    });

    // Also deactivate standalone active routines so the program drives schedule
    const updatedRoutines = data.routines.map((r) => ({
      ...r,
      isActive: false,
    }));

    replaceData({
      ...data,
      programs: updatedPrograms,
      routines: updatedRoutines,
    });
  };

  // Handle deactivating program
  const handleDeactivateProgram = (programId: string) => {
    const updatedPrograms = programs.map((p) =>
      p.id === programId ? { ...p, isActive: false } : p,
    );
    replaceData({
      ...data,
      programs: updatedPrograms,
    });
  };

  // Handle switching active program's current week
  const handleSwitchCurrentWeek = (programId: string, targetWeek: number) => {
    const program = programs.find((p) => p.id === programId);
    if (!program) return;

    const clampedWeek = Math.max(
      1,
      Math.min(program.durationWeeks, targetWeek),
    );
    const updatedPrograms = programs.map((p) =>
      p.id === programId ? { ...p, currentWeekNumber: clampedWeek } : p,
    );

    replaceData({
      ...data,
      programs: updatedPrograms,
    });
  };

  // Duplicate program
  const handleDuplicateProgram = (program: Program) => {
    const duplicate: Program = {
      ...program,
      id: `program_${Date.now()}`,
      name: `${program.name} (Copy)`,
      isActive: false,
      startDate: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    replaceData({
      ...data,
      programs: [...programs, duplicate],
    });
  };

  const activeGymSession = data.profile?.activeGymSession || null;

  const isProgramInActiveSession = (programId: string) => {
    if (!activeGymSession) return false;
    return Boolean(programs.find((p) => p.id === programId)?.isActive);
  };

  // Delete program
  const handleConfirmDelete = () => {
    if (!programToDelete) return;
    if (isProgramInActiveSession(programToDelete.id)) {
      setProgramToDelete(null);
      return;
    }
    replaceData({
      ...data,
      programs: programs.filter((p) => p.id !== programToDelete.id),
    });
    setProgramToDelete(null);
  };

  // Load starter programs
  const handleRestoreStarterPrograms = () => {
    const hasActiveProgram = programs.some((p) => p.isActive);
    const existingIds = new Set(programs.map((p) => p.id));
    const startersToInsert = STARTER_PROGRAMS.map((sp) => ({
      ...sp,
      isActive: hasActiveProgram ? false : sp.isActive,
    }));

    const merged = [...programs];
    startersToInsert.forEach((sp) => {
      if (!existingIds.has(sp.id)) {
        merged.push(sp);
      }
    });

    replaceData({
      ...data,
      programs: merged,
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Trophy className="size-5 text-primary" />
            Training Programs
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Multi-week periodization, mesocycles, and progressive overload
            scheduling
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {programs.length < 2 && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleRestoreStarterPrograms}
              className="gap-1.5 text-xs font-medium shadow-xs"
            >
              <Sparkles className="size-3.5 text-primary" />
              Load Base Programs
            </Button>
          )}

          <Button
            size="sm"
            onClick={() => {
              setEditingProgram(null);
              setOpenEditor(true);
            }}
            className="gap-1.5 font-medium shadow-xs"
          >
            <Plus className="size-3.5" />
            Create Program
          </Button>
        </div>
      </div>

      {/* ACTIVE PROGRAM SPOTLIGHT BANNER */}
      {activeProgram && (
        <Card className="rounded-2xl border-2 border-primary/50 bg-gradient-to-r from-card via-card to-primary/10 p-4 sm:p-6 shadow-md overflow-hidden space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs font-bold gap-1 font-mono">
                  <CheckCircle2 className="size-3.5" />
                  Active Program
                </Badge>
                <Badge variant="outline" className="text-xs font-bold">
                  {activeProgram.durationWeeks} Weeks
                </Badge>
                {activeProgram.focus && (
                  <Badge variant="secondary" className="text-xs">
                    {activeProgram.focus}
                  </Badge>
                )}
                {activeProgram.startDate && (
                  <span className="text-xs text-muted-foreground">
                    Started on {formatDate(activeProgram.startDate)}
                  </span>
                )}
              </div>

              <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-foreground">
                {activeProgram.name}
              </h3>
              {activeProgram.description && (
                <p className="text-xs text-muted-foreground max-w-2xl line-clamp-2">
                  {activeProgram.description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAnalyzingProgram(activeProgram)}
                className="gap-1.5 text-xs font-semibold border-primary/30 text-primary hover:bg-primary/10 shadow-xs"
              >
                <BarChart3 className="size-4" />
                Analyze Program
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDeactivateProgram(activeProgram.id)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Deactivate
              </Button>
            </div>
          </div>

          {/* Current Week Progress & Controls */}
          {(() => {
            const currentWeekNum = activeProgram.currentWeekNumber || 1;
            const currentWeek =
              activeProgram.weeks.find(
                (w) => w.weekNumber === currentWeekNum,
              ) || activeProgram.weeks[0];
            const currentRoutine = currentWeek?.routineId
              ? data.routines.find((r) => r.id === currentWeek.routineId)
              : null;
            const progressPercent = Math.round(
              (currentWeekNum / activeProgram.durationWeeks) * 100,
            );

            return (
              <div className="p-3.5 sm:p-4 rounded-xl border bg-muted/30 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-primary uppercase tracking-wider font-mono">
                        Current Training Phase
                      </span>
                      <span className="text-xs text-muted-foreground">·</span>
                      <span className="text-xs font-semibold text-foreground">
                        Week {currentWeekNum} of {activeProgram.durationWeeks} (
                        {progressPercent}%)
                      </span>
                    </div>
                    <h4 className="text-sm sm:text-base font-bold text-foreground">
                      {currentWeek?.name || `Week ${currentWeekNum}`}
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      Active Routine:{" "}
                      <span className="font-semibold text-foreground">
                        {currentRoutine
                          ? currentRoutine.name
                          : "Rest / No routine assigned"}
                      </span>
                      {currentWeek?.focus && ` · Focus: ${currentWeek.focus}`}
                    </p>
                  </div>

                  {/* Week Navigator */}
                  <div className="flex items-center gap-1 self-start sm:self-center">
                    <Button
                      variant="outline"
                      size="icon-xs"
                      disabled={currentWeekNum <= 1}
                      onClick={() =>
                        handleSwitchCurrentWeek(
                          activeProgram.id,
                          currentWeekNum - 1,
                        )
                      }
                      title="Previous Week"
                    >
                      <ChevronLeft className="size-3.5" />
                    </Button>
                    <span className="text-xs font-mono font-bold px-2">
                      W{currentWeekNum}
                    </span>
                    <Button
                      variant="outline"
                      size="icon-xs"
                      disabled={currentWeekNum >= activeProgram.durationWeeks}
                      onClick={() =>
                        handleSwitchCurrentWeek(
                          activeProgram.id,
                          currentWeekNum + 1,
                        )
                      }
                      title="Next Week"
                    >
                      <ChevronRight className="size-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-muted/50 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-primary h-full rounded-full transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>
            );
          })()}
        </Card>
      )}

      {/* PROGRAMS LIST */}
      {programs.length === 0 ? (
        <Card className="rounded-xl border bg-card p-12 text-center shadow-xs">
          <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary mx-auto mb-3">
            <Trophy className="size-6" />
          </div>
          <h3 className="text-sm font-semibold">No Training Programs Found</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-4">
            Create structured periodization plans with week-by-week routine
            assignments and volume progression.
          </p>

          <div className="flex items-center justify-center gap-2 flex-wrap">
            <Button
              size="sm"
              onClick={handleRestoreStarterPrograms}
              className="gap-1.5 font-medium shadow-xs"
            >
              <Sparkles className="size-3.5" />
              Load Base Programs
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setEditingProgram(null);
                setOpenEditor(true);
              }}
              className="gap-1.5 font-medium shadow-xs"
            >
              <Plus className="size-3.5" />
              Create Custom Program
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {programs.map((program) => {
            const isProgramActive = Boolean(program.isActive);
            const deloadWeeksCount = program.weeks.filter(
              (w) =>
                w.name?.toLowerCase().includes("deload") ||
                w.focus?.toLowerCase().includes("deload"),
            ).length;

            return (
              <Card
                key={program.id}
                className={`rounded-xl border bg-card shadow-xs transition-all flex flex-col ${
                  isProgramActive
                    ? "border-primary/60 ring-1 ring-primary/20"
                    : "hover:border-foreground/20"
                }`}
              >
                <CardHeader className="pb-3 border-b">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-base font-bold text-foreground">
                          {program.name}
                        </CardTitle>
                        {isProgramActive ? (
                          <Badge className="bg-primary text-primary-foreground gap-1 text-[10px] py-0 font-semibold">
                            <CheckCircle2 className="size-3" />
                            Active Program
                          </Badge>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSetActiveProgram(program.id)}
                            className="text-[10px] text-muted-foreground hover:text-primary underline font-medium"
                          >
                            Set as Active
                          </button>
                        )}
                        <Badge variant="outline" className="text-[10px]">
                          {program.durationWeeks} Weeks
                        </Badge>
                        {program.focus && (
                          <Badge variant="secondary" className="text-[10px]">
                            {program.focus}
                          </Badge>
                        )}
                      </div>

                      {program.description && (
                        <CardDescription className="text-xs line-clamp-2">
                          {program.description}
                        </CardDescription>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => handleDuplicateProgram(program)}
                        className="text-muted-foreground hover:text-foreground"
                        title="Duplicate Program"
                      >
                        <Copy className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => {
                          setEditingProgram(program);
                          setOpenEditor(true);
                        }}
                        className="text-muted-foreground hover:text-foreground"
                        title="Edit Program"
                      >
                        <Edit2 className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        disabled={isProgramInActiveSession(program.id)}
                        onClick={() => setProgramToDelete(program)}
                        className={
                          isProgramInActiveSession(program.id)
                            ? "text-muted-foreground/30 cursor-not-allowed opacity-40 hover:bg-transparent"
                            : "text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                        }
                        title={
                          isProgramInActiveSession(program.id)
                            ? "Cannot delete active program while a live gym session is in progress"
                            : "Delete Program"
                        }
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-4 space-y-4 flex-1 flex flex-col justify-between">
                  {/* Timeline Pills Strip */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                      <span>Week-by-Week Periodization</span>
                      <span>
                        {deloadWeeksCount > 0
                          ? `${deloadWeeksCount} deload programmed`
                          : "Continuous"}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-1 text-center">
                      {program.weeks.map((w) => {
                        const routine = data.routines.find(
                          (r) => r.id === w.routineId,
                        );
                        const isDeload =
                          w.name?.toLowerCase().includes("deload") ||
                          w.focus?.toLowerCase().includes("deload");

                        return (
                          <div
                            key={w.weekNumber}
                            className={`p-1.5 rounded-lg border text-center space-y-0.5 ${
                              isDeload
                                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                                : "bg-muted/20 border-border text-foreground"
                            }`}
                          >
                            <div className="text-[9px] font-mono font-bold uppercase">
                              W{w.weekNumber}
                            </div>
                            <div className="text-[10px] font-medium truncate">
                              {routine ? routine.name.split(" ")[0] : "Off"}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Actions Footer */}
                  <div className="pt-2 border-t flex items-center justify-between gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setAnalyzingProgram(program)}
                      className="text-xs font-semibold gap-1.5 text-primary border-primary/30 hover:bg-primary/10 shadow-2xs"
                    >
                      <BarChart3 className="size-3.5" />
                      Analyze Volume & Progression
                    </Button>

                    {!isProgramActive && (
                      <Button
                        size="sm"
                        onClick={() => handleSetActiveProgram(program.id)}
                        className="text-xs font-semibold gap-1"
                      >
                        <Zap className="size-3.5" />
                        Start Program
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Program Editor Dialog */}
      <ProgramEditorDialog
        programToEdit={editingProgram}
        open={openEditor}
        onOpenChange={(open) => {
          setOpenEditor(open);
          if (!open) setEditingProgram(null);
        }}
      />

      {/* Program Analyzer Dialog */}
      <ProgramAnalyzerDialog
        program={analyzingProgram}
        open={Boolean(analyzingProgram)}
        onOpenChange={(open) => {
          if (!open) setAnalyzingProgram(null);
        }}
        data={data}
      />

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog
        open={Boolean(programToDelete)}
        onOpenChange={(open) => {
          if (!open) setProgramToDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Program</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{programToDelete?.name}
              &quot;? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete}>
              Delete Program
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
