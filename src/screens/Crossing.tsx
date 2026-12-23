import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Pause, Volume2, Waypoints, X } from "lucide-react";
import { CARDS, cardImgURL } from "../data";
import { FOOL_JOURNEY } from "../data/fool-journey";
import { loadJourney, saveJourney } from "../lib/journeyProgress";
import { useSpeech } from "../lib/speech";
import { haptic } from "../lib/storage";
import { EightMark, JourneyMap } from "../components/JourneyMap";
import { JourneySky } from "../components/JourneySky";
import { JourneyWorld } from "../components/JourneyWorld";
import { TurnCard } from "../components/TurnCard";

const MAJORS = CARDS.filter((c) => c.cat === "major");
const WALK_MS = 2600;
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

/* A travessia: o Louco caminha de arcano em arcano e a história conta-se
   aos poucos, por baixo dos pés dele. */
export function Crossing() {
  const navigate = useNavigate();
  const [start] = useState(loadJourney);
  const [index, setIndex] = useState(() => firstBeat(start.last >= 21 ? 0 : start.last));
  const [seen, setSeen] = useState(start.seen);
  const [walking, setWalking] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const speech = useSpeech((i) => setIndex(i));

  const beat = BEATS[index];
  const { chapter } = beat;
  const ch = FOOL_JOURNEY[chapter];
  const card = MAJORS[chapter];
  const previous = useRef(chapter);

  // Ao mudar de capítulo: caminhar, chegar, e só então a carta se vira.
  useEffect(() => {
    const still = previous.current === chapter;
    const near = Math.abs(chapter - previous.current) === 1;
    previous.current = chapter;
    setArrived(false);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const wait = reduced ? 0 : still ? 900 : near ? WALK_MS : 700;
    setWalking(near && !reduced);
    const t = window.setTimeout(() => {
      setWalking(false);
      setArrived(true);
      if (!still) haptic(14);
      setSeen((s) => (s.includes(chapter) ? s : [...s, chapter]));
    }, wait);
    return () => window.clearTimeout(t);
  }, [chapter]);

  useEffect(() => saveJourney({ seen, last: chapter }), [seen, chapter]);

  // A gravura seguinte carrega enquanto lês esta, para se virar já pronta.
  useEffect(() => {
    if (MAJORS[chapter + 1]) new Image().src = cardImgURL(MAJORS[chapter + 1], 640);
  }, [chapter]);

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
    <main className={"crossing" + (walking ? " is-walking" : "") + (beat.kind === "end" ? " is-end" : "")}>
      <h1 className="sr-only">Travessia do Louco</h1>
      <JourneySky chapter={chapter} />

      {beat.kind !== "end" ? (
        <Link
          key={card.slug}
          to={"/carta/" + card.slug}
          className="crossing-card"
          aria-label={"Abrir a ficha de " + card.pt}
        >
          <TurnCard card={card} width={640} turned={arrived} animate eager />
        </Link>
      ) : (
        <div className="crossing-eight end-figure drawn-late">
          <EightMark />
        </div>
      )}

      <JourneyWorld chapter={chapter} walking={walking} />

      {/* Tocar no cenário avança; no terço esquerdo, recua. */}
      <button type="button" className="tap-back" tabIndex={-1} aria-hidden="true" onClick={() => show(index - 1)} />
      <button type="button" className="tap-next" tabIndex={-1} aria-hidden="true" onClick={() => show(index + 1)} />

      <div className="crossing-top">
        <div className="crossing-progress" aria-hidden="true">
          {FOOL_JOURNEY.map((f, i) => (
            <span key={f.roman}>
              <i style={{ transform: `scaleX(${i < chapter ? 1 : i === chapter ? within : 0})` }} />
            </span>
          ))}
        </div>
        <button type="button" className="icon-btn" aria-label="Sair da travessia" onClick={() => navigate("/jornada")}>
          <X size={22} />
        </button>
        <button type="button" className="icon-btn" aria-label="Abrir o mapa da jornada" onClick={() => setMapOpen(true)}>
          <Waypoints size={21} />
        </button>
      </div>

      <div className="crossing-text" aria-live={speech.status === "playing" ? "off" : "polite"}>
        <div key={index} className={"beat beat-" + beat.kind}>
          {beat.kind === "title" && (
            <>
              <p className="beat-card">
                {ch.roman === "0" ? "" : ch.roman + ". "}
                {card.pt}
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
              <button type="button" className="gold-btn" onClick={() => show(0)}>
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
