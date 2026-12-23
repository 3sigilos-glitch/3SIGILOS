import { load, save } from "./storage";

/* Cliente da area do administrador. O segredo do administrador fica so
   neste dispositivo (localStorage) e viaja em cada pedido para o proxy
   /api/analise, que o compara com ADMIN_TOKEN. O segredo nunca esta no
   pacote da app. */

const KEY = "ts-admin-token";

export function adminToken(): string {
  return load<string>(KEY, "");
}
export function isAdmin(): boolean {
  return adminToken().trim().length > 0;
}
export function setAdmin(token: string) {
  save(KEY, token.trim());
}
export function clearAdmin() {
  save(KEY, "");
}

export interface Msg {
  role: "user" | "model";
  text: string;
}

/* Historico das analises, guardado so neste dispositivo. */
export interface SavedReading {
  id: string;
  created: number;
  updated: number;
  title: string;
  messages: Msg[];
}

const HIST_KEY = "ts-admin-history";
const HIST_CAP = 80;

export function newReadingId(): string {
  return crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export function readingTitle(messages: Msg[]): string {
  const first = messages.find((m) => m.role === "user");
  const t = (first?.text ?? "").trim().replace(/\s+/g, " ");
  if (!t) return "Análise sem título";
  return t.length > 72 ? t.slice(0, 72).trimEnd() + "…" : t;
}

export function loadHistory(): SavedReading[] {
  const list = load<SavedReading[]>(HIST_KEY, []);
  return Array.isArray(list) ? list : [];
}

/* Grava (ou atualiza) uma analise, deixando a mais recente no topo. */
export function saveReading(reading: SavedReading): void {
  const rest = loadHistory().filter((r) => r.id !== reading.id);
  rest.unshift(reading);
  save(HIST_KEY, rest.slice(0, HIST_CAP));
}

export function deleteReading(id: string): void {
  save(
    HIST_KEY,
    loadHistory().filter((r) => r.id !== id)
  );
}

/* POST com tempo limite e sem cache, para o service worker nao servir
   uma pagina guardada em vez da resposta do proxy. */
async function postAnalise(payload: unknown, timeoutMs: number): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch("/api/analise", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: ctrl.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

function isJson(res: Response): boolean {
  return (res.headers.get("content-type") ?? "").includes("application/json");
}

export type ValidateResult = "ok" | "wrong" | "unconfigured" | "offline" | "stale";

/* Confirma o token no proxy, sem gastar nada da IA. Distingue os casos
   para o ecra de entrada dizer o que se passa. */
export async function validateAdmin(token: string): Promise<ValidateResult> {
  try {
    const res = await postAnalise({ token: token.trim(), validate: true }, 20000);
    // Resposta que nao e JSON: quase sempre a pagina em cache do service
    // worker, ou seja, a app esta numa versao antiga.
    if (!isJson(res) && res.ok) return "stale";
    if (res.ok) return "ok";
    if (res.status === 401) return "wrong";
    if (res.status === 503 || res.status === 404) return "unconfigured";
    return "offline";
  } catch {
    return "offline";
  }
}

export type AnaliseResult =
  | { ok: true; text: string }
  | { ok: false; detail: string; unauthorized?: boolean };

function diagnose(status: number, error?: string, googleMessage?: string): string {
  if (googleMessage) return "Google " + status + ": " + googleMessage;
  if (status === 404) return "O proxy /api/analise não foi encontrado (função não publicada)";
  if (error === "por-configurar" || status === 503) return "Falta ADMIN_TOKEN ou GEMINI_API_KEY no Vercel";
  if (error === "gemini") return "A Google recusou o pedido (chave inválida ou facturação por activar)";
  if (error === "limite") return "Atingido o tecto diário de segurança da análise";
  if (error === "rede") return "O servidor não conseguiu falar com a Google";
  if (error === "vazio") return "A Google respondeu vazio";
  return "Erro " + status + (error ? " (" + error + ")" : "");
}

const STALE =
  "A app parece estar numa versão antiga guardada. Fecha-a por completo e reabre (ou recarrega a página) e tenta outra vez.";

/* Envia toda a conversa e devolve a resposta seguinte da app. */
export async function requestAnalise(messages: Msg[]): Promise<AnaliseResult> {
  const token = adminToken();
  if (!token) return { ok: false, detail: "Sessão de administrador terminada", unauthorized: true };
  try {
    const res = await postAnalise({ token, messages }, 45000);
    if (res.status === 401) {
      return { ok: false, detail: "Token de administrador inválido", unauthorized: true };
    }
    if (!isJson(res)) {
      return { ok: false, detail: STALE };
    }
    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        googleStatus?: number;
        googleMessage?: string;
      };
      return { ok: false, detail: diagnose(res.status, body.error, body.googleMessage) };
    }
    const body = (await res.json().catch(() => ({}))) as { text?: string };
    if (!body.text) return { ok: false, detail: "Resposta sem texto" };
    return { ok: true, text: body.text };
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") {
      return { ok: false, detail: "A resposta demorou demasiado. Tenta outra vez." };
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      return { ok: false, detail: "Estás sem ligação à internet." };
    }
    return { ok: false, detail: "Não foi possível falar com o servidor. Tenta outra vez daqui a pouco." };
  }
}
