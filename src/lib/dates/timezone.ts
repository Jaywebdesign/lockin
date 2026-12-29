/**
 * Checks that a string is a valid IANA timezone name (e.g. "Africa/Lagos").
 * Uses the runtime's Intl database, so it works on both server and client.
 */
export function isValidTimezone(timezone: string): boolean {
  if (!timezone) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone }).format();
    return true;
  } catch {
    return false;
  }
}

/** Returns the IANA timezone of the given instant (or now) in the runtime. */
export function getRuntimeTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Lagos";
  } catch {
    return "Africa/Lagos";
  }
}

/** Lists supported IANA timezones for pickers. */
export function listTimezones(): string[] {
  try {
    return Intl.supportedValuesOf("timeZone");
  } catch {
    return ["Africa/Lagos", "UTC"];
  }
}
