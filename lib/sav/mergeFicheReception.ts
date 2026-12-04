type FicheRow = Record<string, unknown>;

function hasValue(value: unknown) {
  if (value == null) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

/** Keeps the latest non-empty value of each field across every saved fiche. */
export function mergeFicheReceptionRows<T extends FicheRow>(rows: T[]): T | null {
  if (rows.length === 0) return null;
  const merged: FicheRow = {};
  for (const row of [...rows].reverse()) {
    for (const [key, value] of Object.entries(row)) {
      if (hasValue(value)) merged[key] = value;
    }
  }
  return merged as T;
}
