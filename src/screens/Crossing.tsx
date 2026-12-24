import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Pause, Volume2, Waypoints, X } from "lucide-react";
import { CARDS } from "../data";
import { FOOL_JOURNEY } from "../data/fool-journey";
import { loadJourney, saveJourney } from "../lib/journeyProgress";
import { useSpeech } from "../lib/speech";
import { haptic } from "../lib/storage";
import { JourneyMap } from "../components/JourneyMap";
import { LivingEngraving } from "../living/engine";

const MAJORS = CARDS.filter((c) => c.cat === "major");
const BEAT_MAX = 185;

interface Beat {
  chapter: number;
  kind: "title" | "story" | "life" | "end";
  text: string;
}

/* Parte a narrativa em momentos curtos, sempre em fim de frase. */
function splitStory(text: string): string[] {
  const out: string[] = [];
  for (const s of text.split(/(?<=[.?!])\s+/)) {
    const last = out[out.length - 1];
    if (last && last.length + s.length < BEAT_MAX) out[out.length - 1] = last + " " + s;
    else out.push(s);
  }
  return out;
}

const BEATS: Beat[] = FOOL_JOURNEY.flatMap((ch, i) => [
  { chapter: i, kind: "title" as const, text: ch.title },
  ...splitStory(ch.text).map((text) => ({ chapter: i, kind: "story" as const, text })),
  { chapter: i, kind: "life" as const, text: ch.lifeStage.text },
]);
BEATS.push({ chapter: 21, kind: "end", text: "E o Louco parte outra vez." });

const firstBeat = (chapter: number) => BEATS.findIndex((b) => b.chapter === chapter);

const TRACKS = BEATS.map((b, i) => ({
  id: String(i),
  title: b.kind === "life" ? "Na vida: " + FOOL_JOURNEY[b.chapter].lifeStage.label : "",
  text: b.kind === "title" ? MAJORS[b.chapter].pt + ". " + b.text + "." : b.text,
}));

/* A travessia: cada gravura de 1909 imprime-se na folha e ganha vida, e a
   história escreve-se por baixo. No fim, volta a do Louco. */
export function Crossing() {
  const navigate = useNavigate();
  const [start] = useState(loadJourney);
  const [index, setIndex] = useState(() => firstBeat(start.last >= 21 ? 0 : start.last));
  const [seen, setSeen] = useState(start.seen);
  const [arrived, setArrived] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const speech = useSpeech((i) => setIndex(i));

  const beat = BEATS[index];
  const { chapter } = beat;
  const ended = beat.kind === "end";
  const ch = FOOL_JOURNEY[chapter];
  const card = MAJORS[chapter];

  const canvas = useRef<HTMLCanvasElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const engine = useRef<LivingEngraving | null>(null);
  const [drawn] = useState(LivingEngraving.supported);

  useEffect(() => {
    if (!drawn || !canvas.current || !sheet.current) return;
    const live = new LivingEngraving(canvas.current, {
      still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      onArrive: () => {
        setArrived(true);
        haptic(12);
      },
    });
    engine.current = live;
    // A gravura enquadra-se na parte que a folha deixa à vista.
    const measure = () => live.setVisible(sheet.current!.offsetTop + 2);
    const watch = new ResizeObserver(measure);
    watch.observe(sheet.current);
    watch.observe(canvas.current);
    measure();
    return () => {
      watch.disconnect();
      live.destroy();
      engine.current = null;
    };
  }, [drawn]);

  useEffect(() => {
    const live = engine.current;
    if (!live) {
      setArrived(true);
      return;
    }
    if (ended) {
      setArrived(true);
      void live.go(0);
      return;
    }
    setArrived(false);
    void live.go(chapter);
    // A seguinte carrega enquanto lês esta.
    const t = window.setTimeout(() => {
      if (MAJORS[chapter + 1]) live.load(chapter + 1).catch(() => {});
    }, 2500);
    return () => window.clearTimeout(t);
  }, [chapter, ended]);

  useEffect(() => {
    engine.current?.look(ended ? 0 : chapter, ended ? 0 : index - firstBeat(chapter));
  }, [index, chapter, ended]);

  useEffect(() => {
    if (arrived) setSeen((s) => (s.includes(chapter) ? s : [...s, chapter]));
  }, [arrived, chapter]);

  useEffect(() => saveJourney({ seen, last: chapter }), [seen, chapter]);

  function show(i: number) {
    if (i < 0 || i >= BEATS.length) return;
    if (speech.status === "playing") {
      speech.playTracks(TRACKS, i);
      return;
    }
    if (speech.status === "paused") speech.stop();
    setIndex(i);
  }

  function onVoice() {
    haptic(10);
    if (speech.status === "idle") speech.playTracks(TRACKS, index);
    else speech.toggle();
  }

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    if (mapOpen) return;
    if (e.key === "ArrowRight") show(index + 1);
    if (e.key === "ArrowLeft") show(index - 1);
    if (e.key === "Escape") navigate("/jornada");
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const within = useMemo(() => {
    const all = BEATS.filter((b) => b.chapter === chapter);
    return (index - firstBeat(chapter) + 1) / all.length;
  }, [index, chapter]);

  return (
    <main className={"crossing" + (arrived ? " has-arrived" : "")}>
      <h1 className="sr-only">Travessia do Louco</h1>
      <div className="book">
        {drawn ? (
          <canvas ref={canvas} className="plate" aria-hidden="true" />
        ) : (
          <img
            className="plate"
            src={`${import.meta.env.BASE_URL}gravuras/${String(ended ? 0 : chapter).padStart(2, "0")}/chapa.webp`}
            alt=""
          />
        )}

        {/* Tocar na gravura avança; no terço esquerdo, recua. */}
        <button type="button" className="tap-back" tabIndex={-1} aria-hidden="true" onClick={() => show(index - 1)} />
        <button type="button" className="tap-next" tabIndex={-1} aria-hidden="true" onClick={() => show(index + 1)} />

        <div className="crossing-top">
          <button type="button" className="round-btn" aria-label="Sair da travessia" onClick={() => navigate("/jornada")}>
            <X size={20} />
          </button>
          <button type="button" className="round-btn" aria-label="Abrir o mapa da jornada" onClick={() => setMapOpen(true)}>
            <Waypoints size={19} />
          </button>
        </div>

        <div ref={sheet} className={"leaf leaf-" + beat.kind}>
          <div className="crossing-progress" aria-hidden="true">
            {FOOL_JOURNEY.map((f, i) => (
              <span key={f.roman}>
                <i style={{ transform: `scaleX(${i < chapter ? 1 : i === chapter ? within : 0})` }} />
              </span>
            ))}
          </div>
          <div className="crossing-text" aria-live={speech.status === "playing" ? "off" : "polite"}>
            <div key={index} className={"beat beat-" + beat.kind}>
              {beat.kind === "title" && (
                <>
                  <p className="beat-card">
                    <Link to={"/carta/" + card.slug} aria-label={"Abrir a ficha de " + card.pt}>
                      {ch.roman === "0" ? "" : ch.roman + ". "}
                      {card.pt}
                    </Link>
                  </p>
                  <h2>{beat.text}</h2>
                </>
              )}
              {beat.kind === "story" && <p>{beat.text}</p>}
              {beat.kind === "life" && (
                <>
                  <h3>Na vida: {ch.lifeStage.label}</h3>
                  <p>{beat.text}</p>
                </>
              )}
              {beat.kind === "end" && (
                <>
                  <h2>{beat.text}</h2>
                  <button type="button" className="ink-btn" onClick={() => show(0)}>
                    Voltar ao primeiro passo
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="crossing-controls">
            <button type="button" className="icon-btn" aria-label="Recuar" disabled={index === 0} onClick={() => show(index - 1)}>
              <ChevronLeft size={26} />
            </button>
            <button type="button" className="crossing-voice" onClick={onVoice} disabled={!speech.supported}>
              {speech.status === "playing" ? <Pause size={18} /> : <Volume2 size={18} />}
              {speech.status === "playing" ? "Pausar a voz" : "Ouvir a história"}
            </button>
            <button
              type="button"
              className="icon-btn"
              aria-label="Avançar"
              disabled={index === BEATS.length - 1}
              onClick={() => show(index + 1)}
            >
              <ChevronRight size={26} />
            </button>
          </div>
        </div>
      </div>

      {mapOpen && (
        <JourneyMap
          seen={seen}
          active={chapter}
          onClose={() => setMapOpen(false)}
          onPick={(i) => {
            setMapOpen(false);
            show(firstBeat(i));
          }}
        />
      )}
    </main>
  );
}
