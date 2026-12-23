import { load, save } from "./storage";

/* Onde o Louco vai, guardado só neste dispositivo. */
const KEY = "ts-journey";

export interface JourneyProgress {
  seen: number[];
  last: number;
}

const valid = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < 22;

export function loadJourney(): JourneyProgress {
  const p = load<Partial<JourneyProgress> | null>(KEY, null);
  return {
    seen: Array.isArray(p?.seen) ? [...new Set(p.seen.filter(valid))] : [],
    last: valid(p?.last) ? p.last : 0,
  };
}

export function saveJourney(p: JourneyProgress) {
  save(KEY, p);
}
