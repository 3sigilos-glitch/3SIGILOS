"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/* Gravar com MediaRecorder e transcrever com Whisper local (worker).
   Estados: parado -> a_gravar -> a_transcrever -> parado. */

export type EstadoWhisper = "parado" | "a_gravar" | "a_transcrever";

const TAXA = 16000; // Whisper espera 16 kHz mono

export function suportaWhisper(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof MediaRecorder !== "undefined" &&
    !!navigator.mediaDevices?.getUserMedia &&
    typeof Worker !== "undefined"
  );
}

async function descodificar(blob: Blob): Promise<Float32Array> {
  const buf = await blob.arrayBuffer();
  const ctx = new AudioContext({ sampleRate: TAXA });
  try {
    const audio = await ctx.decodeAudioData(buf);
    return audio.getChannelData(0).slice();
  } finally {
    ctx.close().catch(() => {});
  }
}

export function useWhisper() {
  const [estado, setEstado] = useState<EstadoWhisper>("parado");
  const [modeloPct, setModeloPct] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const gravadorRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const pedacosRef = useRef<Blob[]>([]);
  const idRef = useRef(0);
  const resolverRef = useRef<((t: string) => void) | null>(null);
  const rejeitarRef = useRef<((e: Error) => void) | null>(null);

  const obterWorker = useCallback(() => {
    if (workerRef.current) return workerRef.current;
    const w = new Worker(new URL("./whisper.worker.ts", import.meta.url), {
      type: "module",
    });
    w.onmessage = (e: MessageEvent) => {
      const m = e.data;
      if (m.tipo === "progresso") setModeloPct(m.pct);
      else if (m.tipo === "pronto") setModeloPct(null);
      else if (m.tipo === "texto") resolverRef.current?.(m.texto);
      else if (m.tipo === "erro") rejeitarRef.current?.(new Error(m.mensagem));
    };
    workerRef.current = w;
    return w;
  }, []);

  // Descarregar o modelo em segundo plano assim que o ecra abre.
  const preparar = useCallback(() => {
    if (!suportaWhisper()) return;
    obterWorker().postMessage({ tipo: "carregar" });
  }, [obterWorker]);

  useEffect(
    () => () => {
      workerRef.current?.terminate();
      streamRef.current?.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  const iniciar = useCallback(async (): Promise<boolean> => {
    setErro(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;
      pedacosRef.current = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => {
        if (e.data.size) pedacosRef.current.push(e.data);
      };
      rec.start();
      gravadorRef.current = rec;
      setEstado("a_gravar");
      return true;
    } catch {
      setErro("Sem acesso ao microfone.");
      setEstado("parado");
      return false;
    }
  }, []);

  // Para a gravacao e devolve o texto ("" se nada se percebeu).
  const parar = useCallback((): Promise<string> => {
    const rec = gravadorRef.current;
    if (!rec || rec.state === "inactive") {
      setEstado("parado");
      return Promise.resolve("");
    }
    return new Promise<string>((resolve) => {
      rec.onstop = async () => {
        streamRef.current?.getTracks().forEach((t) => t.stop());
        const blob = new Blob(pedacosRef.current, { type: rec.mimeType });
        if (blob.size < 2000) {
          setEstado("parado");
          resolve("");
          return;
        }
        setEstado("a_transcrever");
        try {
          const audio = await descodificar(blob);
          const id = ++idRef.current;
          const w = obterWorker();
          const texto = await new Promise<string>((res, rej) => {
            resolverRef.current = res;
            rejeitarRef.current = rej;
            w.postMessage({ tipo: "transcrever", id, audio }, [audio.buffer]);
          });
          setEstado("parado");
          resolve(texto);
        } catch (err) {
          setErro(err instanceof Error ? err.message : "Falhou a transcrever.");
          setEstado("parado");
          resolve("");
        }
      };
      rec.stop();
    });
  }, [obterWorker]);

  return { estado, modeloPct, erro, preparar, iniciar, parar };
}
