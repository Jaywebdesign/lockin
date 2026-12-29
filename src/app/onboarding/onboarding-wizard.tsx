"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  LoaderCircle,
  Sparkles,
  Sun,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { completeOnboardingAction, skipOnboardingAction } from "@/actions/onboarding";
import { FormMessage } from "@/components/shared/form-message";
import { Mascot } from "@/components/shared/mascot";
import { SubmitButton } from "@/components/shared/submit-button";
import { TimezoneSelect } from "@/components/shared/timezone-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ActionState } from "@/lib/actions";
import { applyServerFieldErrors } from "@/lib/forms";
import { cn } from "@/lib/utils";
import {
  FOCUS_AREAS,
  WEEKDAYS,
  onboardingSchema,
  type FocusAreaId,
  type OnboardingInput,
} from "@/lib/validations/onboarding";

const STEPS = [
  {
    label: "Set the scene",
    title: "Welcome to LockIn",
    description: "What should we call you, and which timezone should your days follow?",
  },
  {
    label: "Focus areas",
    title: "What are you focusing on?",
    description: "Pick the areas that matter most right now. You can change these anytime.",
  },
  {
    label: "Your rhythm",
    title: "Set a gentle rhythm",
    description:
      "Choose when you'd like a quiet nudge to plan your day and reflect on your week. These are in-app reminders only.",
  },
] as const;

const STEP_FIELDS: (keyof OnboardingInput)[][] = [["fullName", "timezone"], [], []];

export function OnboardingWizard({
  timezones,
  defaults,
}: {
  timezones: string[];
  defaults: {
    fullName: string;
    timezone: string;
    dailyPlanningTime: string;
    weeklyReviewDay: string;
    weeklyReviewTime: string;
  };
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [state, setState] = useState<ActionState>({ status: "idle" });
  const [skipping, startSkip] = useTransition();

  const {
    register,
    control,
    handleSubmit,
    trigger,
    watch,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingInput>({
    resolver: zodResolver(onboardingSchema),
    mode: "onTouched",
    defaultValues: {
      fullName: defaults.fullName,
      timezone: defaults.timezone,
      focusAreas: [],
      dailyPlanningTime: defaults.dailyPlanningTime,
      weeklyReviewDay: defaults.weeklyReviewDay as OnboardingInput["weeklyReviewDay"],
      weeklyReviewTime: defaults.weeklyReviewTime,
    },
  });

  const selectedAreas = watch("focusAreas");
  const focusValue = watch("weeklyReviewDay");

  async function goNext() {
    const valid = await trigger(STEP_FIELDS[step], { shouldFocus: true });
    if (!valid) return;
    setState({ status: "idle" });
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  }

  function goBack() {
    setState({ status: "idle" });
    setStep((current) => Math.max(current - 1, 0));
  }

  function toggleArea(area: FocusAreaId) {
    const next = selectedAreas.includes(area)
      ? selectedAreas.filter((item) => item !== area)
      : [...selectedAreas, area];
    setValue("focusAreas", next, { shouldDirty: true, shouldValidate: true });
  }

  function handleSkip() {
    startSkip(async () => {
      const result = await skipOnboardingAction();
      if (result?.status === "error") {
        toast.error(result.message ?? "We couldn't skip right now. Please try again.");
      }
    });
  }

  const onSubmit = handleSubmit(async (values) => {
    setState({ status: "idle" });
    const result = await completeOnboardingAction(values);
    if (result?.status === "error") {
      setState(result);
      applyServerFieldErrors(setError, result.fieldErrors);
      if (result.fieldErrors?.fullName || result.fieldErrors?.timezone) setStep(0);
      router.refresh();
    }
  });

  const current = STEPS[step];

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
      <div className="w-full max-w-4xl overflow-hidden rounded-[2.25rem] bg-card/80 ring-1 ring-border/70 soft-shadow backdrop-blur-xl">
        <div className="grid lg:grid-cols-[0.85fr_1.15fr]">
          {/* Ambient side panel */}
          <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-primary/[0.16] via-primary/[0.05] to-[color-mix(in_oklab,var(--chart-4)_14%,var(--card))] p-8 lg:flex">
            <div
              aria-hidden
              className="pointer-events-none absolute -top-16 -right-12 size-56 rounded-full bg-primary/20 blur-3xl"
            />
            <div className="relative">
              <p className="text-lg font-semibold tracking-tight text-foreground">
                LockIn<span className="text-primary">.</span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Your goals. Your progress.
              </p>
            </div>

            <div className="relative flex flex-col items-center py-6 text-center">
              <Mascot size="lg" />
              <p className="mt-5 max-w-[15rem] text-base leading-relaxed font-medium text-foreground">
                One day at a time. One goal at a time.
              </p>
              <p className="mt-1.5 max-w-[15rem] text-sm leading-relaxed text-muted-foreground">
                Let&apos;s set things up so the app fits how you already work.
              </p>
            </div>

            <ol className="relative space-y-2.5">
              {STEPS.map((item, index) => {
                const done = index < step;
                const active = index === step;
                return (
                  <li
                    key={item.label}
                    className={cn(
                      "flex items-center gap-2.5 rounded-2xl px-3 py-2 text-sm transition-colors",
                      active && "bg-card/80 font-medium text-foreground ring-1 ring-border/60",
                      done && "text-foreground/80",
                      !active && !done && "text-muted-foreground",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                        active && "bg-primary text-primary-foreground",
                        done && "bg-primary/15 text-primary",
                        !active && !done && "bg-muted text-muted-foreground",
                      )}
                    >
                      {done ? <Check className="size-3" strokeWidth={3} /> : index + 1}
                    </span>
                    {item.label}
                  </li>
                );
              })}
            </ol>
          </aside>

          {/* Form panel */}
          <div className="p-6 sm:p-9">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 lg:hidden">
                {STEPS.map((item, index) => (
                  <span
                    key={item.label}
                    className={cn(
                      "h-1.5 rounded-full transition-all",
                      index === step ? "w-6 bg-primary" : "w-1.5 bg-muted-foreground/25",
                    )}
                  />
                ))}
              </div>
              <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Step {step + 1} of {STEPS.length}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={skipping || isSubmitting}
                onClick={handleSkip}
                className="-mr-2 h-8 rounded-full px-3 text-xs text-muted-foreground"
              >
                {skipping ? <LoaderCircle className="size-3.5 animate-spin" /> : null}
                Skip for now
              </Button>
            </div>

            <div className="mt-5 space-y-1.5">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                {current.title}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {current.description}
              </p>
            </div>

            <form onSubmit={onSubmit} noValidate className="mt-7">
              {state.status === "error" ? (
                <FormMessage status="error" message={state.message} className="mb-5" />
              ) : null}

              {step === 0 ? (
                <div className="space-y-5">
                  <div className="space-y-2">
                    <Label htmlFor="onboarding-name">Your name</Label>
                    <Input
                      id="onboarding-name"
                      autoComplete="name"
                      placeholder="e.g. Jeremiah"
                      className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
                      aria-invalid={Boolean(errors.fullName)}
                      {...register("fullName")}
                    />
                    {errors.fullName ? (
                      <p className="text-sm text-destructive">{errors.fullName.message}</p>
                    ) : null}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="onboarding-timezone">Timezone</Label>
                    <Controller
                      control={control}
                      name="timezone"
                      render={({ field }) => (
                        <TimezoneSelect
                          id="onboarding-timezone"
                          value={field.value}
                          onChange={field.onChange}
                          timezones={timezones}
                          aria-invalid={Boolean(errors.timezone)}
                        />
                      )}
                    />
                    {errors.timezone ? (
                      <p className="text-sm text-destructive">{errors.timezone.message}</p>
                    ) : (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        This decides when &ldquo;today&rdquo; starts and ends for your tasks and
                        habits.
                      </p>
                    )}
                  </div>
                </div>
              ) : null}

              {step === 1 ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2.5">
                    {FOCUS_AREAS.map((area) => {
                      const active = selectedAreas.includes(area.id);
                      return (
                        <button
                          key={area.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleArea(area.id)}
                          className={cn(
                            "flex items-center justify-between gap-2 rounded-2xl px-4 py-3.5 text-left text-sm font-medium transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                            active
                              ? "bg-primary/10 text-foreground ring-2 ring-primary/60"
                              : "bg-card/70 text-muted-foreground ring-1 ring-border/70 hover:bg-muted/60 hover:text-foreground",
                          )}
                        >
                          {area.label}
                          <span
                            className={cn(
                              "flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                              active
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border",
                            )}
                          >
                            {active ? <Check className="size-3" strokeWidth={3} /> : null}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                    <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" />
                    Optional — pick as many as you like, or none. Nothing is locked in.
                  </p>
                </div>
              ) : null}

              {step === 2 ? (
                <div className="space-y-5">
                  <div className="flex items-start gap-3 rounded-2xl bg-card/70 p-4 ring-1 ring-border/60">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      <Sun className="size-[18px]" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div>
                        <Label htmlFor="onboarding-planning-time">Daily planning nudge</Label>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          A reminder to pick your top priorities for the day.
                        </p>
                      </div>
                      <Input
                        id="onboarding-planning-time"
                        type="time"
                        className="h-11 w-full max-w-[12rem] rounded-xl bg-card/80 px-3.5 text-base md:text-base"
                        {...register("dailyPlanningTime")}
                      />
                      {errors.dailyPlanningTime ? (
                        <p className="text-sm text-destructive">
                          {errors.dailyPlanningTime.message}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-2xl bg-card/70 p-4 ring-1 ring-border/60">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[color-mix(in_oklab,var(--chart-4)_14%,transparent)] text-[color:var(--chart-4)]">
                      <CalendarClock className="size-[18px]" />
                    </span>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div>
                        <Label>Weekly review day</Label>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          When should we invite you to reflect on the week?
                        </p>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <Controller
                          control={control}
                          name="weeklyReviewDay"
                          render={({ field }) => (
                            <Select
                              value={field.value}
                              onValueChange={(next) =>
                                field.onChange(next as OnboardingInput["weeklyReviewDay"])
                              }
                            >
                              <SelectTrigger className="h-11! w-full rounded-xl bg-card/80 px-3.5">
                                <SelectValue placeholder="Pick a day" />
                              </SelectTrigger>
                              <SelectContent className="rounded-2xl">
                                {WEEKDAYS.map((day) => (
                                  <SelectItem key={day.value} value={day.value}>
                                    {day.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                        />
                        <Input
                          type="time"
                          aria-label="Weekly review time"
                          disabled={!focusValue}
                          className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
                          {...register("weeklyReviewTime")}
                        />
                      </div>
                      {errors.weeklyReviewDay || errors.weeklyReviewTime ? (
                        <p className="text-sm text-destructive">
                          {errors.weeklyReviewDay?.message ?? errors.weeklyReviewTime?.message}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="mt-8 flex items-center justify-between gap-3">
                {step > 0 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={goBack}
                    className="h-11 rounded-full px-4 text-muted-foreground"
                  >
                    <ArrowLeft className="size-4" />
                    Back
                  </Button>
                ) : (
                  <span />
                )}

                {step < STEPS.length - 1 ? (
                  <Button
                    type="button"
                    onClick={goNext}
                    className="h-11 rounded-full px-6"
                  >
                    Continue
                    <ArrowRight className="size-4" />
                  </Button>
                ) : (
                  <SubmitButton pending={isSubmitting} pendingText="Setting things up…" className="px-6">
                    Finish setup
                    <ArrowRight className="size-4" />
                  </SubmitButton>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
