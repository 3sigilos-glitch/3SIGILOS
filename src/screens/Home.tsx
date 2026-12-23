import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { m, useReducedMotion } from "framer-motion";
import { GraduationCap, HelpCircle, ImageDown, Loader2, Sparkles, X } from "lucide-react";
import { cardBySlug, metaEyebrow, suitHex } from "../data";
import { usePrefs } from "../lib/prefs";
import {
  dailyCard,
  dailyHistory,
  dayMessage,
  localDateKey,
  markTurned,
  recordDaily,
  wasTurned,
} from "../lib/dailyCard";
import { shareDailyImage } from "../lib/shareCard";
import { haptic, load, save } from "../lib/storage";
import { CardBack } from "../components/CardBack";
import { CardImg } from "../components/CardImg";

const TIP_KEY = "ts-tip-inicio-v1";

function dayLabel(dateKey: string): string {
  return new Date(dateKey + "T12:00:00").toLocaleDateString("pt-PT", { day: "numeric", month: "short" });
}

export function Home() {
  const { reversed } = usePrefs();
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const [sharing, setSharing] = useState(false);
  const [showTip, setShowTip] = useState(() => !load(TIP_KEY, false));

  function dismissTip() {
    haptic(8);
    setShowTip(false);
    save(TIP_KEY, true);
  }

  // Se a app ficar aberta de um dia para o outro, a carta muda ao voltar.
  const [today, setToday] = useState(() => localDateKey());
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") setToday(localDateKey());
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);

  const daily = dailyCard(reversed, new Date(today + "T12:00:00"));
  const message = dayMessage(daily.card);
  const [turnedDay, setTurnedDay] = useState(() => (wasTurned(today) ? today : ""));
  const turned = turnedDay === today;
  const [justTurned, setJustTurned] = useState(false);
  const past = dailyHistory().filter((h) => h.dateKey !== today).slice(0, 14);

  function onCard() {
    if (turned) {
      navigate("/carta/" + daily.card.slug);
      return;
    }
    haptic(18);
    markTurned(today);
    recordDaily(daily);
    setJustTurned(true);
    setTurnedDay(today);
  }

  async function onShareImage() {
    haptic(10);
    setSharing(true);
    try {
      await shareDailyImage(daily.card, message, daily.reversed);
    } finally {
      setSharing(false);
    }
  }

  const dateLabel = new Date(today + "T12:00:00").toLocaleDateString("pt-PT", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <main className="home">
      {showTip && (
        <m.aside
          className="welcome-tip"
          initial={reduced ? false : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
        >
          <Sparkles size={17} className="tip-icon" />
          <div className="tip-text">
            <strong>Bem-vindo ao Tarot by 3SIGILOS.</strong> Tens aqui as 78 cartas explicadas em
            português e uma carta nova por dia. Toca em qualquer carta para a estudares. As Leituras
            interpretam a tiragem que fazes com o teu próprio baralho: a app não baralha por ti.
          </div>
          <button type="button" className="tip-close" onClick={dismissTip} aria-label="Fechar a dica">
            <X size={16} />
          </button>
        </m.aside>
      )}
      <p className="home-date">{dateLabel}</p>
      <h1 className="home-heading">Carta do dia</h1>

      <section className="daily">
        <button
          type="button"
          className="daily-figure"
          onClick={onCard}
          aria-label={turned ? "Abrir a ficha de " + daily.card.pt : "Virar a carta do dia"}
        >
          <span className={"turn-card" + (turned ? " turned" : "") + (justTurned ? " just" : "")}>
            <span className="turn-face turn-back">
              <CardBack />
            </span>
            <span className="turn-face turn-front" aria-hidden={!turned}>
              <span className={daily.reversed ? "flip-rev" : undefined}>
                <CardImg key={daily.card.slug} card={daily.card} width={640} eager />
              </span>
            </span>
          </span>
        </button>
        {!turned ? (
          <p className="daily-invite">Toca na carta para a virar</p>
        ) : (
        <div className={"daily-reveal" + (justTurned ? " just" : "")}>
        <p className="eyebrow" style={{ color: suitHex(daily.card.cat) }}>
          {metaEyebrow(daily.card)}
          {daily.reversed ? " · invertida" : ""}
        </p>
        <h2 className="daily-name">{daily.card.pt}</h2>
        <p className="card-en">{daily.card.en}</p>
        <div className="day-divider" aria-hidden="true">
          ✦
        </div>
        <p className="daily-msg">{message}</p>
        {daily.reversed && (
          <p className="daily-rev-note">Saiu invertida: lê também o sentido invertido na ficha.</p>
        )}

        <div className="daily-actions">
          <Link to={"/carta/" + daily.card.slug} className="gold-btn">
            Abrir a ficha
          </Link>
          <button type="button" className="ghost-btn" onClick={onShareImage} disabled={sharing}>
            {sharing ? <Loader2 size={16} className="spin" /> : <ImageDown size={16} />}
            Partilhar imagem
          </button>
        </div>
        </div>
        )}
      </section>

      {past.length > 0 && (
        <section className="past-days">
          <h2>Dias anteriores</h2>
          <ul>
            {past.map((h) => {
              const c = cardBySlug(h.slug);
              if (!c) return null;
              return (
                <li key={h.dateKey}>
                  <Link
                    to={"/carta/" + c.slug}
                    aria-label={c.pt + (h.reversed ? ", invertida" : "") + ", " + dayLabel(h.dateKey)}
                  >
                    <span className={h.reversed ? "flip-rev" : undefined}>
                      <CardImg card={c} width={240} />
                    </span>
                    <small>{dayLabel(h.dateKey)}</small>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <nav className="home-shortcuts" aria-label="Atalhos">
        <Link to="/estudo" className="shortcut">
          <GraduationCap size={20} />
          <span>
            <strong>Modo estudo</strong>
            <small>Vê a carta e recorda o significado</small>
          </span>
        </Link>
        <Link to="/adivinha" className="shortcut">
          <HelpCircle size={20} />
          <span>
            <strong>Adivinha a carta</strong>
            <small>Lê o significado e descobre que carta é</small>
          </span>
        </Link>
      </nav>
    </main>
  );
}
