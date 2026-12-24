import { FRAG, VERT } from "./shaders";
import { SCENES, type Scene, type Shot } from "./scenes";

const W = 800;
const H = 1200;
const EDGE = 11; // a moldura a tinta fica fora do plano
const base = import.meta.env.BASE_URL + "gravuras/";

interface Card {
  plate: WebGLTexture;
  map: WebGLTexture;
  film: WebGLTexture | null;
  video: HTMLVideoElement | null;
  url: string;
  rolled: boolean; // já há pelo menos um fotograma na textura
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const OUT = 0.6;
const PRINT = 1.9;
const WAKE = 0.9; // a gravura impressa dá lugar ao filme

export interface Options {
  still: boolean; // movimento reduzido: a gravura fica parada
  onArrive: () => void;
}

export class LivingEngraving {
  private gl: WebGL2RenderingContext;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private cards = new Map<number, Promise<Card>>();
  private ready = new Map<number, Card>();
  private raf = 0;
  private last = 0;
  private visible = 400;
  private cam = { x: W / 2, y: H / 2, z: 1 };
  private shot: Shot = [W / 2, H / 2, 1];
  private now = -1; // capítulo impresso
  private next = -1;
  private phase: "idle" | "leave" | "print" = "idle";
  private t0 = 0; // início da fase
  private live = 0; // início da vida do capítulo
  private mix = 0; // gravura (0) ou filme (1)
  private dead = false;

  static supported() {
    try {
      return !!document.createElement("canvas").getContext("webgl2");
    } catch {
      return false;
    }
  }

  constructor(private canvas: HTMLCanvasElement, private opt: Options) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "low-power" });
    if (!gl) throw new Error("sem webgl2");
    this.gl = gl;
    this.setup();
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onRestored);
    this.raf = requestAnimationFrame(this.frame);
  }

  private onLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.raf);
  };
  private onRestored = () => {
    for (const c of this.ready.values()) this.drop(c);
    this.cards.clear();
    this.ready.clear();
    this.setup();
    if (this.now >= 0) void this.load(this.now);
    this.raf = requestAnimationFrame(this.frame);
  };

  private setup() {
    const gl = this.gl;
    const prog = gl.createProgram()!;
    for (const [type, src] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, FRAG],
    ] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const q = gl.getAttribLocation(prog, "q");
    gl.enableVertexAttribArray(q);
    gl.vertexAttribPointer(q, 2, gl.FLOAT, false, 0, 0);
    for (const n of "uRect uCam uView uMid uTex uMap uFilm uMode uT uInk uMix uFlash uBoil uWind uFlow uLight uSpin".split(" "))
      this.u[n] = gl.getUniformLocation(prog, n);
    gl.uniform1i(this.u.uTex, 0);
    gl.uniform1i(this.u.uMap, 1);
    gl.uniform1i(this.u.uFilm, 2);
  }

  private texture(img: HTMLImageElement | null, mip: boolean) {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    if (img) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }

  load(i: number): Promise<Card> {
    const had = this.cards.get(i);
    if (had) return had;
    const dir = base + String(i).padStart(2, "0") + "/";
    const image = async (n: string) => {
      const img = new Image();
      img.src = dir + n;
      await img.decode();
      return img;
    };
    const p = (async () => {
      const film = !!SCENES[i].film;
      const [plate, map] = await Promise.all([image("chapa.webp"), film ? null : image("mapa.webp").catch(() => null)]);
      const card: Card = {
        plate: this.texture(plate, true),
        map: this.texture(map, false),
        film: null,
        video: null,
        url: "",
        rolled: false,
      };
      if (this.dead) return card;
      this.ready.set(i, card);
      this.trim(i);
      if (film && !this.opt.still) void this.roll(card, dir + "filme.mp4");
      return card;
    })();
    p.catch(() => this.cards.delete(i));
    this.cards.set(i, p);
    return p;
  }

  /** O filme chega depois da gravura; sem rede, fica a gravura. */
  private async roll(card: Card, src: string) {
    try {
      const res = await fetch(src);
      if (!res.ok) return;
      const blob = await res.blob();
      if (this.dead || ![...this.ready.values()].includes(card)) return;
      const v = document.createElement("video");
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.preload = "auto";
      card.url = URL.createObjectURL(blob);
      v.src = card.url;
      card.film = this.texture(null, false);
      card.video = v;
    } catch {
      /* fica a gravura */
    }
  }

  private drop(c: Card) {
    for (const t of [c.plate, c.map, c.film]) if (t) this.gl.deleteTexture(t);
    if (c.video) {
      c.video.pause();
      c.video.removeAttribute("src");
      c.video.load();
      URL.revokeObjectURL(c.url);
    }
  }

  /** Guarda só a carta atual e as vizinhas. */
  private trim(newest: number) {
    const keep = new Set([newest, this.now, this.next, this.next + 1, this.now + 1]);
    for (const [i, c] of this.ready) {
      if (keep.has(i)) continue;
      this.drop(c);
      this.ready.delete(i);
      this.cards.delete(i);
    }
  }

  private time = () => performance.now() / 1000;

  /** Passa à carta `i`: a tinta recolhe-se e a nova gravura imprime-se. */
  async go(i: number) {
    if (i === this.next) return;
    if (i === this.now && this.next < 0) {
      this.opt.onArrive();
      return;
    }
    this.next = i;
    if (this.phase !== "leave") {
      this.phase = "leave";
      this.t0 = this.time();
    }
    try {
      await this.load(i);
    } catch {
      if (this.next === i) this.opt.onArrive(); // sem rede: o texto continua
    }
  }

  look(chapter: number, k: number) {
    const shots = SCENES[chapter].shots;
    this.shot = k <= 0 ? shots[0] : shots[1 + ((k - 1) % (shots.length - 1))];
    // Se o telemóvel recusou o arranque automático, o toque desbloqueia-o.
    const v = this.ready.get(this.now)?.video;
    if (v?.paused && this.phase === "idle") v.play().catch(() => {});
  }

  setVisible(px: number) {
    this.visible = Math.max(120, px);
  }

  destroy() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
    for (const c of this.ready.values()) this.drop(c);
  }

  private frame = () => {
    if (this.dead) return;
    this.raf = requestAnimationFrame(this.frame);
    const t = this.time();
    const dt = t - this.last;
    if (dt < 1 / 31) return; // o desenho anda a 12, a câmara a 30
    this.last = t;
    this.draw(t, Math.min(dt, 0.1));
  };

  private draw(t: number, dt: number) {
    const gl = this.gl;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.round(this.canvas.clientWidth * dpr);
    const ch = Math.round(this.canvas.clientHeight * dpr);
    if (!cw || !ch) return;
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }
    gl.viewport(0, 0, cw, ch);
    gl.uniform2f(this.u.uView, cw, ch);
    const vis = Math.min(this.visible * dpr, ch);
    gl.uniform2f(this.u.uMid, cw / 2, vis / 2);
    const still = this.opt.still;
    gl.uniform1f(this.u.uT, still ? 0 : (Math.floor(t * 12) / 12) % 1000);

    this.quad(1, [-600, -600, 2000, 2400], [W / 2, H / 2, Math.max(cw / W, vis / H)]);
    const age = t - this.t0;

    if (this.phase === "leave") {
      const u = this.now < 0 || still ? 0 : 1 - age / OUT;
      if (u > 0) this.scene(this.now, u * 0.98, t, cw, vis, dt);
      if (age >= (this.now < 0 || still ? 0 : OUT) && this.ready.has(this.next)) {
        this.ready.get(this.now)?.video?.pause();
        this.now = this.next;
        this.next = -1;
        this.phase = "print";
        this.t0 = t;
        this.live = t + (still ? 0 : PRINT * 0.8);
        this.mix = 0;
        this.cam = this.aim(SCENES[this.now].shots[0], cw, vis, t);
        this.cam.z *= 1.07;
        this.opt.onArrive();
      }
    } else {
      if (this.now < 0) return;
      const u = this.phase === "idle" || still ? 1 : age / PRINT;
      if (u >= 1) this.phase = "idle";
      this.scene(this.now, Math.min(u, 1), t, cw, vis, dt);
    }
  }

  private aim([x, y, zoom]: Shot, cw: number, vis: number, t: number) {
    const fit = Math.max(cw / (W - EDGE * 2), vis / (H - EDGE * 2));
    const z = fit * zoom * (1 + (this.opt.still ? 0 : 0.012 * Math.sin(t * 0.31)));
    const hw = cw / 2 / z;
    const hh = vis / 2 / z;
    const drift = this.opt.still ? 0 : 1;
    return {
      x: clamp(x + drift * 12 * Math.sin(t * 0.23), EDGE + hw, W - EDGE - hw),
      y: clamp(y + drift * 16 * Math.sin(t * 0.17 + 1), EDGE + hh, H - EDGE - hh),
      z,
    };
  }

  private quad(mode: number, r: number[], cam: number[]) {
    const gl = this.gl;
    gl.uniform1i(this.u.uMode, mode);
    gl.uniform4fv(this.u.uRect, r);
    gl.uniform3fv(this.u.uCam, cam);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  private bind(unit: number, t: WebGLTexture | null) {
    this.gl.activeTexture(this.gl.TEXTURE0 + unit);
    this.gl.bindTexture(this.gl.TEXTURE_2D, t);
  }

  /** Leva o fotograma atual para a textura e devolve quanto dele se vê. */
  private project(c: Card, dt: number) {
    const v = c.video;
    if (!v || !c.film || this.phase === "print") return 0;
    if (this.phase === "idle" && v.paused && v.readyState >= 2 && !c.rolled) {
      c.rolled = true;
      v.play().catch(() => (c.rolled = false));
    }
    this.bind(2, c.film);
    if (v.readyState >= 2 && (!v.paused || this.mix > 0)) {
      this.gl.texImage2D(this.gl.TEXTURE_2D, 0, this.gl.RGBA, this.gl.RGBA, this.gl.UNSIGNED_BYTE, v);
      if (this.phase === "idle") this.mix = Math.min(1, this.mix + dt / WAKE);
    }
    return this.mix * this.mix * (3 - 2 * this.mix);
  }

  private scene(i: number, ink: number, t: number, cw: number, vis: number, dt: number) {
    const c = this.ready.get(i);
    if (!c) return;
    const gl = this.gl;
    const s: Scene = SCENES[i];
    const goal = this.aim(this.shot, cw, vis, t);
    const k = this.opt.still ? 1 : 1 - Math.exp(-dt * 1.5);
    this.cam.x += (goal.x - this.cam.x) * k;
    this.cam.y += (goal.y - this.cam.y) * k;
    this.cam.z += (goal.z - this.cam.z) * k;
    // Com a folha a crescer, a gravura nunca descobre a margem.
    const fit = Math.max(cw / (W - EDGE * 2), vis / (H - EDGE * 2));
    const z = Math.max(this.cam.z, fit);
    const cam = [
      clamp(this.cam.x, EDGE + cw / 2 / z, W - EDGE - cw / 2 / z),
      clamp(this.cam.y, EDGE + vis / 2 / z, H - EDGE - vis / 2 / z),
      z,
    ];
    const still = this.opt.still;
    const mix = this.project(c, dt);
    const age = Math.max(0, t - this.live);
    gl.uniform1f(this.u.uInk, ink);
    gl.uniform1f(this.u.uMix, mix);
    gl.uniform1f(this.u.uBoil, still ? 0 : 1 - mix);
    gl.uniform1f(this.u.uFlash, s.flash && !still && this.phase !== "leave" ? 0.55 * Math.sin(Math.PI * clamp(age / 0.5, 0, 1)) : 0);
    gl.uniform3fv(this.u.uWind, still ? [0, 0, 0] : s.wind ?? [0, 0, 0]);
    gl.uniform4fv(this.u.uFlow, still ? [0, 0, 0, 0] : s.flow ?? [0, 0, 0, 0]);
    gl.uniform4fv(this.u.uLight, still ? [0, 0, 0, 0] : s.light ?? [0, 0, 0, 0]);
    const [wx, wy, wr, wv] = s.wheel ?? [0, 0, 0, 0];
    // A roda ganha balanço devagar.
    gl.uniform4fv(this.u.uSpin, [wx, wy, wr, still ? 0 : 2 * Math.PI * wv * (age - 2 * (1 - Math.exp(-age / 2)))]);
    this.bind(1, c.map);
    this.bind(0, c.plate);
    this.quad(0, [0, 0, W, H], cam);
  }
}
