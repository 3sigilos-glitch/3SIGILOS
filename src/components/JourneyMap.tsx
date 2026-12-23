import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { FOOL_JOURNEY } from "../data/fool-journey";
import { useSheet } from "../lib/useSheet";

/* A viagem desenha um oito deitado ao alto: o sinal do infinito que paira
   sobre o Mago e a Força. O Mundo (XXI) volta a tocar no Louco (0). */
const W = 340;
const H = 520;
const TURN = Math.PI * 2;

function at(t: number) {
  return { x: W / 2 + 138 * Math.sin(2 * t), y: H / 2 - 232 * Math.cos(t) };
}
const STOPS = FOOL_JOURNEY.map((_, i) => at((i / 22) * TURN));

function arc(from: number, to: number): string {
  const steps = Math.ceil((to - from) * 10);
  return Array.from({ length: steps + 1 }, (_, k) => {
    const p = at(((from + ((to - from) * k) / steps) / 22) * TURN);
    return (k ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1);
  }).join(" ");
}
const ARCS = FOOL_JOURNEY.map((_, i) => arc(i, i + 1));

export function EightMark() {
  return (
    <svg className="eight-mark" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      <path d={arc(0, 11) + arc(11, 22).replace("M", " L")} pathLength={1} />
    </svg>
  );
}

interface Props {
  seen: number[];
  active: number;
  onPick: (index: number) => void;
  onClose: () => void;
}

export function JourneyMap({ seen, active, onPick, onClose }: Props) {
  useSheet(onClose);
  const complete = seen.length === 22;
  return createPortal(
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet journey-map"
        role="dialog"
        aria-modal="true"
        aria-label="Mapa da jornada"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-head">
          <h2>Mapa da jornada</h2>
          <button type="button" className="icon-btn" aria-label="Fechar" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <p className="map-note">
          {complete
            ? "Percorreste os 22 arcanos. O Mundo devolve-te ao primeiro passo."
            : `${seen.length} de 22 arcanos visitados. Toca num número para lá ires.`}
        </p>
        <div className="map-figure">
          <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
            {ARCS.map((d, i) => (
              <path key={i} d={d} className={seen.includes(i) && seen.includes((i + 1) % 22) ? "lit" : undefined} />
            ))}
          </svg>
          {FOOL_JOURNEY.map((ch, i) => (
            <button
              key={ch.roman}
              type="button"
              className={"map-stop" + (seen.includes(i) ? " seen" : "") + (i === active ? " here" : "")}
              style={{ left: (STOPS[i].x / W) * 100 + "%", top: (STOPS[i].y / H) * 100 + "%" }}
              aria-current={i === active ? "step" : undefined}
              aria-label={`${ch.roman}. ${ch.title}${seen.includes(i) ? ", visitado" : ""}`}
              onClick={() => onPick(i)}
            >
              <span>{ch.roman}</span>
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}
