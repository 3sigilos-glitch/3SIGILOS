import { SuitGlyph } from "./SuitGlyph";
import { Sigil } from "./Sigil";

const RAYS = Array.from({ length: 56 }, (_, i) => (i * 360) / 56);

/* Verso do baralho 3SIGILOS: raios gravados em redor da runa e os quatro
   naipes nos cantos. Desenhado em SVG, por isso existe sempre offline. */
export function CardBack() {
  return (
    <div className="card-back" aria-hidden="true">
      <svg viewBox="0 0 200 350" preserveAspectRatio="none">
        <rect x="7" y="7" width="186" height="336" rx="5" />
        <rect x="12" y="12" width="176" height="326" rx="3" className="thin" />
        <g transform="translate(100 175)">
          {RAYS.map((a, i) => (
            <line
              key={a}
              y1={-52}
              y2={i % 2 ? -72 : -84}
              transform={`rotate(${a})`}
              className={i % 2 ? "thin" : undefined}
            />
          ))}
          <circle r="47" />
          <circle r="43" className="thin" />
        </g>
        <path className="thin" d="M100 24 L112 48 L100 72 L88 48 Z M100 278 L112 302 L100 326 L88 302 Z" />
        <path className="thin" d="M48 48 H88 M112 48 H152 M48 302 H88 M112 302 H152" />
      </svg>
      <span className="back-sigil">
        <Sigil size={200} />
      </span>
      <span className="back-suit tl"><SuitGlyph cat="wands" /></span>
      <span className="back-suit tr"><SuitGlyph cat="cups" /></span>
      <span className="back-suit bl"><SuitGlyph cat="swords" /></span>
      <span className="back-suit br"><SuitGlyph cat="pentacles" /></span>
    </div>
  );
}
