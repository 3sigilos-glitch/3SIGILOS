import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { NEWS } from "../data/news";
import { haptic } from "../lib/storage";
import { useSheet } from "../lib/useSheet";
import { NewsArt } from "./NewsArt";

export default function NewsDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(0);
  const last = page === NEWS.length - 1;

  // A app por trás fica fora do alcance do teclado e do leitor de ecrã.
  // Tem de vir antes do useSheet, que devolve o foco a quem abriu.
  useEffect(() => {
    const app = document.querySelector(".app");
    app?.setAttribute("inert", "");
    return () => app?.removeAttribute("inert");
  }, []);
  useSheet(onClose);
  useEffect(() => box.current?.focus({ preventScroll: true }), []);

  function goTo(i: number) {
    const t = track.current;
    if (!t || i < 0 || i >= NEWS.length) return;
    haptic(8);
    t.scrollTo({ left: i * t.clientWidth, behavior: reduced ? "auto" : "smooth" });
  }

  function open(to: string) {
    onClose();
    navigate(to);
  }

  return createPortal(
    <div className="news-backdrop" onClick={onClose}>
      <div
        ref={box}
        className="news"
        role="dialog"
        aria-modal="true"
        aria-labelledby="news-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") goTo(page + 1);
          if (e.key === "ArrowLeft") goTo(page - 1);
        }}
      >
        <div className="news-head">
          <h2 id="news-title">Novidades</h2>
          <button type="button" className="icon-btn" aria-label="Fechar as novidades" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <div
          ref={track}
          className="news-track"
          onScroll={(e) => {
            const t = e.currentTarget;
            setPage(Math.round(t.scrollLeft / t.clientWidth));
          }}
        >
          {NEWS.map((n, i) => (
            <section key={n.art} className="news-page" {...(i === page ? {} : { inert: "" })}>
              <NewsArt art={n.art} active={i === page} />
              <div className="news-text">
                <h3>{n.title}</h3>
                <p>{n.text}</p>
                <button type="button" className="news-link" onClick={() => open(n.to)}>
                  {n.action}
                </button>
              </div>
            </section>
          ))}
        </div>

        <div className="news-foot">
          <span className="news-dots" role="status" aria-label={`Novidade ${page + 1} de ${NEWS.length}`}>
            {NEWS.map((n, i) => (
              <i key={n.art} className={i === page ? "on" : undefined} />
            ))}
          </span>
          <button type="button" className="gold-btn" onClick={() => (last ? onClose() : goTo(page + 1))}>
            {last ? "Entrar na app" : "Seguinte"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
