import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { m, useReducedMotion } from "framer-motion";
import { Link } from "react-router-dom";
import { Footprints, Pause, Play, SkipBack, SkipForward, Infinity as InfinityIcon, Waypoints } from "lucide-react";
import { CARDS, Card } from "../data";
import { FOOL_JOURNEY } from "../data/fool-journey";
import { useSpeech } from "../lib/speech";
import { haptic } from "../lib/storage";
import { loadJourney, saveJourney } from "../lib/journeyProgress";
import { EightMark, JourneyMap } from "../components/JourneyMap";
import { JourneySky } from "../components/JourneySky";
import { TurnCard } from "../components/TurnCard";

const MAJORS: Card[] = CARDS.filter((c) => c.cat === "major");
const RATES = [0.75, 1, 1.25, 1.5];

interface Point {
  x: number;
  y: number;
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/* Constrói um caminho suave que passa por todos os nós do trilho. */
function buildPath(points: Point[]): string {
  if (points.length < 2) return "";
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const p0 = points[i - 1];
    const p1 = points[i];
    const midY = (p0.y + p1.y) / 2;
    d += ` C ${p0.x} ${midY}, ${p1.x} ${midY}, ${p1.x} ${p1.y}`;
  }
  return d;
}

/* Fracção do caminho percorrida em cada nó, para o ouro avançar com o Louco. */
function pathFractions(points: Point[]): number[] {
  const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
  const lengths = points.map((_, i) => {
    if (i === 0) return 0;
    el.setAttribute("d", buildPath(points.slice(0, i + 1)));
    return el.getTotalLength();
  });
  const total = lengths[lengths.length - 1] || 1;
  return lengths.map((l) => l / total);
}

export function Journey() {
  const reduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const textRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [points, setPoints] = useState<Point[]>([]);
  const [textRects, setTextRects] = useState<Rect[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [active, setActive] = useState(0);
  const [ended, setEnded] = useState(false);
  const [entered, setEntered] = useState(reduced ?? false);
  const suppressObserver = useRef(false);
  const releaseTimer = useRef(0);

  // Progresso: as cartas por visitar esperam de face para baixo.
  const [start] = useState(loadJourney);
  const [seen, setSeen] = useState(start.seen);
  const [mapOpen, setMapOpen] = useState(false);
  const moved = useRef(false);

  useEffect(() => {
    if (active !== 0) moved.current = true;
    // Uma pausa curta: quem passa a correr não vira as cartas todas.
    const t = window.setTimeout(
      () => setSeen((s) => (s.includes(active) ? s : [...s, active])),
      moved.current ? 260 : 1100
    );
    return () => window.clearTimeout(t);
  }, [active]);

  useEffect(() => {
    saveJourney({ seen, last: moved.current ? active : start.last });
  }, [seen, active, start.last]);

  useEffect(() => () => window.clearTimeout(releaseTimer.current), []);

  const speech = useSpeech((index) => {
    goTo(index, false);
  });

  // Cada faixa lê a narrativa e, no fim, o bloco da fase da vida.
  const tracks = useMemo(
    () =>
      FOOL_JOURNEY.map((ch) => ({
        id: ch.cardEn,
        title: ch.roman === "0" ? ch.title : ch.roman + ". " + ch.title,
        text: ch.text + " Na vida: " + ch.lifeStage.label + ". " + ch.lifeStage.text,
      })),
    []
  );

  // Mede as posições dos nós para desenhar o caminho e posicionar o orbe.
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const measure = () => {
      const cRect = container.getBoundingClientRect();
      const pts = nodeRefs.current.map((el, i) => {
        if (!el) return { x: 0, y: 0 };
        const r = el.getBoundingClientRect();
        // Âncora na margem interior da carta (o lado do texto), para o
        // caminho serpentear entre as cartas sem o orbe as tapar.
        const x = i % 2 === 0 ? r.right - cRect.left + 5 : r.left - cRect.left - 5;
        return { x, y: r.top - cRect.top + r.height / 2 };
      });
      setPoints(pts);
      // Zonas de texto, para a linha dourada desvanecer por trás delas
      // e não roubar legibilidade.
      setTextRects(
        textRefs.current
          .filter((el): el is HTMLDivElement => el !== null)
          .map((el) => {
            const r = el.getBoundingClientRect();
            return {
              x: r.left - cRect.left - 10,
              y: r.top - cRect.top - 10,
              w: r.width + 20,
              h: r.height + 20,
            };
          })
      );
      setSize({ w: container.offsetWidth, h: container.offsetHeight });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  // Sincroniza o capítulo activo com o scroll.
  useEffect(() => {
    const sections = nodeRefs.current.filter(Boolean) as HTMLDivElement[];
    if (sections.length === 0) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (suppressObserver.current) return;
        for (const e of entries) {
          if (e.isIntersecting) {
            const i = Number((e.target as HTMLElement).dataset.index);
            setActive(i);
          }
        }
      },
      { rootMargin: "-40% 0px -50% 0px" }
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [entered]);

  useEffect(() => {
    if (reduced) {
      setEntered(true);
      return;
    }
    const t = window.setTimeout(() => setEntered(true), 900);
    return () => window.clearTimeout(t);
  }, [reduced]);

  function goTo(index: number, fromTap: boolean) {
    setActive(index);
    if (fromTap) haptic(8);
    suppressObserver.current = true;
    // Saltos longos vão directos: rolar 20 capítulos demorava e enjoava.
    const far = Math.abs(index - active) > 2;
    nodeRefs.current[index]?.scrollIntoView({
      behavior: reduced || far ? "auto" : "smooth",
      block: "center",
    });
    window.clearTimeout(releaseTimer.current);
    releaseTimer.current = window.setTimeout(() => {
      suppressObserver.current = false;
    }, 900);
  }

  /* Ir para um capítulo por toque: se a voz está a contar, segue para lá. */
  function jump(index: number) {
    if (speech.status === "playing") {
      haptic(8);
      speech.playTracks(tracks, index);
      return;
    }
    if (speech.status === "paused") speech.stop();
    goTo(index, true);
  }

  function onPlayPause() {
    haptic(10);
    if (speech.status === "idle") {
      speech.playTracks(tracks, active);
    } else {
      speech.toggle();
    }
  }

  const pathD = useMemo(() => buildPath(points), [points]);
  const fractions = useMemo(() => pathFractions(points), [points]);
  const orb = points[active];

  return (
    <main className="journey">
      <JourneySky chapter={active} />

      <header className="journey-head">
        <h1>A Jornada do Louco</h1>
        <p>
          Os 22 Arcanos Maiores contam uma única viagem: a do Louco, do salto inicial à dança
          final do Mundo. Percorre o caminho, ou deixa que a voz o conte.
        </p>
        <Link to="/jornada/travessia" className="gold-btn">
          <Footprints size={18} />
          {start.last > 0 && start.last < 21
            ? "Continuar a travessia em " + FOOL_JOURNEY[start.last].roman
            : "Caminhar com o Louco"}
        </Link>
      </header>

      <div className="trail" ref={containerRef}>
        {size.h > 0 && (
          <svg
            className="trail-svg"
            width={size.w}
            height={size.h}
            viewBox={`0 0 ${size.w} ${size.h}`}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="trailGold" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#e7cf92" stopOpacity="0.9" />
                <stop offset="1" stopColor="#b89344" stopOpacity="0.45" />
              </linearGradient>
              {/* Nas zonas de texto a linha fica quase invisível, para
                  não prejudicar a leitura. */}
              <mask id="trailMask">
                <rect x="0" y="0" width={size.w} height={size.h} fill="#ffffff" />
                {textRects.map((r, i) => (
                  <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} rx="16" fill="#000000" />
                ))}
              </mask>
            </defs>
            <path d={pathD} className="trail-ahead" mask="url(#trailMask)" />
            <m.path
              d={pathD}
              fill="none"
              stroke="url(#trailGold)"
              strokeWidth="2"
              strokeLinecap="round"
              mask="url(#trailMask)"
              initial={false}
              animate={{ pathLength: fractions[active] ?? 0 }}
              transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 42, damping: 15 }}
            />
          </svg>
        )}

        {!reduced && orb && (
          <m.div
            className="orb"
            aria-hidden="true"
            initial={false}
            animate={{ left: orb.x, top: orb.y }}
            transition={{ type: "spring", stiffness: 42, damping: 15 }}
          />
        )}

        {FOOL_JOURNEY.map((ch, i) => {
          const card = MAJORS[i];
          const isActive = i === active;
          return (
            <m.section
              key={ch.cardEn}
              className={"chapter" + (isActive ? " active" : "") + (i % 2 ? " right" : " left")}
              initial={reduced ? false : { opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: reduced ? 0 : 0.3 + Math.min(i, 3) * 0.12, ease: "easeOut" }}
            >
              <div
                className="chapter-node"
                data-index={i}
                ref={(el) => {
                  nodeRefs.current[i] = el;
                }}
              >
                <button
                  type="button"
                  className="chapter-card"
                  onClick={() => jump(i)}
                  aria-label={"Ir para o capítulo " + ch.title}
                >
                  <TurnCard card={card} width={240} turned={seen.includes(i)} animate={!start.seen.includes(i)} />
                </button>
              </div>
              <div
                className="chapter-text"
                ref={(el) => {
                  textRefs.current[i] = el;
                }}
              >
                <p className="eyebrow">{ch.roman} · {card.pt}</p>
                <h2>{ch.title}</h2>
                <ChapterBody
                  text={ch.text}
                  highlightChar={
                    speech.status !== "idle" && speech.trackIndex === i
                      ? speech.charIndex - (tracks[i].title.length + 2)
                      : -1
                  }
                />
                <aside
                  className={
                    "life-stage" +
                    (speech.status !== "idle" &&
                    speech.trackIndex === i &&
                    speech.charIndex - (tracks[i].title.length + 2) >= ch.text.length
                      ? " reading-now"
                      : "")
                  }
                >
                  <p className="life-stage-label">Na vida · {ch.lifeStage.label}</p>
                  <p>{ch.lifeStage.text}</p>
                </aside>
              </div>
            </m.section>
          );
        })}
      </div>

      <m.section
        className="journey-end"
        initial={reduced ? false : "hidden"}
        whileInView="shown"
        viewport={{ once: true, amount: 0.6 }}
        variants={{ hidden: { opacity: 0 }, shown: { opacity: 1 } }}
        onViewportEnter={() => setEnded(true)}
      >
        <div className={"end-figure" + (ended ? " drawn" : "")}>
          <EightMark />
        </div>
        <h2>E o Louco parte outra vez</h2>
        <p>O fim desta viagem toca no seu começo, como o sinal do infinito sobre o Mago e a Força.</p>
        <button type="button" className="gold-btn" onClick={() => jump(0)}>
          Voltar ao primeiro passo
        </button>
      </m.section>

      <div className="audio-bar" role="group" aria-label="Áudio da jornada">
        <button
          type="button"
          className="icon-btn"
          aria-label="Capítulo anterior"
          onClick={() => (speech.status === "idle" ? goTo(Math.max(0, active - 1), true) : speech.prev())}
        >
          <SkipBack size={19} />
        </button>
        <button
          type="button"
          className="icon-btn play-btn"
          aria-label={speech.status === "playing" ? "Pausa" : "Ouvir"}
          onClick={onPlayPause}
          disabled={!speech.supported}
        >
          {speech.status === "playing" ? <Pause size={22} /> : <Play size={22} />}
        </button>
        <button
          type="button"
          className="icon-btn"
          aria-label="Capítulo seguinte"
          onClick={() => (speech.status === "idle" ? goTo(Math.min(21, active + 1), true) : speech.next())}
        >
          <SkipForward size={19} />
        </button>
        <button type="button" className="audio-pos" aria-label="Abrir o mapa da jornada" onClick={() => setMapOpen(true)}>
          <Waypoints size={16} />
          {FOOL_JOURNEY[speech.status === "idle" ? active : speech.trackIndex]?.roman ?? "0"} de XXI
        </button>
        <button
          type="button"
          className="rate-btn"
          aria-label="Velocidade da voz"
          onClick={() => speech.setRate(RATES[(RATES.indexOf(speech.rate) + 1) % RATES.length])}
        >
          {speech.rate}x
        </button>
        <button
          type="button"
          className={"icon-btn" + (speech.autoAdvance ? " on" : "")}
          aria-pressed={speech.autoAdvance}
          aria-label="Avançar capítulos automaticamente"
          title="Auto-avanço"
          onClick={() => speech.setAutoAdvance(!speech.autoAdvance)}
        >
          <InfinityIcon size={19} />
        </button>
      </div>

      {mapOpen && (
        <JourneyMap
          seen={seen}
          active={active}
          onClose={() => setMapOpen(false)}
          onPick={(i) => {
            setMapOpen(false);
            // Depois de a folha fechar e devolver o foco.
            window.setTimeout(() => jump(i), 0);
          }}
        />
      )}

      {!speech.hasPtVoice && speech.supported && (
        <p className="voice-note">
          Este dispositivo não tem voz em português instalada: a leitura usa a voz por defeito.
        </p>
      )}
    </main>
  );
}

/* Texto do capítulo com destaque da frase a ser lida, quando o
   dispositivo suporta eventos de fronteira da síntese de voz. */
function ChapterBody({ text, highlightChar }: { text: string; highlightChar: number }) {
  const sentences = useMemo(() => {
    const parts = text.split(/(?<=\.)\s+/);
    let offset = 0;
    return parts.map((s) => {
      const start = offset;
      offset += s.length + 1;
      return { s, start, end: offset };
    });
  }, [text]);

  if (highlightChar < 0) return <p>{text}</p>;
  return (
    <p>
      {sentences.map(({ s, start, end }, i) => (
        <span key={i} className={highlightChar >= start && highlightChar < end ? "reading" : undefined}>
          {s}{" "}
        </span>
      ))}
    </p>
  );
}
