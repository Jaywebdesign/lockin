import { revalidatePath } from "next/cache";

const APP_PATHS = [
  "/dashboard",
  "/goals",
  "/tasks",
  "/habits",
  "/progress",
  "/reviews",
  "/settings",
] as const;

/**
 * Refreshes the cached payload of the main app routes after a mutation.
 * Most app pages are dynamic (they read session cookies), but this keeps
 * client-side router cache entries and any future static shells in sync.
 */
export function revalidateApp(): void {
  for (const path of APP_PATHS) {
    revalidatePath(path);
  }
}
