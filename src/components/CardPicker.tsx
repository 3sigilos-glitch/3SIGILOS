import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Search, X } from "lucide-react";
import { Card, badgeText, filterCards, norm, searchName, suitHex } from "../data";
import { useSheet } from "../lib/useSheet";
import { CardImg } from "./CardImg";

interface Props {
  title: string;
  usedSlugs: string[];
  onPick: (card: Card, reversed: boolean) => void;
  onClose: () => void;
  /* Mostra o interruptor "Saiu invertida". */
  askReversed?: boolean;
  /* No jogo, procurar por tema entregava a resposta: só nome e naipe. */
  namesOnly?: boolean;
}

/* Folha de escolha de carta, com a pesquisa da app. As cartas já usadas
   na leitura aparecem indisponíveis para não haver repetições. */
export function CardPicker({ title, usedSlugs, onPick, onClose, askReversed, namesOnly }: Props) {
  const [query, setQuery] = useState("");
  const [reversed, setReversed] = useState(false);
  useSheet(onClose);
  const results = useMemo(() => {
    if (!namesOnly) return filterCards("all", "all", query);
    const q = norm(query.trim());
    return filterCards("all", "all", "").filter((c) => searchName(c).includes(q));
  }, [query, namesOnly]);

  return createPortal(
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet picker-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={"Escolher carta para " + title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" aria-label="Fechar" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        <div className="search">
          <Search size={18} className="search-icon" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={namesOnly ? "Procurar pelo nome da carta…" : "Procurar carta, naipe, tema…"}
            aria-label="Procurar carta"
            autoFocus
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
          />
        </div>
        {askReversed && (
          <button
            type="button"
            className={"rev-toggle" + (reversed ? " on" : "")}
            aria-pressed={reversed}
            onClick={() => setReversed((v) => !v)}
          >
            <span className="rev-lbl">Saiu invertida</span>
            <span className="switch" aria-hidden="true" />
          </button>
        )}
        {results.length === 0 && (
          <p className="picker-empty">Nenhuma carta com esse nome. Experimenta só uma parte, como "copas" ou "torre".</p>
        )}
        <ul className="picker-list">
          {results.map((c) => {
            const used = usedSlugs.includes(c.slug);
            return (
              <li key={c.slug}>
                <button
                  type="button"
                  className={"picker-row" + (used ? " used" : "")}
                  disabled={used}
                  onClick={() => onPick(c, reversed)}
                >
                  <span className="picker-thumb">
                    <CardImg card={c} width={96} />
                  </span>
                  <span className="picker-names">
                    <strong>{c.pt}</strong>
                    <small>{c.en}</small>
                  </span>
                  <span className="picker-badge" style={{ color: suitHex(c.cat) }}>
                    {used ? "já usada" : badgeText(c)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>,
    document.body
  );
}
