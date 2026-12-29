import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

/**
 * Copies field errors returned by a server action onto a react-hook-form
 * instance so they show up next to the matching inputs.
 */
export function applyServerFieldErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  fieldErrors?: Record<string, string[] | undefined>,
): void {
  if (!fieldErrors) return;

  for (const [name, messages] of Object.entries(fieldErrors)) {
    const message = messages?.[0];
    if (message) {
      setError(name as Path<T>, { type: "server", message });
    }
  }
}
