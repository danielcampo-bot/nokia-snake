// Local top-10 scores (localStorage). No network.

const LB_KEY = "nokia-snake:leaderboard";
const LAST_NAME_KEY = "nokia-snake:lastName";
export const MAX_NAME_LEN = 8;
const MAX_ENTRIES = 10;

export function readLastName() {
  try {
    const raw = localStorage.getItem(LAST_NAME_KEY);
    return typeof raw === "string" ? raw.slice(0, MAX_NAME_LEN) : "";
  } catch {
    return "";
  }
}

export function writeLastName(name) {
  try {
    localStorage.setItem(LAST_NAME_KEY, name);
  } catch {
    /* ignore */
  }
}

export function normalizeName(raw) {
  const trimmed = String(raw ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (!trimmed) return null;
  const cleaned = trimmed
    .replace(/[^a-zA-Z0-9 _-]/g, "")
    .slice(0, MAX_NAME_LEN)
    .trim();
  return cleaned || null;
}

export function loadEntries() {
  try {
    const raw = localStorage.getItem(LB_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (e) =>
          e &&
          typeof e.name === "string" &&
          typeof e.score === "number" &&
          Number.isFinite(e.score)
      )
      .map((e) => ({
        name: e.name.slice(0, MAX_NAME_LEN),
        score: Math.max(0, Math.floor(e.score)),
        at: typeof e.at === "string" ? e.at : new Date().toISOString(),
      }));
  } catch {
    return [];
  }
}

function saveEntries(entries) {
  try {
    localStorage.setItem(LB_KEY, JSON.stringify(entries));
  } catch {
    /* ignore */
  }
}

export function recordEntry(name, score) {
  const safeName = normalizeName(name) ?? (typeof name === "string" ? name.trim().slice(0, MAX_NAME_LEN) : null);
  if (!safeName) return loadEntries();

  const entries = loadEntries();
  entries.push({
    name: safeName,
    score: Math.max(0, Math.floor(score)),
    at: new Date().toISOString(),
  });
  entries.sort((a, b) => b.score - a.score || a.at.localeCompare(b.at));
  const top = entries.slice(0, MAX_ENTRIES);
  saveEntries(top);
  return top;
}

export function toRankedList(entries) {
  return entries.slice(0, MAX_ENTRIES).map((e, i) => ({
    rank: i + 1,
    name: e.name,
    score: e.score,
  }));
}
