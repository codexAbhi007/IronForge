"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Ruler,
  Scale,
  Sparkles,
} from "lucide-react";

import { useMemo, useState } from "react";

import { GOAL_OPTIONS } from "@/lib/constants";
import {
  feetAndInchesToCm,
  inchesToCm,
  kgToLb,
  lbToKg,
  round,
} from "@/lib/utils";
import type {
  Gender,
  Goal,
  UnitSystem,
  WeekStartsOn,
} from "@/lib/types";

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

type Step = 1 | 2 | 3;

interface FormState {
  firstName: string;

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

const TOTAL_STEPS = 3;

export function OnboardingFlow() {
  const { replaceData, data } = useIronForge();

  const [step, setStep] = useState<Step>(1);

  const [form, setForm] = useState<FormState>(INITIAL_FORM);

  const [error, setError] = useState<string | null>(null);

  const progress = useMemo(
    () => (step / TOTAL_STEPS) * 100,
    [step],
  );

  function update<K extends keyof FormState>(
    key: K,
    value: FormState[K],
  ) {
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
            ? String(
                round(
                  feetAndInchesToCm(feet, inches),
                  1,
                ),
              )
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

    const weight = Number(form.weight);

    if (!Number.isFinite(weight) || weight <= 0) {
      setError("Please enter a valid weight.");

      return false;
    }

    if (form.unitSystem === "metric") {
      const height = Number(form.heightCm);

      if (!Number.isFinite(height) || height <= 0) {
        setError("Please enter a valid height.");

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
        setError("Please enter a valid height.");

        return false;
      }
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
    if (form.goals.length === 0) {
      setError("Choose at least one goal.");

      return false;
    }

    return true;
  }

  function validateStep3(): boolean {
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

    if (step < 3) {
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
    if (!validateStep3()) {
      return;
    }

    const weightInput = Number(form.weight);

    const weightKg =
      form.unitSystem === "metric"
        ? weightInput
        : lbToKg(weightInput);

    const heightCm =
      form.unitSystem === "metric"
        ? Number(form.heightCm)
        : feetAndInchesToCm(
            Number(form.heightFeet),
            Number(form.heightInches),
          );

    let goalWeightKg: number | null = null;

    if (form.goalWeight.trim()) {
      const goalWeightInput = Number(form.goalWeight);

      goalWeightKg =
        form.unitSystem === "metric"
          ? goalWeightInput
          : lbToKg(goalWeightInput);
    }

    const age = form.age.trim()
      ? Number(form.age)
      : null;

    const dailySteps = form.dailySteps.trim()
      ? Number(form.dailySteps)
      : null;

    replaceData({
      ...data,

      profile: {
        firstName: form.firstName.trim(),

        weight: round(weightKg, 2),

        height: round(heightCm, 1),

        age,

        unitSystem: form.unitSystem,

        weekStartsOn: form.weekStartsOn,

        gender: form.gender,

        goals: form.goals,

        goalWeight:
          goalWeightKg === null
            ? null
            : round(goalWeightKg, 2),

        dailySteps,
      },
    });
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Sparkles className="size-5" />
              </div>

              <span className="text-lg font-bold tracking-tight">
                Iron Forge
              </span>
            </div>
          </div>

          <Badge variant="secondary">
            Setup {step} of {TOTAL_STEPS}
          </Badge>
        </header>

        <div className="mb-8">
          <div className="mb-2 flex justify-between text-xs text-muted-foreground">
            <span>Getting started</span>
            <span>{Math.round(progress)}%</span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center">
          <div className="w-full">
            {step === 1 && (
              <StepOne
                form={form}
                update={update}
                changeUnitSystem={changeUnitSystem}
              />
            )}

            {step === 2 && (
              <StepTwo
                selectedGoals={form.goals}
                toggleGoal={toggleGoal}
              />
            )}

            {step === 3 && (
              <StepThree
                form={form}
                update={update}
              />
            )}

            {error && (
              <div className="mt-5 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
                {error}
              </div>
            )}
          </div>
        </div>

        <footer className="mt-8 flex items-center justify-between gap-3">
          <Button
            variant="ghost"
            onClick={previous}
            disabled={step === 1}
          >
            <ArrowLeft className="size-4" />
            Back
          </Button>

          <Button onClick={next}>
            {step === TOTAL_STEPS ? (
              <>
                Finish setup
                <Check className="size-4" />
              </>
            ) : (
              <>
                Continue
                <ArrowRight className="size-4" />
              </>
            )}
          </Button>
        </footer>
      </div>
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* Step 1                                                                   */
/* -------------------------------------------------------------------------- */

function StepOne({
  form,
  update,
  changeUnitSystem,
}: {
  form: FormState;
  update: <K extends keyof FormState>(
    key: K,
    value: FormState[K],
  ) => void;
  changeUnitSystem: (unitSystem: UnitSystem) => void;
}) {
  return (
    <section>
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-primary">
          Your basics
        </p>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Tell us a little about yourself
        </h1>

        <p className="mt-3 max-w-2xl text-muted-foreground">
          These details help Iron Forge personalize your
          training experience. You can change them later
          from your profile.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Basic details</CardTitle>

          <CardDescription>
            Nothing here is sent to a server. It stays in your
            browser.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-7">
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label="First name" required>
              <Input
                value={form.firstName}
                onChange={(event) =>
                  update(
                    "firstName",
                    event.target.value,
                  )
                }
                placeholder="e.g. Abhirup"
                autoFocus
              />
            </Field>

            <Field label="Age" optional>
              <Input
                type="number"
                min="1"
                max="120"
                value={form.age}
                onChange={(event) =>
                  update("age", event.target.value)
                }
                placeholder="e.g. 24"
              />
            </Field>
          </div>

          <div>
            <label className="mb-3 block text-sm font-medium">
              Unit system
            </label>

            <div className="grid grid-cols-2 gap-3">
              <ChoiceButton
                active={form.unitSystem === "metric"}
                onClick={() =>
                  changeUnitSystem("metric")
                }
              >
                <Scale className="size-4" />

                <span>
                  <strong className="block">Metric</strong>

                  <span className="text-xs text-muted-foreground">
                    kg · cm
                  </span>
                </span>
              </ChoiceButton>

              <ChoiceButton
                active={form.unitSystem === "imperial"}
                onClick={() =>
                  changeUnitSystem("imperial")
                }
              >
                <Scale className="size-4" />

                <span>
                  <strong className="block">
                    Imperial
                  </strong>

                  <span className="text-xs text-muted-foreground">
                    lb · ft / in
                  </span>
                </span>
              </ChoiceButton>
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <Field
              label={`Weight (${
                form.unitSystem === "metric"
                  ? "kg"
                  : "lb"
              })`}
              required
            >
              <Input
                type="number"
                min="0"
                step="0.1"
                value={form.weight}
                onChange={(event) =>
                  update(
                    "weight",
                    event.target.value,
                  )
                }
                placeholder={
                  form.unitSystem === "metric"
                    ? "e.g. 72.5"
                    : "e.g. 160"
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
                  onChange={(event) =>
                    update(
                      "heightCm",
                      event.target.value,
                    )
                  }
                  placeholder="e.g. 175"
                />
              </Field>
            ) : (
              <Field label="Height" required>
                <div className="grid grid-cols-2 gap-3">
                  <div className="relative">
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      value={form.heightFeet}
                      onChange={(event) =>
                        update(
                          "heightFeet",
                          event.target.value,
                        )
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
                        update(
                          "heightInches",
                          event.target.value,
                        )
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
            <label className="mb-3 flex items-center gap-2 text-sm font-medium">
              <Ruler className="size-4" />
              Week starts on
            </label>

            <div className="grid grid-cols-2 gap-3">
              <ChoiceButton
                active={
                  form.weekStartsOn === "monday"
                }
                onClick={() =>
                  update(
                    "weekStartsOn",
                    "monday",
                  )
                }
              >
                Monday
              </ChoiceButton>

              <ChoiceButton
                active={
                  form.weekStartsOn === "sunday"
                }
                onClick={() =>
                  update(
                    "weekStartsOn",
                    "sunday",
                  )
                }
              >
                Sunday
              </ChoiceButton>
            </div>
          </div>

          <div>
            <label className="mb-3 block text-sm font-medium">
              Gender
            </label>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <ChoiceButton
                active={form.gender === "male"}
                onClick={() =>
                  update("gender", "male")
                }
              >
                Male
              </ChoiceButton>

              <ChoiceButton
                active={form.gender === "female"}
                onClick={() =>
                  update("gender", "female")
                }
              >
                Female
              </ChoiceButton>

              <ChoiceButton
                active={
                  form.gender === "non_binary"
                }
                onClick={() =>
                  update(
                    "gender",
                    "non_binary",
                  )
                }
              >
                Non-binary
              </ChoiceButton>

              <ChoiceButton
                active={
                  form.gender ===
                  "prefer_not_to_say"
                }
                onClick={() =>
                  update(
                    "gender",
                    "prefer_not_to_say",
                  )
                }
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
/* Step 2                                                                   */
/* -------------------------------------------------------------------------- */

function StepTwo({
  selectedGoals,
  toggleGoal,
}: {
  selectedGoals: Goal[];
  toggleGoal: (goal: Goal) => void;
}) {
  return (
    <section>
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-primary">
          Your goals
        </p>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          What are you training for?
        </h1>

        <p className="mt-3 max-w-2xl text-muted-foreground">
          Pick one or more goals. Iron Forge can support
          multiple goals at the same time.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {GOAL_OPTIONS.map((goal) => {
          const selected =
            selectedGoals.includes(goal.id);

          return (
            <button
              key={goal.id}
              type="button"
              onClick={() => toggleGoal(goal.id)}
              className={[
                "group relative rounded-2xl border p-5 text-left transition",
                "hover:border-primary/50 hover:bg-muted/40",
                selected
                  ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                  : "bg-card",
              ].join(" ")}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-semibold">
                    {goal.label}
                  </h2>

                  <p className="mt-1 text-sm leading-6 text-muted-foreground">
                    {goal.description}
                  </p>
                </div>

                <div
                  className={[
                    "flex size-6 shrink-0 items-center justify-center rounded-full border",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-muted-foreground/30",
                  ].join(" ")}
                >
                  {selected && (
                    <Check className="size-4" />
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-sm text-muted-foreground">
        {selectedGoals.length === 0
          ? "Choose at least one goal."
          : `${selectedGoals.length} goal${
              selectedGoals.length === 1
                ? ""
                : "s"
            } selected.`}
      </p>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Step 3                                                                   */
/* -------------------------------------------------------------------------- */

function StepThree({
  form,
  update,
}: {
  form: FormState;
  update: <K extends keyof FormState>(
    key: K,
    value: FormState[K],
  ) => void;
}) {
  return (
    <section>
      <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-primary">
          Your targets
        </p>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Set a few optional targets
        </h1>

        <p className="mt-3 max-w-2xl text-muted-foreground">
          You can skip these for now and edit them later
          from your profile.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Targets</CardTitle>

          <CardDescription>
            These are personal reference targets, not
            requirements.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <Field
            label={`Goal weight (${
              form.unitSystem === "metric"
                ? "kg"
                : "lb"
            })`}
            optional
          >
            <Input
              type="number"
              min="0"
              step="0.1"
              value={form.goalWeight}
              onChange={(event) =>
                update(
                  "goalWeight",
                  event.target.value,
                )
              }
              placeholder={
                form.unitSystem === "metric"
                  ? "e.g. 75"
                  : "e.g. 165"
              }
            />
          </Field>

          <Field label="Daily step target" optional>
            <Input
              type="number"
              min="0"
              step="100"
              value={form.dailySteps}
              onChange={(event) =>
                update(
                  "dailySteps",
                  event.target.value,
                )
              }
              placeholder="e.g. 8000"
            />
          </Field>
        </CardContent>
      </Card>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Reusable field                                                            */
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
      <div className="mb-2 flex items-center justify-between gap-3">
        <label className="text-sm font-medium">
          {label}
        </label>

        {required && (
          <span className="text-xs text-muted-foreground">
            Required
          </span>
        )}

        {optional && (
          <span className="text-xs text-muted-foreground">
            Optional
          </span>
        )}
      </div>

      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Choice button                                                             */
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
        "flex min-h-12 items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition",
        "hover:border-primary/50 hover:bg-muted/40",
        active
          ? "border-primary bg-primary/5 ring-2 ring-primary/20"
          : "bg-card",
      ].join(" ")}
    >
      {children}
    </button>
  );
}