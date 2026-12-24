import { NEWS_ID } from "../data/news";
import { load, save } from "./storage";

const KEY = "ts-novidades";
const OPEN = "ts-abrir-novidades";

/* Lido ao carregar o módulo, antes de a app escrever seja o que for:
   quem abre pela primeira vez já tem a dica de boas-vindas no Início. */
const returning = (() => {
  try {
    return Object.keys(localStorage).some((k) => k.startsWith("ts-"));
  } catch {
    return false;
  }
})();

export function newsPending(): boolean {
  if (load<string | null>(KEY, null) === NEWS_ID) return false;
  if (!returning) {
    markNewsSeen();
    return false;
  }
  return true;
}

export const markNewsSeen = () => save(KEY, NEWS_ID);

export const openNews = () => window.dispatchEvent(new Event(OPEN));

export function onOpenNews(fn: () => void) {
  window.addEventListener(OPEN, fn);
  return () => window.removeEventListener(OPEN, fn);
}
