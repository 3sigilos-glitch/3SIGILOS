import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { cardBySlug } from "../data";
import type { NewsArt as Art } from "../data/news";
import { SPREADS } from "../data/spreads";
import { CardBack } from "./CardBack";
import { SpreadTable } from "./SpreadTable";
import { TurnCard } from "./TurnCard";

const MAGO = import.meta.env.BASE_URL + "gravuras/01/";

/* O Mago a mexer-se. O filme vem inteiro por fetch, como na Travessia,
   para ficar guardado e funcionar também no Safari. */
function Film({ active }: { active: boolean }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState("");
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const saving = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (reduced || saving) return;
    const stop = new AbortController();
    let url = "";
    fetch(MAGO + "filme.mp4", { signal: stop.signal })
      .then((r) => (r.ok ? r.blob() : Promise.reject()))
      .then((b) => {
        if (stop.signal.aborted) return;
        url = URL.createObjectURL(b);
        setSrc(url);
      })
      .catch(() => {
        // sem rede fica a gravura
      });
    return () => {
      stop.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [reduced]);

  useEffect(() => {
    const v = ref.current;
    if (!v || !src) return;
    if (active) v.play().catch(() => {});
    else v.pause();
  }, [active, src]);

  return (
    <div className="news-film">
      <img src={MAGO + "chapa.webp"} alt="" />
      {src && (
        <video
          ref={ref}
          src={src}
          className={playing ? "on" : undefined}
          muted
          loop
          playsInline
          onPlaying={() => setPlaying(true)}
        />
      )}
    </div>
  );
}

function Daily({ active }: { active: boolean }) {
  const [turned, setTurned] = useState(false);
  useEffect(() => {
    if (!active) return;
    const t = window.setTimeout(() => setTurned(true), 900);
    return () => window.clearTimeout(t);
  }, [active]);
  return (
    <div className="news-daily">
      <TurnCard card={cardBySlug("the-moon")!} width={330} turned={turned} animate eager />
    </div>
  );
}

const CELTIC = SPREADS.find((s) => s.positions?.length === 10)!.positions!;
const DEALT = [
  "the-hermit", "strength", "the-empress", "the-chariot", "the-magician",
  "temperance", "the-fool", "justice", "the-moon", "wheel-of-fortune",
].map((slug) => ({ slug, reversed: false }));

export function NewsArt({ art, active }: { art: Art; active: boolean }) {
  // Cada imagem só se monta quando a página aparece, e a animação começa aí.
  const [shown, setShown] = useState(active);
  useEffect(() => {
    if (active) setShown(true);
  }, [active]);

  return (
    <div className={"news-art " + art} aria-hidden="true" {...{ inert: "" }}>
      {shown && art === "film" && <Film active={active} />}
      {shown && art === "daily" && <Daily active={active} />}
      {shown && art === "table" && <SpreadTable cards={DEALT} positions={CELTIC} onSelect={() => {}} deal />}
      {shown && art === "guess" && (
        <>
          <p>conflito, derrota, vitória vazia</p>
          <div className="news-fan">
            {[-2, -1, 0, 1, 2].map((n) => (
              <span key={n} style={{ "--n": n } as React.CSSProperties}>
                <CardBack />
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
