"use client";

import { ArrowLeft, ArrowRight, Check, Ruler, Scale } from "lucide-react";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { GOAL_OPTIONS } from "@/lib/constants";
import { feetAndInchesToCm, kgToLb, lbToKg, round } from "@/lib/utils";
import type { Gender, Goal, UnitSystem, WeekStartsOn } from "@/lib/types";

import { useIronForge } from "@/hooks/use-iron-forge";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type Step = 1 | 2 | 3 | 4;

interface FormState {
  firstName: string;
  gymName: string;

  weight: string;

  heightCm: string;
  heightFeet: string;
  heightInches: string;

  age: string;

  unitSystem: UnitSystem;
  weekStartsOn: WeekStartsOn;

  gender: Gender | null;

  goals: Goal[];

  goalWeight: string;
  dailySteps: string;
}

const INITIAL_FORM: FormState = {
  firstName: "",
  gymName: "",

  weight: "",

  heightCm: "",
  heightFeet: "",
  heightInches: "",

  age: "",

  unitSystem: "metric",
  weekStartsOn: "monday",

  gender: null,

  goals: [],

  goalWeight: "",
  dailySteps: "",
};

const TOTAL_STEPS = 4;

export function OnboardingFlow() {
  const router = useRouter();
  const { replaceData, data } = useIronForge();

  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [error, setError] = useState<string | null>(null);

  const progress = useMemo(() => (step / TOTAL_STEPS) * 100, [step]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));

    setError(null);
  }

  function changeUnitSystem(unitSystem: UnitSystem) {
    if (unitSystem === form.unitSystem) {
      return;
    }

    if (unitSystem === "imperial") {
      const weightKg = Number(form.weight);
      const heightCm = Number(form.heightCm);

      if (Number.isFinite(weightKg) && weightKg > 0) {
        update("weight", String(round(kgToLb(weightKg), 1)));
      }

      if (Number.isFinite(heightCm) && heightCm > 0) {
        const totalInches = heightCm / 2.54;
        const feet = Math.floor(totalInches / 12);
        const inches = round(totalInches % 12, 1);

        setForm((current) => ({
          ...current,
          unitSystem,
          heightFeet: String(feet),
          heightInches: String(inches),
          heightCm: "",
        }));

        return;
      }
    }

    if (unitSystem === "metric") {
      const weightLb = Number(form.weight);
      const feet = Number(form.heightFeet);
      const inches = Number(form.heightInches);

      setForm((current) => ({
        ...current,
        unitSystem,
        weight:
          Number.isFinite(weightLb) && weightLb > 0
            ? String(round(lbToKg(weightLb), 1))
            : "",
        heightCm:
          Number.isFinite(feet) && Number.isFinite(inches)
            ? String(round(feetAndInchesToCm(feet, inches), 1))
            : "",
        heightFeet: "",
        heightInches: "",
      }));

      return;
    }

    update("unitSystem", unitSystem);
  }

  function toggleGoal(goal: Goal) {
    setForm((current) => {
      const exists = current.goals.includes(goal);

      return {
        ...current,
        goals: exists
          ? current.goals.filter((item) => item !== goal)
          : [...current.goals, goal],
      };
    });

    setError(null);
  }

  function validateStep1(): boolean {
    if (!form.firstName.trim()) {
      setError("Please enter your first name.");
      return false;
    }

    if (form.age.trim()) {
      const age = Number(form.age);
      if (!Number.isFinite(age) || age <= 0 || age > 120) {
        setError("Please enter a valid age.");
        return false;
      }
    }

    if (!form.gender) {
      setError("Please select a gender option.");
      return false;
    }

    return true;
  }

  function validateStep2(): boolean {
    const weight = Number(form.weight);
    if (!Number.isFinite(weight) || weight <= 0) {
      setError("Please enter a valid weight.");
      return false;
    }

    if (form.unitSystem === "metric") {
      const height = Number(form.heightCm);
      if (!Number.isFinite(height) || height <= 0) {
        setError("Please enter a valid height in cm.");
        return false;
      }
    } else {
      const feet = Number(form.heightFeet);
      const inches = Number(form.heightInches);

      if (
        !Number.isFinite(feet) ||
        feet <= 0 ||
        !Number.isFinite(inches) ||
        inches < 0
      ) {
        setError("Please enter a valid height in feet & inches.");
        return false;
      }
    }

    return true;
  }

  function validateStep3(): boolean {
    if (form.goals.length === 0) {
      setError("Choose at least one goal.");
      return false;
    }

    return true;
  }

  function validateStep4(): boolean {
    if (form.goalWeight.trim()) {
      const goalWeight = Number(form.goalWeight);

      if (!Number.isFinite(goalWeight) || goalWeight <= 0) {
        setError("Please enter a valid goal weight.");
        return false;
      }
    }

    if (form.dailySteps.trim()) {
      const steps = Number(form.dailySteps);

      if (!Number.isFinite(steps) || steps < 0) {
        setError("Please enter a valid step target.");
        return false;
      }
    }

    return true;
  }

  function next() {
    if (step === 1 && !validateStep1()) {
      return;
    }

    if (step === 2 && !validateStep2()) {
      return;
    }

    if (step === 3 && !validateStep3()) {
      return;
    }

    if (step < TOTAL_STEPS) {
      setStep((current) => (current + 1) as Step);
      return;
    }

    finishOnboarding();
  }

  function previous() {
    setError(null);

    if (step > 1) {
      setStep((current) => (current - 1) as Step);
    }
  }

  function finishOnboarding() {
    if (!validateStep4()) {
      return;
    }

    const weightInput = Number(form.weight);
    const weightKg =
      form.unitSystem === "metric" ? weightInput : lbToKg(weightInput);

    const heightCm =
      form.unitSystem === "metric"
        ? Number(form.heightCm)
        : feetAndInchesToCm(Number(form.heightFeet), Number(form.heightInches));

    let goalWeightKg: number | null = null;
    if (form.goalWeight.trim()) {
      const goalWeightInput = Number(form.goalWeight);
      goalWeightKg =
        form.unitSystem === "metric"
          ? goalWeightInput
          : lbToKg(goalWeightInput);
    }

    const age = form.age.trim() ? Number(form.age) : null;
    const dailySteps = form.dailySteps.trim() ? Number(form.dailySteps) : null;

    replaceData({
      ...data,
      profile: {
        firstName: form.firstName.trim(),
        gymName: form.gymName.trim() || null,
        weight: round(weightKg, 2),
        height: round(heightCm, 2),
        age,
        unitSystem: form.unitSystem,
        weekStartsOn: form.weekStartsOn,
        gender: form.gender,
        goals: form.goals,
        goalWeight: goalWeightKg === null ? null : round(goalWeightKg, 2),
        dailySteps,
      },
    });

    router.push("/");
  }

  return (
    <main className="min-h-screen bg-background flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      <div className="mx-auto flex w-full max-w-2xl flex-col flex-1 justify-between">
        {/* Top Header with Brand & Step indicator */}
        <header className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <img
              src="/assets/starke_logo.png"
              alt="Stärke Logo"
              className="size-8 object-contain rounded-lg shrink-0"
            />
            <span className="text-base font-bold tracking-tight">Stärke</span>
          </div>

          <Badge variant="secondary" className="text-xs">
            Setup {step} of {TOTAL_STEPS}
          </Badge>
        </header>

        {/* Progress Bar */}
        <div className="mb-6">
          <div className="mb-1.5 flex justify-between text-[11px] text-muted-foreground">
            <span>Getting started</span>
            <span>{Math.round(progress)}%</span>
          </div>

          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Dynamic Step View */}
        <div className="flex flex-1 items-center justify-center my-auto">
          <div className="w-full">
            {step === 1 && <StepOne form={form} update={update} />}

            {step === 2 && (
              <StepTwo
                form={form}
                update={update}
                changeUnitSystem={changeUnitSystem}
              />
            )}

            {step === 3 && (
              <StepThree selectedGoals={form.goals} toggleGoal={toggleGoal} />
            )}

            {step === 4 && <StepFour form={form} update={update} />}

            {error && (
              <div className="mt-4 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-2.5 text-xs sm:text-sm text-destructive">
                {error}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Navigation Buttons */}
        <footer className="mt-6 flex items-center justify-between gap-3 pt-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={previous}
            disabled={step === 1}
            className="text-xs"
          >
            <ArrowLeft className="size-3.5" />
            Back
          </Button>

          <Button size="sm" onClick={next} className="text-xs font-semibold">
            {step === TOTAL_STEPS ? (
              <>
                Finish setup
                <Check className="size-3.5" />
              </>
            ) : (
              <>
                Continue
                <ArrowRight className="size-3.5" />
              </>
            )}
          </Button>
        </footer>
      </div>
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* Step 1: Athlete Identity & Gender                                          */
/* -------------------------------------------------------------------------- */

function StepOne({
  form,
  update,
}: {
  form: FormState;
  update: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
}) {
  return (
    <section>
      <div className="mb-5">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-primary">
          Your Identity
        </p>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Tell us about yourself
        </h1>

        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          These details personalize your Stärke experience. All data is kept
          locally on this device.
        </p>
      </div>

      <Card className="rounded-xl border shadow-xs">
        <CardHeader className="pb-3.5 pt-4 px-4 sm:px-6 border-b">
          <CardTitle className="text-sm font-semibold">Basic Profile</CardTitle>
          <CardDescription className="text-xs">
            Enter your name and preferred gym details.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-4 px-4 sm:px-6">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field label="First name" required>
              <Input
                value={form.firstName}
                onChange={(event) => update("firstName", event.target.value)}
                placeholder="e.g. John"
                autoFocus
              />
            </Field>

            <Field label="Home gym / Fitness center" optional>
              <Input
                value={form.gymName}
                onChange={(event) => update("gymName", event.target.value)}
                placeholder="e.g. Gold's Gym, PureGym"
              />
            </Field>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field label="Age" optional>
              <Input
                type="number"
                min="1"
                max="120"
                value={form.age}
                onChange={(event) => update("age", event.target.value)}
                placeholder="e.g. 24"
              />
            </Field>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-foreground">
              Gender{" "}
              <span className="text-muted-foreground font-normal">
                (Required)
              </span>
            </label>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <ChoiceButton
                active={form.gender === "male"}
                onClick={() => update("gender", "male")}
              >
                Male
              </ChoiceButton>

              <ChoiceButton
                active={form.gender === "female"}
                onClick={() => update("gender", "female")}
              >
                Female
              </ChoiceButton>

              <ChoiceButton
                active={form.gender === "non_binary"}
                onClick={() => update("gender", "non_binary")}
              >
                Non-binary
              </ChoiceButton>

              <ChoiceButton
                active={form.gender === "prefer_not_to_say"}
                onClick={() => update("gender", "prefer_not_to_say")}
              >
                Prefer not to say
              </ChoiceButton>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Step 2: Body Measurements & System Units                                    */
/* -------------------------------------------------------------------------- */

function StepTwo({
  form,
  update,
  changeUnitSystem,
}: {
  form: FormState;
  update: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
  changeUnitSystem: (unitSystem: UnitSystem) => void;
}) {
  return (
    <section>
      <div className="mb-5">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-primary">
          Body & Units
        </p>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Measurements & Preferences
        </h1>

        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Set your measurements and preferred calculation units.
        </p>
      </div>

      <Card className="rounded-xl border shadow-xs">
        <CardHeader className="pb-3.5 pt-4 px-4 sm:px-6 border-b">
          <CardTitle className="text-sm font-semibold">
            Metrics & Calendar
          </CardTitle>
          <CardDescription className="text-xs">
            You can change units and body stats later from profile settings.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-4 px-4 sm:px-6">
          <div>
            <label className="mb-2 block text-xs font-medium text-foreground">
              Unit system
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <ChoiceButton
                active={form.unitSystem === "metric"}
                onClick={() => changeUnitSystem("metric")}
              >
                <Scale className="size-4 text-primary shrink-0" />
                <div className="min-w-0">
                  <strong className="block text-xs font-semibold">
                    Metric
                  </strong>
                  <span className="text-[10px] text-muted-foreground">
                    kg · cm
                  </span>
                </div>
              </ChoiceButton>

              <ChoiceButton
                active={form.unitSystem === "imperial"}
                onClick={() => changeUnitSystem("imperial")}
              >
                <Scale className="size-4 text-primary shrink-0" />
                <div className="min-w-0">
                  <strong className="block text-xs font-semibold">
                    Imperial
                  </strong>
                  <span className="text-[10px] text-muted-foreground">
                    lb · ft / in
                  </span>
                </div>
              </ChoiceButton>
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <Field
              label={`Current Weight (${form.unitSystem === "metric" ? "kg" : "lb"})`}
              required
            >
              <Input
                type="number"
                min="0"
                step="0.1"
                value={form.weight}
                onChange={(event) => update("weight", event.target.value)}
                placeholder={
                  form.unitSystem === "metric" ? "e.g. 72.5" : "e.g. 160"
                }
              />
            </Field>

            {form.unitSystem === "metric" ? (
              <Field label="Height (cm)" required>
                <Input
                  type="number"
                  min="0"
                  step="0.1"
                  value={form.heightCm}
                  onChange={(event) => update("heightCm", event.target.value)}
                  placeholder="e.g. 175"
                />
              </Field>
            ) : (
              <Field label="Height" required>
                <div className="grid grid-cols-2 gap-2">
                  <div className="relative">
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      value={form.heightFeet}
                      onChange={(event) =>
                        update("heightFeet", event.target.value)
                      }
                      placeholder="5"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">
                      ft
                    </span>
                  </div>

                  <div className="relative">
                    <Input
                      type="number"
                      min="0"
                      step="0.1"
                      value={form.heightInches}
                      onChange={(event) =>
                        update("heightInches", event.target.value)
                      }
                      placeholder="10"
                    />
                    <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">
                      in
                    </span>
                  </div>
                </div>
              </Field>
            )}
          </div>

          <div>
            <label className="mb-2 flex items-center gap-1.5 text-xs font-medium text-foreground">
              <Ruler className="size-3.5" />
              Week starts on
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <ChoiceButton
                active={form.weekStartsOn === "monday"}
                onClick={() => update("weekStartsOn", "monday")}
              >
                Monday
              </ChoiceButton>

              <ChoiceButton
                active={form.weekStartsOn === "sunday"}
                onClick={() => update("weekStartsOn", "sunday")}
              >
                Sunday
              </ChoiceButton>
            </div>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Step 3: Goals                                                              */
/* -------------------------------------------------------------------------- */

function StepThree({
  selectedGoals,
  toggleGoal,
}: {
  selectedGoals: Goal[];
  toggleGoal: (goal: Goal) => void;
}) {
  return (
    <section>
      <div className="mb-5">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-primary">
          Your Goals
        </p>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          What are you training for?
        </h1>

        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          Pick one or more goals. Stärke supports multi-discipline programming.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {GOAL_OPTIONS.map((goal) => {
          const selected = selectedGoals.includes(goal.id);

          return (
            <button
              key={goal.id}
              type="button"
              onClick={() => toggleGoal(goal.id)}
              className={[
                "group relative rounded-xl border p-4 text-left transition cursor-pointer",
                "hover:border-primary/50 hover:bg-muted/40",
                selected
                  ? "border-primary bg-primary/5 ring-2 ring-primary/20 shadow-xs"
                  : "bg-card",
              ].join(" ")}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">
                    {goal.label}
                  </h2>

                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {goal.description}
                  </p>
                </div>

                <div
                  className={[
                    "flex size-5 shrink-0 items-center justify-center rounded-full border transition",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-muted-foreground/30",
                  ].join(" ")}
                >
                  {selected && <Check className="size-3" />}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        {selectedGoals.length === 0
          ? "Choose at least one goal to continue."
          : `${selectedGoals.length} goal${
              selectedGoals.length === 1 ? "" : "s"
            } selected.`}
      </p>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Step 4: Optional Targets                                                   */
/* -------------------------------------------------------------------------- */

function StepFour({
  form,
  update,
}: {
  form: FormState;
  update: <K extends keyof FormState>(key: K, value: FormState[K]) => void;
}) {
  return (
    <section>
      <div className="mb-5">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-primary">
          Your Targets
        </p>

        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Set a few optional targets
        </h1>

        <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
          You can skip these for now and update them anytime later.
        </p>
      </div>

      <Card className="rounded-xl border shadow-xs">
        <CardHeader className="pb-3.5 pt-4 px-4 sm:px-6 border-b">
          <CardTitle className="text-sm font-semibold">
            Targets & Milestones
          </CardTitle>
          <CardDescription className="text-xs">
            These are personal reference targets, not hard requirements.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-4 px-4 sm:px-6">
          <Field
            label={`Goal weight (${
              form.unitSystem === "metric" ? "kg" : "lb"
            })`}
            optional
          >
            <Input
              type="number"
              min="0"
              step="0.1"
              value={form.goalWeight}
              onChange={(event) => update("goalWeight", event.target.value)}
              placeholder={
                form.unitSystem === "metric" ? "e.g. 75" : "e.g. 165"
              }
            />
          </Field>

          <Field label="Daily step target" optional>
            <Input
              type="number"
              min="0"
              step="100"
              value={form.dailySteps}
              onChange={(event) => update("dailySteps", event.target.value)}
              placeholder="e.g. 8000"
            />
          </Field>
        </CardContent>
      </Card>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Reusable Form Field Component                                              */
/* -------------------------------------------------------------------------- */

function Field({
  label,
  required,
  optional,
  children,
}: {
  label: string;
  required?: boolean;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-foreground">{label}</label>

        {required && (
          <span className="text-[11px] text-muted-foreground">Required</span>
        )}

        {optional && (
          <span className="text-[11px] text-muted-foreground">Optional</span>
        )}
      </div>

      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Choice Button Component                                                    */
/* -------------------------------------------------------------------------- */

function ChoiceButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "flex min-h-10 items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-medium transition cursor-pointer",
        "hover:border-primary/50 hover:bg-muted/40",
        active
          ? "border-primary bg-primary/5 ring-2 ring-primary/20 text-foreground"
          : "bg-card text-muted-foreground hover:text-foreground",
      ].join(" ")}
    >
      {children}
    </button>
  );
}
