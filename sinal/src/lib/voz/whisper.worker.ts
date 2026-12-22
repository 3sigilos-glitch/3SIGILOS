/// <reference lib="webworker" />
/* Whisper a correr no proprio dispositivo (transformers.js). O audio nunca
   sai do telemovel ou do PC: so o modelo e descarregado, uma vez, e fica em
   cache do browser. Corre num worker para nao bloquear a interface. */
import { pipeline, env } from "@huggingface/transformers";

// Troca por "onnx-community/whisper-small" para mais qualidade em PT
// (maior descarga e mais lento) ou "onnx-community/whisper-tiny" para menos.
const MODELO = "onnx-community/whisper-base";

env.allowLocalModels = false;

type Pedido =
  | { tipo: "carregar" }
  | { tipo: "transcrever"; id: number; audio: Float32Array };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let transcritor: Promise<any> | null = null;

function responder(msg: unknown) {
  (self as unknown as Worker).postMessage(msg);
}

async function criar(device: "webgpu" | "wasm") {
  return pipeline("automatic-speech-recognition", MODELO, {
    device,
    dtype:
      device === "webgpu"
        ? { encoder_model: "fp32", decoder_model_merged: "q4" }
        : "q8",
    progress_callback: (p: { status: string; progress?: number }) => {
      if (p.status === "progress" && typeof p.progress === "number") {
        responder({ tipo: "progresso", pct: Math.round(p.progress) });
      }
    },
  });
}

function obter() {
  if (!transcritor) {
    transcritor = (async () => {
      const temGpu = typeof navigator !== "undefined" && "gpu" in navigator;
      if (temGpu) {
        try {
          return await criar("webgpu");
        } catch {
          // cai para WASM
        }
      }
      return criar("wasm");
    })();
    transcritor.catch(() => {
      transcritor = null; // permitir nova tentativa
    });
  }
  return transcritor;
}

self.onmessage = async (e: MessageEvent<Pedido>) => {
  const m = e.data;
  try {
    if (m.tipo === "carregar") {
      await obter();
      responder({ tipo: "pronto" });
    } else if (m.tipo === "transcrever") {
      const t = await obter();
      responder({ tipo: "pronto" });
      const r = await t(m.audio, {
        language: "portuguese",
        task: "transcribe",
        chunk_length_s: 30,
        stride_length_s: 5,
      });
      const texto = Array.isArray(r) ? r.map((x) => x.text).join(" ") : r.text;
      responder({ tipo: "texto", id: m.id, texto: String(texto ?? "").trim() });
    }
  } catch (err) {
    responder({
      tipo: "erro",
      id: m.tipo === "transcrever" ? m.id : undefined,
      mensagem: err instanceof Error ? err.message : String(err),
    });
  }
};
