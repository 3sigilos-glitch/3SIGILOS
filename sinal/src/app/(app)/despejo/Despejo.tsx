"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { guardarLocal, sincronizarFila, contarLocal } from "@/lib/offline/fila";
import { contarPorTriar } from "./acoes";
import ModoTriagem from "./ModoTriagem";
import { suportaWhisper, useWhisper } from "@/lib/voz/useWhisper";

type Modo = "parado" | "a_ouvir" | "a_transcrever" | "guardado";

export default function Despejo({ contagemInicial }: { contagemInicial: number }) {
  const params = useSearchParams();
  const [modo, setModo] = useState<Modo>("parado");
  const [interim, setInterim] = useState("");
  const [contagem, setContagem] = useState(contagemInicial);
  const [triagem, setTriagem] = useState(false);
  const [tecladoAberto, setTecladoAberto] = useState(false);
  const [textoTeclado, setTextoTeclado] = useState("");
  const [suportaVoz, setSuportaVoz] = useState(true);
  // Whisper local quando o browser deixa; Web Speech como alternativa.
  const [usaWhisper, setUsaWhisper] = useState(false);
  const [detetado, setDetetado] = useState(false);
  const whisper = useWhisper();

  const recRef = useRef<SpeechRecognition | null>(null);
  const finalRef = useRef("");
  const guardarAoTerminarRef = useRef(false);

  const guardarCaptura = useCallback(async (texto: string, origem: "voz" | "teclado") => {
    const limpo = texto.trim();
    if (!limpo) return;
    const captura = {
      id: crypto.randomUUID(),
      texto: limpo,
      origem,
      criado_em: new Date().toISOString(),
    };
    // Escrita local imediata. Nunca bloquear a interface a espera da rede.
    await guardarLocal(captura);
    setContagem((n) => n + 1);
    setModo("guardado");
    // Sincronizar em segundo plano.
    sincronizarFila().catch(() => {});
    setTimeout(() => setModo("parado"), 1500);
  }, []);

  // Suporte a voz e sincronizacao ao abrir e ao voltar a rede.
  useEffect(() => {
    const C = window.SpeechRecognition || window.webkitSpeechRecognition;
    const w = suportaWhisper();
    setUsaWhisper(w);
    setSuportaVoz(w || !!C);
    setDetetado(true);
    if (w) whisper.preparar();

    async function refrescarContagem() {
      try {
        const [servidor, local] = await Promise.all([contarPorTriar(), contarLocal()]);
        setContagem(servidor + local);
      } catch {
        // manter contagem actual
      }
    }
    sincronizarFila().then(refrescarContagem).catch(() => {});

    const aoVoltarRede = () => sincronizarFila().then(refrescarContagem).catch(() => {});
    window.addEventListener("online", aoVoltarRede);
    return () => window.removeEventListener("online", aoVoltarRede);
  }, []);

  const iniciarGravacao = useCallback(async () => {
    if (usaWhisper) {
      guardarAoTerminarRef.current = true;
      setInterim("");
      const ok = await whisper.iniciar();
      if (ok && !guardarAoTerminarRef.current) {
        // largou antes de o microfone abrir: descartar
        await whisper.parar();
        setModo("parado");
      } else if (ok) setModo("a_ouvir");
      else {
        guardarAoTerminarRef.current = false;
        setTecladoAberto(true);
      }
      return;
    }
    const C = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!C) {
      setTecladoAberto(true);
      return;
    }
    const rec = new C();
    rec.lang = "pt-PT";
    rec.continuous = true;
    rec.interimResults = true;
    finalRef.current = "";
    setInterim("");
    guardarAoTerminarRef.current = true;

    rec.onresult = (e: SpeechRecognitionEvent) => {
      let interina = "";
      for (let k = e.resultIndex; k < e.results.length; k++) {
        const r = e.results[k];
        if (r.isFinal) finalRef.current += r[0].transcript;
        else interina += r[0].transcript;
      }
      setInterim(interina);
    };
    rec.onend = () => {
      if (guardarAoTerminarRef.current) {
        guardarAoTerminarRef.current = false;
        const texto = (finalRef.current || interim).trim();
        setInterim("");
        if (texto) guardarCaptura(texto, "voz");
        else setModo("parado");
      }
    };
    rec.onerror = () => {
      // Ignora, o onend trata do fecho.
    };

    try {
      rec.start();
      recRef.current = rec;
      setModo("a_ouvir");
    } catch {
      setModo("parado");
    }
  }, [guardarCaptura, interim, usaWhisper, whisper]);

  const pararGravacao = useCallback(async () => {
    if (usaWhisper) {
      if (!guardarAoTerminarRef.current) return;
      guardarAoTerminarRef.current = false;
      setModo("a_transcrever");
      const texto = await whisper.parar();
      if (texto) guardarCaptura(texto, "voz");
      else {
        setModo("parado");
        setTecladoAberto(true);
      }
      return;
    }
    const rec = recRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // ja parado
      }
    }
  }, [usaWhisper, whisper, guardarCaptura]);

  // Atalho ?gravar=1: tenta arrancar a gravacao sem toque adicional.
  useEffect(() => {
    if (detetado && params.get("gravar") === "1" && suportaVoz) {
      // Alguns browsers exigem gesto. Se falhar, fica no estado parado.
      iniciarGravacao();
    }
    // so uma vez
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detetado]);

  const emGravacao = modo === "a_ouvir";

  return (
    <main className="min-h-[calc(100dvh-6rem)] flex flex-col px-5 pt-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Despejo</h1>
        <p className="text-sm text-[var(--color-tinta-fraca)] leading-relaxed">
          Tira da cabeça e larga aqui. Não decides nada agora, nem
          categorias nem prazos: isso é noutro dia.
        </p>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center gap-8">
        <button
          onPointerDown={(e) => {
            e.preventDefault();
            if (modo === "a_transcrever") return;
            if (suportaVoz) iniciarGravacao();
            else setTecladoAberto(true);
          }}
          onPointerUp={() => {
            if (emGravacao) pararGravacao();
          }}
          onPointerLeave={() => {
            if (emGravacao) pararGravacao();
          }}
          aria-label={suportaVoz ? "Premir e manter para gravar" : "Escrever captura"}
          className="rounded-full flex items-center justify-center touch-none"
          style={{
            width: "min(70vw, 16rem)",
            height: "min(70vw, 16rem)",
            border: `3px solid ${emGravacao ? "var(--color-ac-despejo)" : "var(--color-traco)"}`,
            backgroundColor: emGravacao
              ? "color-mix(in srgb, var(--color-ac-despejo) 18%, transparent)"
              : "var(--color-placa)",
            transition: "background-color .15s, border-color .15s",
          }}
        >
          <span
            className="text-lg"
            style={{ color: emGravacao ? "var(--color-ac-despejo)" : "var(--color-tinta-fraca)" }}
          >
            {modo === "guardado"
              ? "Guardado"
              : modo === "a_transcrever"
                ? "A transcrever"
                : emGravacao
                  ? "A ouvir"
                  : "Manter para falar"}
          </span>
        </button>

        <div className="min-h-8 text-center text-[var(--color-tinta-fraca)] px-6">
          {interim ||
            (whisper.modeloPct !== null && usaWhisper
              ? `A preparar a voz no teu aparelho (${whisper.modeloPct}%), so da primeira vez.`
              : whisper.erro)}
        </div>

        {/* Botao a serio, nao um link discreto. Escrever nao e a opcao
            de recurso: pode ser a preferida de quem nao gosta de falar,
            e e tambem o caminho de quem usa um teclado de ditado, que
            escreve por si no campo de texto. */}
        <button
          onClick={() => setTecladoAberto((a) => !a)}
          aria-expanded={tecladoAberto}
          className="min-h-14 px-6 rounded-[var(--radius-cartao)] border flex items-center gap-3 text-lg"
          style={{
            borderColor: tecladoAberto
              ? "var(--color-ac-despejo)"
              : "var(--color-traco)",
            color: "var(--color-tinta)",
            backgroundColor: tecladoAberto
              ? "color-mix(in srgb, var(--color-ac-despejo) 12%, transparent)"
              : "var(--color-placa)",
          }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
            <rect
              x="2.5"
              y="6"
              width="19"
              height="12"
              rx="2.5"
              stroke="var(--color-ac-despejo)"
              strokeWidth="1.8"
            />
            <line x1="7" y1="14.5" x2="17" y2="14.5" stroke="var(--color-ac-despejo)" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="7" cy="10" r="1" fill="var(--color-ac-despejo)" />
            <circle cx="12" cy="10" r="1" fill="var(--color-ac-despejo)" />
            <circle cx="17" cy="10" r="1" fill="var(--color-ac-despejo)" />
          </svg>
          {tecladoAberto ? "Fechar teclado" : "Escrever"}
        </button>

        {tecladoAberto && (
          <div className="w-full max-w-sm flex flex-col gap-3">
            <textarea
              value={textoTeclado}
              onChange={(e) => setTextoTeclado(e.target.value)}
              rows={3}
              autoFocus
              placeholder="Escreve, ou dita pelo teclado."
              className="w-full rounded-[var(--radius-cartao)] bg-[var(--color-placa)] border border-[var(--color-traco)] p-3 text-lg text-[var(--color-tinta)] outline-none"
            />
            <button
              onClick={async () => {
                await guardarCaptura(textoTeclado, "teclado");
                setTextoTeclado("");
                setTecladoAberto(false);
              }}
              className="min-h-14 rounded-[var(--radius-cartao)] text-lg"
              style={{ backgroundColor: "var(--color-ac-despejo)", color: "var(--color-breu)" }}
            >
              Guardar
            </button>
          </div>
        )}
      </div>

      <button
        onClick={() => setTriagem(true)}
        className="py-4 flex flex-col items-center gap-0.5"
      >
        <span className="mono text-base text-[var(--color-tinta-fraca)]">
          {contagem} por triar
        </span>
        <span className="text-xs text-[var(--color-tinta-fraca)]">
          toca para decidir uma de cada vez
        </span>
      </button>

      {triagem && (
        <ModoTriagem
          aoFechar={async () => {
            setTriagem(false);
            try {
              const [servidor, local] = await Promise.all([contarPorTriar(), contarLocal()]);
              setContagem(servidor + local);
            } catch {
              // manter
            }
          }}
        />
      )}
    </main>
  );
}
