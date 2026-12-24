import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { markNewsSeen, newsPending, onOpenNews } from "../lib/news";

const NewsDialog = lazy(() => import("./NewsDialog"));

/* Abre uma vez no Início, depois do ecrã de arranque, e sempre que se
   pede nas Definições. Só conta como vista quando se fecha. */
export function News() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (pathname !== "/" || !newsPending()) return;
    const t = window.setTimeout(() => setOpen(true), 1500);
    return () => window.clearTimeout(t);
  }, [pathname]);
  useEffect(() => onOpenNews(() => setOpen(true)), []);

  const close = useCallback(() => {
    markNewsSeen();
    setOpen(false);
  }, []);

  if (!open) return null;
  return (
    <Suspense fallback={null}>
      <NewsDialog onClose={close} />
    </Suspense>
  );
}
