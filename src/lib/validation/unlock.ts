export function parseConfirmedUtcUnlock(value: string | undefined, confirmation: string | undefined, now = new Date()): Date {
  const timestamp = value?.trim();
  if (!timestamp || !confirmation || confirmation.trim() !== timestamp || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(timestamp)) {
    throw new Error("Set one confirmed ISO-8601 UTC RAMADAN_UNLOCK_AT value in both required variables.");
  }
  const unlockAt = new Date(timestamp);
  if (!Number.isFinite(unlockAt.getTime()) || unlockAt.toISOString() !== timestamp || unlockAt <= now) {
    throw new Error("The confirmed unlock time must be a valid future UTC timestamp.");
  }
  return unlockAt;
}

export function cairoMidnightFromDate(value: string, now = new Date()): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("Invalid unlock date.");
  const [year, month, day] = value.split("-").map(Number);
  const localAsUtc = Date.UTC(year, month - 1, day);
  const check = new Date(localAsUtc);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) throw new Error("Invalid unlock date.");
  let candidate = localAsUtc;
  const formatter = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const parts = Object.fromEntries(formatter.formatToParts(new Date(candidate)).map((part) => [part.type, part.value]));
    const representedAsUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second));
    candidate += localAsUtc - representedAsUtc;
  }
  const result = new Date(candidate);
  if (result <= now) throw new Error("Unlock date must be in the future.");
  return result;
}
