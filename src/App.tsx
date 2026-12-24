import { Suspense, lazy, useEffect, useLayoutEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from "framer-motion";
import { Analytics } from "@vercel/analytics/react";
import { PrefsProvider, usePrefs } from "./lib/prefs";
import { Header } from "./components/Header";
import { BottomNav } from "./components/BottomNav";
import { News } from "./components/News";
import { Splash } from "./components/Splash";
import { Home } from "./screens/Home";
import { Cards } from "./screens/Cards";
import { CardDetail } from "./screens/CardDetail";

const Journey = lazy(() => import("./screens/Journey").then((mod) => ({ default: mod.Journey })));
const Crossing = lazy(() => import("./screens/Crossing").then((mod) => ({ default: mod.Crossing })));
const Guide = lazy(() => import("./screens/Guide").then((mod) => ({ default: mod.Guide })));
const Study = lazy(() => import("./screens/Study").then((mod) => ({ default: mod.Study })));
const Guess = lazy(() => import("./screens/Guess").then((mod) => ({ default: mod.Guess })));
const Admin = lazy(() => import("./screens/Admin").then((mod) => ({ default: mod.Admin })));
const Readings = lazy(() => import("./screens/Readings").then((mod) => ({ default: mod.Readings })));
const NewReading = lazy(() => import("./screens/NewReading").then((mod) => ({ default: mod.NewReading })));
const ReadingView = lazy(() => import("./screens/ReadingView").then((mod) => ({ default: mod.ReadingView })));

/* As funcionalidades reservadas só existem para quem tem o código. */
function Reserved({ children }: { children: React.ReactNode }) {
  const { reserved } = usePrefs();
  if (!reserved) return <Navigate to="/" replace />;
  return <>{children}</>;
}

/* Redirecciona links antigos no formato #/carta/x para as rotas novas. */
function LegacyHashRedirect() {
  const navigate = useNavigate();
  useEffect(() => {
    const h = window.location.hash;
    if (h.startsWith("#/")) {
      const path = h.slice(1);
      window.history.replaceState(null, "", window.location.pathname);
      navigate(path === "/guia" ? "/guia" : path, { replace: true });
    }
  }, [navigate]);
  return null;
}

/* Ecrãs com barra própria (voltar, acções): o cabeçalho da app ficava por
   cima dela ao rolar, por isso aqui dá-lhe o lugar. */
function hasOwnBar(path: string): boolean {
  return /^\/(carta\/|estudo|adivinha|admin|jornada\/|leituras\/)/.test(path);
}

/* Avisa quando o ecrã novo entra mesmo, já depois de o anterior sair. */
function Shown({ path, onShown }: { path: string; onShown: (path: string) => void }) {
  const [mine] = useState(path);
  useLayoutEffect(() => onShown(mine), [mine, onShown]);
  return null;
}

/* Cada ecrã abre no topo. A lista de cartas repõe a sua própria posição. */
function StartAtTop({ path }: { path: string }) {
  useLayoutEffect(() => {
    if (path !== "/cartas") window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

function Screens({ onShown }: { onShown: (path: string) => void }) {
  const location = useLocation();
  const reduced = useReducedMotion();
  const isDetail = location.pathname.startsWith("/carta/");

  return (
    <AnimatePresence mode="wait" initial={false}>
      <m.div
        // Os detalhes partilham a mesma chave para o swipe entre cartas
        // animar por conta própria, sem crossfade de página no meio.
        key={isDetail ? "detail" : location.pathname}
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={reduced ? undefined : { opacity: 0 }}
        transition={{ duration: 0.18, ease: "easeInOut" }}
      >
        <StartAtTop path={location.pathname} />
        <Shown path={location.pathname} onShown={onShown} />
        <Suspense fallback={null}>
          <Routes location={location}>
            <Route path="/" element={<Home />} />
            <Route path="/cartas" element={<Cards />} />
            <Route path="/carta/:slug" element={<CardDetail />} />
            <Route path="/jornada" element={<Journey />} />
            <Route path="/jornada/travessia" element={<Crossing />} />
            <Route path="/guia" element={<Guide />} />
            <Route path="/estudo" element={<Study />} />
            <Route path="/adivinha" element={<Guess />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/leituras" element={<Reserved><Readings /></Reserved>} />
            <Route path="/leituras/nova/:spreadId" element={<Reserved><NewReading /></Reserved>} />
            <Route path="/leituras/:id" element={<Reserved><ReadingView /></Reserved>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </m.div>
    </AnimatePresence>
  );
}

export default function App() {
  const [shown, setShown] = useState(() => window.location.pathname);
  return (
    <LazyMotion features={domAnimation} strict>
      <PrefsProvider>
        <div className="app">
          <Splash />
          <LegacyHashRedirect />
          {!hasOwnBar(shown) && <Header />}
          <Screens onShown={setShown} />
          <BottomNav />
        </div>
        <News />
        {/* Web Analytics do Vercel: anónimo, sem cookies nem dados pessoais. */}
        <Analytics />
      </PrefsProvider>
    </LazyMotion>
  );
}
