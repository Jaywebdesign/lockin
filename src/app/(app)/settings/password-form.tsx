"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, KeyRound, LoaderCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { changePasswordAction } from "@/actions/auth";
import { FormMessage } from "@/components/shared/form-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActionState } from "@/lib/actions";
import { applyServerFieldErrors } from "@/lib/forms";
import { changePasswordSchema, type ChangePasswordInput } from "@/lib/validations/auth";

/** Password change with current-password confirmation. */
export function PasswordForm() {
  const [state, setState] = useState<ActionState>({ status: "idle" });
  const [show, setShow] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
    mode: "onTouched",
    defaultValues: { currentPassword: "", password: "", confirmPassword: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    setState({ status: "idle" });
    const result = await changePasswordAction(values);
    if (result.status === "error") {
      setState(result);
      applyServerFieldErrors(setError, result.fieldErrors);
      return;
    }
    reset();
    setState(result);
    toast.success(result.message ?? "Password updated.");
  });

  const inputType = show ? "text" : "password";

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {state.status === "error" ? (
        <FormMessage status="error" message={state.message} />
      ) : null}
      {state.status === "success" ? (
        <FormMessage status="success" message={state.message} />
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="current-password">Current password</Label>
        <Input
          id="current-password"
          type={inputType}
          autoComplete="current-password"
          className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
          aria-invalid={Boolean(errors.currentPassword)}
          {...register("currentPassword")}
        />
        {errors.currentPassword ? (
          <p className="text-sm text-destructive">{errors.currentPassword.message}</p>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="new-password">New password</Label>
          <Input
            id="new-password"
            type={inputType}
            autoComplete="new-password"
            className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
            aria-invalid={Boolean(errors.password)}
            {...register("password")}
          />
          {errors.password ? (
            <p className="text-sm text-destructive">{errors.password.message}</p>
          ) : (
            <p className="text-xs text-muted-foreground">At least 8 characters.</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="confirm-new-password">Confirm new password</Label>
          <Input
            id="confirm-new-password"
            type={inputType}
            autoComplete="new-password"
            className="h-11 rounded-xl bg-card/80 px-3.5 text-base md:text-base"
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register("confirmPassword")}
          />
          {errors.confirmPassword ? (
            <p className="text-sm text-destructive">{errors.confirmPassword.message}</p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setShow((value) => !value)}
          className="h-9 self-start rounded-full px-3 text-xs text-muted-foreground"
        >
          {show ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
          {show ? "Hide passwords" : "Show passwords"}
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-11 shrink-0 rounded-full px-6"
        >
          {isSubmitting ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <KeyRound className="size-4" />
          )}
          {isSubmitting ? "Updating…" : "Update password"}
        </Button>
      </div>
    </form>
  );
}
