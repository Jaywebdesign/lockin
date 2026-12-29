"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { BellRing, CalendarClock, Check, Save, Sun } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { updateProfileAction } from "@/actions/settings";
import { FormMessage } from "@/components/shared/form-message";
import { SubmitButton } from "@/components/shared/submit-button";
import { TimezoneSelect } from "@/components/shared/timezone-select";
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
  type FocusAreaId,
} from "@/lib/validations/onboarding";
import {
  profileSettingsSchema,
  type ProfileSettingsInput,
} from "@/lib/validations/settings";

/** Profile + timezone + planning/review rhythm preferences. */
export function ProfileSettingsForm({
  defaults,
  timezones,
}: {
  defaults: ProfileSettingsInput;
  timezones: string[];
}) {
  const router = useRouter();
  const [state, setState] = useState<ActionState>({ status: "idle" });
  const [saving, startSaving] = useTransition();

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors, isDirty },
  } = useForm<ProfileSettingsInput>({
    resolver: zodResolver(profileSettingsSchema),
    mode: "onTouched",
    defaultValues: defaults,
  });

  const focusAreas = watch("focusAreas");
  const reviewDay = watch("weeklyReviewDay");

  function toggleArea(area: FocusAreaId) {
    const next = focusAreas.includes(area)
      ? focusAreas.filter((item) => item !== area)
      : [...focusAreas, area];
    setValue("focusAreas", next, { shouldDirty: true, shouldValidate: true });
  }

  const onSubmit = handleSubmit((values) => {
    setState({ status: "idle" });
    startSaving(async () => {
      const result = await updateProfileAction(values);
      if (result.status === "error") {
        setState(result);
        applyServerFieldErrors(setError, result.fieldErrors);
        return;
      }
      setState(result);
      toast.success(result.message ?? "Preferences saved.");
      router.refresh();
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-7">
      {state.status === "error" ? (
        <FormMessage status="error" message={state.message} />
      ) : null}

      {/* About you */}
      <fieldset className="space-y-4">
        <legend className="sr-only">About you</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="settings-name">Name</Label>
            <Input
              id="settings-name"
              autoComplete="name"
              className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
              aria-invalid={Boolean(errors.fullName)}
              {...register("fullName")}
            />
            {errors.fullName ? (
              <p className="text-sm text-destructive">{errors.fullName.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="settings-timezone">Timezone</Label>
            <Controller
              control={control}
              name="timezone"
              render={({ field }) => (
                <TimezoneSelect
                  id="settings-timezone"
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
                Decides when &ldquo;today&rdquo; starts and ends for tasks, habits, and
                reminders.
              </p>
            )}
          </div>
        </div>
      </fieldset>

      {/* Focus areas */}
      <fieldset className="space-y-3">
        <legend className="space-y-1">
          <span className="block text-sm font-medium text-foreground">Focus areas</span>
          <span className="block text-xs leading-relaxed text-muted-foreground">
            What you&apos;re putting energy into right now. Optional — pick as many as fit.
          </span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {FOCUS_AREAS.map((area) => {
            const active = focusAreas.includes(area.id);
            return (
              <button
                key={area.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleArea(area.id)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-all outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  active
                    ? "bg-primary text-primary-foreground shadow-[0_10px_22px_-12px_color-mix(in_oklab,var(--primary)_80%,transparent)]"
                    : "bg-card/70 text-muted-foreground ring-1 ring-border/70 hover:bg-muted/70 hover:text-foreground",
                )}
              >
                {active ? <Check className="size-3.5" strokeWidth={3} /> : null}
                {area.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Rhythm */}
      <fieldset className="space-y-3">
        <legend className="space-y-1">
          <span className="block text-sm font-medium text-foreground">Your rhythm</span>
          <span className="block text-xs leading-relaxed text-muted-foreground">
            In-app reminders that invite you to plan your day and reflect on your week.
          </span>
        </legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2 rounded-2xl bg-card/70 p-4 ring-1 ring-border/60">
            <Label htmlFor="settings-planning" className="gap-1.5">
              <Sun className="size-3.5 text-primary" />
              Daily planning nudge
            </Label>
            <Input
              id="settings-planning"
              type="time"
              className="h-11 w-full max-w-[12rem] rounded-xl bg-card/80 px-3.5 text-base md:text-base"
              aria-invalid={Boolean(errors.dailyPlanningTime)}
              {...register("dailyPlanningTime")}
            />
            {errors.dailyPlanningTime ? (
              <p className="text-sm text-destructive">{errors.dailyPlanningTime.message}</p>
            ) : (
              <p className="text-xs leading-relaxed text-muted-foreground">
                Leave empty to turn it off.
              </p>
            )}
          </div>

          <div className="space-y-2 rounded-2xl bg-card/70 p-4 ring-1 ring-border/60">
            <Label htmlFor="settings-review-day" className="gap-1.5">
              <CalendarClock className="size-3.5 text-primary" />
              Weekly review nudge
            </Label>
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <Controller
                control={control}
                name="weeklyReviewDay"
                render={({ field }) => (
                  <Select
                    value={field.value || "none"}
                    onValueChange={(next) => {
                      const value = next === "none" ? "" : next;
                      field.onChange(value);
                      if (!value) {
                        setValue("weeklyReviewTime", "", { shouldDirty: true });
                      } else if (!watch("weeklyReviewTime")) {
                        setValue("weeklyReviewTime", "18:00", { shouldDirty: true });
                      }
                    }}
                  >
                    <SelectTrigger
                      id="settings-review-day"
                      className="h-11! w-full rounded-xl bg-card/80 px-3.5"
                    >
                      <SelectValue placeholder="No weekly review" />
                    </SelectTrigger>
                    <SelectContent className="rounded-2xl">
                      <SelectItem value="none">No weekly review</SelectItem>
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
                disabled={!reviewDay}
                className="h-11 w-[7.5rem] rounded-xl bg-card/80 px-3.5 text-base md:text-base"
                aria-invalid={Boolean(errors.weeklyReviewTime)}
                {...register("weeklyReviewTime")}
              />
            </div>
            {errors.weeklyReviewDay || errors.weeklyReviewTime ? (
              <p className="text-sm text-destructive">
                {errors.weeklyReviewDay?.message ?? errors.weeklyReviewTime?.message}
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-muted-foreground">
                A gentle reminder to open your weekly review.
              </p>
            )}
          </div>
        </div>
      </fieldset>

      <div className="flex flex-col gap-3 border-t border-border/60 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-1.5 text-xs leading-relaxed text-muted-foreground">
          <BellRing className="size-3.5 shrink-0" />
          Reminders show up in your in-app bell — no email needed.
        </p>
        <SubmitButton
          pending={saving}
          pendingText="Saving…"
          disabled={!isDirty && state.status !== "error"}
          className="h-11 shrink-0 px-6"
        >
          <Save className="size-4" />
          Save preferences
        </SubmitButton>
      </div>
    </form>
  );
}
