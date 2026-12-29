import { CircleAlert, CircleCheck } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

type FormMessageProps = {
  status: "error" | "success";
  message?: string | null;
  className?: string;
};

/** Calm inline banner for form-level feedback (server errors, notices). */
export function FormMessage({ status, message, className }: FormMessageProps) {
  if (!message) return null;

  const isError = status === "error";

  return (
    <Alert
      variant={isError ? "destructive" : "default"}
      className={cn(
        "rounded-2xl border-0 px-4 py-3",
        isError ? "bg-destructive/8" : "bg-primary/8 text-foreground",
        className,
      )}
    >
      {isError ? (
        <CircleAlert className="size-4" />
      ) : (
        <CircleCheck className="size-4 text-primary" />
      )}
      <AlertDescription className={cn(isError ? "text-destructive/90" : "text-foreground/80")}>
        {message}
      </AlertDescription>
    </Alert>
  );
}
