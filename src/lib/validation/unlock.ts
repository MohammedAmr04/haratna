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
