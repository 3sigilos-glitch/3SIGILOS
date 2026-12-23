import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, RotateCcw, X } from "lucide-react";
import { Card, cardBySlug } from "../data";
import { positionsFor, spreadById } from "../data/spreads";
import { readPatterns, yesNoFor } from "../lib/patterns";
import { Reading, newReadingId, saveReading } from "../lib/readings";
import { haptic, load, save } from "../lib/storage";
import { CardPicker } from "../components/CardPicker";
import { SpreadTable } from "../components/SpreadTable";

interface Draft {
  framingId?: string;
  question: string;
  slots: (Slot | null)[];
}

const draftKey = (spreadId: string) => "ts-draft-" + spreadId;

interface Slot {
  slug: string;
  reversed: boolean;
}

export function NewReading() {
  const { spreadId = "" } = useParams();
  const navigate = useNavigate();
  const spread = spreadById(spreadId);

  // O rascunho sobrevive a sair do ecrã a meio da tiragem.
  const [draft] = useState<Draft | null>(() => {
    const d = load<Draft | null>(draftKey(spreadId), null);
    const n = spread ? positionsFor(spread, d?.framingId).length : 0;
    return d && Array.isArray(d.slots) && d.slots.length === n ? d : null;
  });
  const [framingId, setFramingId] = useState(draft?.framingId ?? spread?.framings?.[0]?.id);
  const [question, setQuestion] = useState(draft?.question ?? "");
  const [slots, setSlots] = useState<(Slot | null)[]>(
    () => draft?.slots ?? (spread ? new Array(positionsFor(spread, framingId).length).fill(null) : [])
  );
  const [active, setActive] = useState(() => Math.max(0, slots.findIndex((s) => !s)));
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    if (!spread) return;
    if (question || slots.some(Boolean)) save(draftKey(spreadId), { framingId, question, slots });
    else localStorage.removeItem(draftKey(spreadId));
  }, [spread, spreadId, framingId, question, slots]);

  const positions = useMemo(
    () => (spread ? positionsFor(spread, framingId) : []),
    [spread, framingId]
  );

  if (!spread) {
    return (
      <main className="readings">
        <p className="empty">Esquema não encontrado.</p>
      </main>
    );
  }

  const usedSlugs = slots.filter(Boolean).map((s) => s!.slug);
  const complete = slots.length === positions.length && slots.every(Boolean);

  const missing = slots.filter((x) => !x).length;

  function update(index: number, value: Slot | null) {
    setSlots((s) => s.map((x, i) => (i === index ? value : x)));
  }

  function assign(card: Card, reversed: boolean) {
    haptic(10);
    const next = slots.map((x, i) => (i === active ? { slug: card.slug, reversed } : x));
    setSlots(next);
    setPicking(false);
    // Segue para a próxima posição vazia, a contar da actual.
    const order = next.map((_, k) => (active + 1 + k) % next.length);
    const empty = order.find((i) => !next[i]);
    if (empty !== undefined) setActive(empty);
  }

  function select(index: number) {
    haptic(8);
    // Tocar numa posição vazia já escolhida abre logo o baralho.
    if (index === active && !slots[index]) setPicking(true);
    else setActive(index);
  }

  function finish() {
    const drawn = slots.map((s) => ({ card: cardBySlug(s!.slug)!, reversed: s!.reversed }));
    const reading: Reading = {
      id: newReadingId(),
      createdAt: Date.now(),
      spreadId: spread!.id,
      framingId,
      question: question.trim(),
      cards: slots.map((s) => ({ slug: s!.slug, reversed: s!.reversed })),
      patterns: readPatterns(drawn),
      yesNo: spread!.yesNo ? yesNoFor(drawn[0]) : undefined,
      notes: "",
    };
    saveReading(reading);
    localStorage.removeItem(draftKey(spreadId));
    haptic(16);
    navigate("/leituras/" + reading.id, { replace: true });
  }

  const pos = positions[active];
  const slot = slots[active];
  const card = slot ? cardBySlug(slot.slug) : undefined;

  return (
    <main className="readings new-reading">
      <div className="detail-bar">
        <button type="button" className="icon-btn" onClick={() => navigate(-1)} aria-label="Voltar">
          <ChevronLeft size={24} />
        </button>
        <span className="detail-pos">{spread.name}</span>
        <span className="detail-bar-spacer" />
      </div>

      <div className="new-reading-body">
        {spread.framings && (
          <div className="framing-row" role="tablist" aria-label="Enquadramento">
            {spread.framings.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={framingId === f.id}
                className={"guide-tab" + (framingId === f.id ? " active" : "")}
                onClick={() => setFramingId(f.id)}
              >
                {f.name}
              </button>
            ))}
          </div>
        )}

        <textarea
          className="diary question-field"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={
            spread.yesNo
              ? "A tua pergunta fechada (opcional)…"
              : "A tua pergunta ou intenção (opcional)…"
          }
          rows={2}
          aria-label="Pergunta ou intenção"
        />

        <SpreadTable cards={slots} positions={positions} active={active} onSelect={select} />

        <section className="table-panel" aria-live="polite">
          <button
            type="button"
            className="icon-btn"
            aria-label="Posição anterior"
            disabled={active === 0}
            onClick={() => setActive(active - 1)}
          >
            <ChevronLeft size={20} />
          </button>
          <div className="table-panel-main">
            <h2>
              {positions.length > 1 && active + 1 + ". "}
              {pos.name}
            </h2>
            <p>{pos.about}</p>
            {card ? (
              <>
                <p className="table-panel-card">
                  {card.pt}
                  {slot!.reversed ? ", invertida" : ""}
                </p>
                <div className="table-panel-actions">
                  <button
                    type="button"
                    className={"chip" + (slot!.reversed ? " active" : "")}
                    aria-pressed={slot!.reversed}
                    onClick={() => {
                      haptic(8);
                      update(active, { ...slot!, reversed: !slot!.reversed });
                    }}
                  >
                    <RotateCcw size={14} /> Invertida
                  </button>
                  <button type="button" className="chip" onClick={() => update(active, null)}>
                    <X size={14} /> Tirar
                  </button>
                </div>
              </>
            ) : (
              <button type="button" className="ghost-btn" onClick={() => setPicking(true)}>
                Escolher a carta que saiu
              </button>
            )}
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Posição seguinte"
            disabled={active === positions.length - 1}
            onClick={() => setActive(active + 1)}
          >
            <ChevronRight size={20} />
          </button>
        </section>

        <button type="button" className="gold-btn finish-btn" disabled={!complete} onClick={finish}>
          {complete ? "Concluir leitura" : missing === 1 ? "Falta 1 carta" : `Faltam ${missing} cartas`}
        </button>
      </div>

      {picking && (
        <CardPicker
          title={pos.name}
          usedSlugs={usedSlugs}
          askReversed
          onPick={assign}
          onClose={() => setPicking(false)}
        />
      )}
    </main>
  );
}
