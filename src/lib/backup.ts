/* Cópia de segurança num ficheiro. Só entram os conteúdos do utilizador:
   nunca o código de administrador nem o identificador anónimo. */

const isList = (v: unknown) => Array.isArray(v);
const isRecord = (v: unknown) => typeof v === "object" && v !== null && !Array.isArray(v);

const KEYS: Record<string, (v: unknown) => boolean> = {
  "ts-diary": isRecord,
  "ts-favorites": isList,
  "ts-readings": isList,
  "ts-admin-history": isList,
  "ts-daily-history": isList,
  "ts-journey": isRecord,
  "ts-reversed-v2": (v) => typeof v === "boolean",
};

const APP = "tarot-3sigilos";

export function downloadBackup() {
  const data: Record<string, unknown> = {};
  for (const key of Object.keys(KEYS)) {
    const raw = localStorage.getItem(key);
    if (raw !== null) data[key] = JSON.parse(raw);
  }
  const blob = new Blob([JSON.stringify({ app: APP, version: 1, data }, null, 1)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const d = new Date();
  a.href = url;
  a.download = `tarot-3sigilos-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/* Lê e valida o ficheiro sem escrever nada. Devolve null se não servir. */
export async function readBackup(file: File): Promise<Record<string, unknown> | null> {
  try {
    const parsed = JSON.parse(await file.text());
    if (parsed?.app !== APP || !isRecord(parsed.data)) return null;
    const entries = Object.entries(parsed.data).filter(([k, v]) => Object.keys(KEYS).includes(k) && KEYS[k](v));
    return entries.length ? Object.fromEntries(entries) : null;
  } catch {
    return null;
  }
}

export function applyBackup(data: Record<string, unknown>) {
  for (const [k, v] of Object.entries(data)) localStorage.setItem(k, JSON.stringify(v));
}
