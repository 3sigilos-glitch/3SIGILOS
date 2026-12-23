import { useEffect } from "react";

/* Folhas modais: Escape fecha, a página por trás não rola, e o foco
   volta ao botão que abriu a folha. */
export function useSheet(onClose: () => void) {
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
      opener?.focus?.({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
}
