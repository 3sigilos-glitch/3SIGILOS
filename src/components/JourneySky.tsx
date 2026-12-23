/* O céu da Jornada acompanha os capítulos, do romper da aurora ao dia pleno
   do Mundo. A Estrela, a Lua e o Sol surgem nas suas próprias cartas.
   Só mudam opacidade e transform, para não pesar no telemóvel. */

const PHASES = ["aurora", "dia", "poente", "abismo", "estrela", "lua", "sol", "mundo"] as const;
type Phase = (typeof PHASES)[number];

export function phaseOf(chapter: number): Phase {
  if (chapter <= 3) return "aurora";
  if (chapter <= 7) return "dia";
  if (chapter <= 12) return "poente";
  if (chapter <= 16) return "abismo";
  if (chapter === 17) return "estrela";
  if (chapter === 18) return "lua";
  if (chapter <= 20) return "sol";
  return "mundo";
}

/* Posição do sol no ecrã, em percentagem: nasce à esquerda, põe-se à direita. */
function sunAt(chapter: number): { x: number; y: number; on: boolean } {
  if (chapter <= 12) {
    const t = chapter / 12;
    return { x: 12 + t * 76, y: 62 - Math.sin(Math.PI * (0.12 + t * 0.88)) * 44, on: true };
  }
  if (chapter < 19) return { x: 50, y: 120, on: false };
  return { x: 50, y: 40 - (chapter - 19) * 6, on: true };
}

const RAYS = Array.from({ length: 32 }, (_, i) => (i * 360) / 32);

/* Oito pontas, como as da carta da Estrela. */
const STAR = "M0 -10 L1.6 -3.9 L7.1 -7.1 L3.9 -1.6 L10 0 L3.9 1.6 L7.1 7.1 L1.6 3.9 L0 10 L-1.6 3.9 L-7.1 7.1 L-3.9 1.6 L-10 0 L-3.9 -1.6 L-7.1 -7.1 L-1.6 -3.9 Z";
/* Uma estrela grande e sete pequenas, tal como na gravura. */
const STARS = [
  [50, 24, 3.4], [22, 14, 1.3], [78, 13, 1.3], [15, 36, 1.2], [85, 37, 1.2],
  [30, 52, 1.1], [71, 54, 1.1], [50, 6, 1.2],
];

export function JourneySky({ chapter }: { chapter: number }) {
  const phase = phaseOf(chapter);
  const sun = sunAt(chapter);
  return (
    <div className={"sky sky-is-" + phase} aria-hidden="true">
      {PHASES.map((p) => (
        <div key={p} className={"sky-layer sky-" + p + (p === phase ? " on" : "")} />
      ))}
      <div className="stars stars-far" />
      <div className="stars stars-near" />
      <div
        className={"sky-body" + (sun.on ? " on" : "")}
        style={{ transform: `translate(${sun.x}vw, ${sun.y}dvh)` }}
      >
        <svg viewBox="-100 -100 200 200">
          <circle r="42" />
          <circle r="37" className="thin" />
          {RAYS.map((a, i) => (
            <line key={a} y1={-50} y2={i % 2 ? -68 : -92} transform={`rotate(${a})`} />
          ))}
        </svg>
      </div>
      <div className={"sky-moon" + (phase === "lua" ? " on" : "")}>
        <svg viewBox="-100 -100 200 200">
          <path d="M20 -70 A73 73 0 1 0 20 70 A56 56 0 1 1 20 -70 Z" />
          <path className="thin" d="M8 -64 A66 66 0 1 0 8 64" />
        </svg>
      </div>
      <div className={"sky-stars" + (phase === "estrela" ? " on" : "")}>
        {STARS.map(([x, y, s], i) => (
          <svg key={i} viewBox="-10 -10 20 20" style={{ left: x + "%", top: y + "%", width: s * 20 }}>
            <path d={STAR} />
          </svg>
        ))}
      </div>
      {chapter === 16 && <div className="sky-flash" />}
    </div>
  );
}
