import { m, useReducedMotion } from "framer-motion";
import { cardBySlug } from "../data";
import { CARD_H, SpreadPosition, layoutFor } from "../data/spreads";
import { CardImg } from "./CardImg";

interface Entry {
  slug: string;
  reversed: boolean;
}

interface Props {
  cards: (Entry | null)[];
  positions: SpreadPosition[];
  active?: number;
  onSelect: (index: number) => void;
  /* As cartas pousam uma a uma, pela ordem da tiragem. */
  deal?: boolean;
}

/* A mesa: cada carta no sítio que ocupa na tiragem física. */
export function SpreadTable({ cards, positions, active, onSelect, deal = false }: Props) {
  const reduced = useReducedMotion();
  const { w, h, slots } = layoutFor(positions.length);

  return (
    <div
      className="spread-table"
      style={{
        aspectRatio: `${w} / ${h}`,
        maxWidth: `min(100%, ${Math.round(w * 104)}px, calc(43dvh * ${(w / h).toFixed(4)}))`,
      }}
    >
      {positions.map((pos, i) => {
        const s = slots[i];
        const entry = cards[i];
        const card = entry ? cardBySlug(entry.slug) : undefined;
        const turn = (s.across ? 90 : 0) + (entry?.reversed ? 180 : 0);
        return (
          <m.button
            key={i}
            type="button"
            className={
              "table-slot" + (card ? " filled" : "") + (active === i ? " active" : "") + (s.across ? " across" : "")
            }
            style={{
              left: `${((s.x - 0.5) / w) * 100}%`,
              top: `${((s.y - CARD_H / 2) / h) * 100}%`,
              width: `${100 / w}%`,
              height: `${(CARD_H / h) * 100}%`,
              rotate: turn,
            }}
            initial={deal && !reduced ? { opacity: 0, scale: 1.25 } : false}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.32, delay: deal && !reduced ? 0.15 + i * 0.13 : 0, ease: "easeOut" }}
            onClick={() => onSelect(i)}
            aria-current={active === i ? "true" : undefined}
            aria-label={
              `${i + 1}. ${pos.name}: ` +
              (card ? card.pt + (entry!.reversed ? ", invertida" : "") : "por preencher")
            }
          >
            {card ? (
              <CardImg key={card.slug} card={card} width={240} eager />
            ) : (
              <span className="slot-num" style={{ rotate: `${-turn}deg` }}>
                {i + 1}
              </span>
            )}
          </m.button>
        );
      })}
    </div>
  );
}

/* Miniatura da disposição, para escolher a tiragem pela forma. */
export function SpreadGlyph({ count }: { count: number }) {
  const { w, h, slots } = layoutFor(count);
  return (
    <svg className="spread-glyph" viewBox={`-0.1 -0.1 ${w + 0.2} ${h + 0.2}`} aria-hidden="true">
      {slots.map((s, i) => (
        <rect
          key={i}
          x={s.x - 0.5}
          y={s.y - CARD_H / 2}
          width={1}
          height={CARD_H}
          rx={0.12}
          transform={s.across ? `rotate(90 ${s.x} ${s.y})` : undefined}
        />
      ))}
    </svg>
  );
}
