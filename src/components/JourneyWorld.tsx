import { ReactNode, memo } from "react";

/* O mundo que o Louco atravessa: um cenário por arcano, com os símbolos
   da própria gravura, sobre um chão contínuo. Origem de cada cenário:
   centro, ao nível do chão; para cima é negativo. */

export const STEP = 400; // largura de cada capítulo
const FOOL_X = 110; // onde o Louco pára, dentro do capítulo
const SCENE_X = 262;
const TOTAL = STEP * 22;
const GROUND = 170;

const infinity = (y: number, s = 1) => (
  <path
    className="line"
    transform={`translate(0 ${y}) scale(${s})`}
    d="M0 0 C6 -9 20 -9 20 0 C20 9 6 9 0 0 C-6 -9 -20 -9 -20 0 C-20 9 -6 9 0 0 Z"
  />
);
const pillar = (x: number, h: number, w = 16) => (
  <g transform={`translate(${x} 0)`}>
    <rect x={-w / 2} y={-h} width={w} height={h} />
    <rect x={-w / 2 - 4} y={-h - 6} width={w + 8} height={6} />
    <rect x={-w / 2 - 4} y={-6} width={w + 8} height={6} />
  </g>
);
const watchtower = (x: number, h: number) => (
  <g transform={`translate(${x} 0)`}>
    <path d={`M-13 0 V${-h} H-17 V${-h - 10} H-9 V${-h - 5} H-4 V${-h - 10} H4 V${-h - 5} H9 V${-h - 10} H17 V${-h} H13 V0 Z`} />
    <rect className="lit" x={-2.5} y={-h + 14} width={5} height={10} />
  </g>
);
const sunflower = (x: number, y: number) => (
  <g transform={`translate(${x} ${y})`}>
    <path className="line" d={`M0 0 V${-y - 34}`} />
    {Array.from({ length: 12 }, (_, i) => (
      <ellipse key={i} className="lit" cx={0} cy={-9} rx={2.2} ry={4.6} transform={`rotate(${i * 30})`} />
    ))}
    <circle r={5.5} />
  </g>
);
const star8 = (x: number, y: number, s: number) => (
  <path
    className="lit"
    transform={`translate(${x} ${y}) scale(${s})`}
    d="M0 -10 L1.6 -3.9 L7.1 -7.1 L3.9 -1.6 L10 0 L3.9 1.6 L7.1 7.1 L1.6 3.9 L0 10 L-1.6 3.9 L-7.1 7.1 L-3.9 1.6 L-10 0 L-3.9 -1.6 L-7.1 -7.1 L-1.6 -3.9 Z"
  />
);

const SCENES: ReactNode[] = [
  // 0 O Louco: a rosa branca, do outro lado do abismo
  <g>
    <path className="line" d="M34 0 C30 -18 40 -30 34 -48 M35 -20 C44 -24 50 -22 54 -28 M34 -30 C26 -32 22 -30 17 -38" />
    <path className="lit" d="M34 -46 C22 -48 20 -62 30 -64 C32 -72 44 -70 44 -62 C52 -58 46 -46 34 -46 Z" />
    <path className="line" d="M29 -57 C33 -62 40 -60 38 -54 C36 -51 32 -52 33 -56" />
  </g>,
  // I O Mago: a mesa com os quatro naipes
  <g>
    <path d="M-62 -44 H62 V-36 H-62 Z M-54 -36 H-46 V0 H-54 Z M46 -36 H54 V0 H46 Z" />
    <path className="line" d="M-46 -48 L-26 -66 M-46 -48 l3 -6 M-37 -56 l1 -7" />
    <path className="lit" d="M-14 -68 H6 C6 -58 0 -55 -4 -55 C-8 -55 -14 -58 -14 -68 Z M-5 -55 H-3 V-47 H-5 Z M-10 -47 H2 V-45 H-10 Z" />
    <circle className="line" cx="25" cy="-55" r="9" />
    <path className="line" d="M25 -63 L30 -48 L17 -57.5 H33 L20 -48 Z M46 -45 V-74 M41 -52 H51" />
    {infinity(-100, 1.1)}
  </g>,
  // II A Sacerdotisa: colunas, véu de romãs e o crescente
  <g>
    <path d="M-40 -92 C-20 -80 20 -80 40 -92 V-4 H-40 Z" className="veil" />
    {[[-20, -62], [0, -52], [20, -62], [-20, -34], [0, -24], [20, -34]].map(([x, y], i) => (
      <path key={i} className="lit" d={`M${x} ${y} m-4 0 a4 4.6 0 1 0 8 0 a4 4.6 0 1 0 -8 0 M${x - 2} ${y - 6} h4`} />
    ))}
    {pillar(-48, 100, 18)}
    {pillar(48, 100, 18)}
    <path className="lit" d="M-14 -4 A15 15 0 0 0 14 -4 A18 18 0 0 1 -14 -4 Z" />
  </g>,
  // III A Imperatriz: o trigo, o bosque e a coroa de estrelas
  <g>
    <path d="M22 0 V-30 C2 -32 0 -56 18 -62 C14 -84 44 -92 52 -76 C74 -78 80 -52 64 -44 C62 -32 44 -28 34 -32 V0 Z" />
    {Array.from({ length: 11 }, (_, i) => {
      const x = -74 + i * 9;
      const h = 34 + ((i * 7) % 5) * 3;
      return (
        <g key={i} transform={`translate(${x} 0) rotate(${(i % 3) * 3 - 3})`}>
          <path className="line" d={`M0 0 V${-h}`} />
          <path className="lit" d={`M0 ${-h - 12} C4 ${-h - 7} 4 ${-h} 0 ${-h + 4} C-4 ${-h} -4 ${-h - 7} 0 ${-h - 12} Z`} />
        </g>
      );
    })}
    {[-60, -45, -28, -11, 4].map((x, i) => (
      <g key={x}>{star8(x, -86 - Math.sin((i / 4) * Math.PI) * 14, 0.42)}</g>
    ))}
  </g>,
  // IV O Imperador: o trono de pedra com cabeças de carneiro
  <g>
    <path d="M-84 0 L-50 -66 L-34 -42 L-6 -96 L26 -44 L44 -68 L84 0 Z" className="veil" />
    <path d="M-34 0 V-84 H34 V0 Z M-44 0 V-36 H-34 M34 -36 H44 V0" />
    <path className="line" d="M-34 -84 c-10 -8 -16 4 -8 7 c5 2 7 -4 3 -5 M34 -84 c10 -8 16 4 8 7 c-5 2 -7 -4 -3 -5 M-22 -70 H22 V-30 H-22 Z M0 -62 V-42 M-7 -56 H7" />
    <path d="M-28 -30 H28 V-22 H-28 Z" />
  </g>,
  // V O Hierofante: o templo, a cruz tripla e as chaves
  <g>
    {pillar(-56, 74)}
    {pillar(56, 74)}
    <path d="M-72 -80 L0 -114 L72 -80 Z" />
    <path className="line" d="M0 -30 V-84 M-7 -76 H7 M-10 -68 H10 M-13 -60 H13" />
    <path className="lit" d="M-22 -4 L16 -30 l2 3 L-20 -1 Z M22 -4 L-16 -30 l-2 3 L20 -1 Z" />
    <circle className="line" cx="21" cy="-32" r="5.5" />
    <circle className="line" cx="-21" cy="-32" r="5.5" />
  </g>,
  // VI Os Enamorados: as duas árvores e o anjo
  <g>
    <path d="M-20 0 L0 -44 L20 0 Z" className="veil" />
    <path d="M-60 0 V-26 C-82 -30 -80 -62 -58 -64 C-36 -62 -34 -30 -54 -26 V0 Z M54 0 V-26 C34 -30 36 -62 58 -64 C80 -62 82 -30 60 -26 V0 Z" />
    {[[-68, -46], [-56, -54], [-50, -40], [-62, -36]].map(([x, y]) => (
      <circle key={x} className="lit" cx={x} cy={y} r="3" />
    ))}
    <path className="line" d="M57 -4 C64 -10 50 -16 57 -22 C64 -30 52 -36 58 -44 C62 -50 56 -52 53 -49" />
    <path className="line" d="M0 -82 C-14 -104 -42 -106 -52 -92 C-40 -92 -34 -86 -30 -80 C-20 -82 -10 -78 0 -72 C10 -78 20 -82 30 -80 C34 -86 40 -92 52 -92 C42 -106 14 -104 0 -82 Z" />
    <circle className="lit" cx="0" cy="-92" r="7" />
  </g>,
  // VII O Carro: o dossel estrelado e as duas esfinges
  <g>
    <path d="M-30 -14 V-46 H34 V-14 Z M-32 -96 C-10 -106 14 -106 36 -96 V-86 H-32 Z" />
    <path className="line" d="M-28 -86 V-46 M32 -86 V-46" />
    {[-20, 2, 24].map((x) => (
      <g key={x}>{star8(x, -92, 0.34)}</g>
    ))}
    <circle cx="-20" cy="-13" r="13" />
    <circle cx="26" cy="-13" r="13" />
    <path className="line" d="M-20 -26 V0 M-33 -13 H-7 M26 -26 V0 M13 -13 H39 M-10 -30 H14" />
    <path d="M-82 0 C-84 -14 -76 -20 -68 -20 L-66 -34 H-54 L-52 -16 L-48 0 Z" />
    <path className="lit" d="M46 0 L50 -16 L52 -34 H64 L66 -20 C74 -20 82 -14 80 0 Z" />
  </g>,
  // VIII A Força: o leão sereno
  <g>
    <path d="M-62 0 C-66 -30 -40 -40 -10 -38 L20 -40 C24 0 30 0 44 0 Z" />
    <path className="line" d="M-60 -10 C-84 -8 -82 -36 -72 -40" />
    <circle className="lit" cx="-72" cy="-42" r="4" />
    <path d="M22 -66 C44 -78 66 -60 62 -40 C64 -20 38 -8 24 -18 C8 -24 6 -54 22 -66 Z" />
    <path d="M32 -56 C48 -60 58 -48 60 -38 L56 -28 C46 -22 32 -26 32 -38 Z" className="veil" />
    <path className="line" d="M44 -46 h5 M60 -38 L54 -36 M54 -30 C50 -28 46 -30 46 -32 M22 -58 C16 -48 18 -34 26 -26" />
    {infinity(-96, 1.1)}
  </g>,
  // IX O Eremita: o cume e a lanterna
  <g>
    <path d="M-86 0 L-52 -34 L-38 -30 L-8 -78 L6 -70 L26 -40 L46 -46 L86 0 Z" />
    <path className="veil" d="M-24 -52 L-8 -78 L6 -70 L12 -60 L2 -56 L-6 -62 L-12 -50 Z" />
    <path className="line" d="M8 -70 V-112 M8 -110 H20 M20 -110 V-104" />
    <path className="line" d="M13 -104 H27 L29 -86 H11 Z" />
    {star8(20, -95, 0.65)}
  </g>,
  // X A Roda da Fortuna
  <g>
    <g className="spin-slow">
      <circle cx="0" cy="-60" r="50" />
      <circle className="line" cx="0" cy="-60" r="34" />
      <circle className="line" cx="0" cy="-60" r="16" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} className="line" d="M0 -76 V-94" transform={`rotate(${i * 45} 0 -60)`} />
      ))}
      {Array.from({ length: 4 }, (_, i) => (
        <circle key={i} className="lit" cx="0" cy="-102" r="3.4" transform={`rotate(${i * 90} 0 -60)`} />
      ))}
    </g>
    <path d="M-34 0 L-6 -16 H6 L34 0 Z" />
  </g>,
  // XI A Justiça: a balança e a espada
  <g>
    {pillar(-64, 92)}
    {pillar(64, 92)}
    <path className="line" d="M0 0 V-94 M-36 -80 H36 M-36 -80 L-48 -44 M-36 -80 L-24 -44 M36 -80 L24 -44 M36 -80 L48 -44" />
    <path className="lit" d="M-50 -44 H-22 C-24 -34 -48 -34 -50 -44 Z M22 -44 H50 C48 -34 24 -34 22 -44 Z" />
    <path d="M-3 -100 L0 -114 L3 -100 V-26 H-3 Z M-13 -26 H13 V-20 H-13 Z M-2.5 -20 H2.5 V-6 H-2.5 Z" />
  </g>,
  // XII O Enforcado: a árvore viva em T
  <g>
    <path d="M-52 -112 H52 V-104 H-52 Z M-38 -104 H-31 V0 H-38 Z M31 -104 H38 V0 H31 Z" />
    <path className="lit" d="M-46 -112 c-2 -8 6 -8 5 0 Z M-16 -112 c-2 -8 6 -8 5 0 Z M18 -112 c-2 -8 6 -8 5 0 Z M42 -112 c-2 -8 6 -8 5 0 Z" />
    <path className="line" d="M0 -104 V-92 L0 -66 M0 -84 L13 -76 L0 -70" />
    <path d="M-8 -66 H8 L6 -40 H-6 Z" />
    <path className="line" d="M-7 -44 L-15 -56 L-5 -60 M7 -44 L15 -56 L5 -60" />
    <circle className="lit" cx="0" cy="-32" r="6.5" />
    <circle className="line" cx="0" cy="-31" r="12.5" />
  </g>,
  // XIII A Morte: o sol entre as duas torres e o estandarte
  <g>
    <path className="lit" d="M20 0 A24 24 0 0 1 68 0 Z" />
    {Array.from({ length: 7 }, (_, i) => (
      <path key={i} className="line" d="M44 -29 V-40" transform={`rotate(${-78 + i * 26} 44 0)`} />
    ))}
    {watchtower(10, 52)}
    {watchtower(78, 52)}
    <path className="line" d="M-60 0 V-112" />
    <path d="M-60 -110 H-14 V-66 L-24 -72 L-36 -66 L-48 -72 L-60 -66 Z" />
    <g transform="translate(-37 -90)">
      {Array.from({ length: 5 }, (_, i) => (
        <circle key={i} className="lit" cx="0" cy="-7.5" r="4.8" transform={`rotate(${i * 72})`} />
      ))}
      <circle r="3.4" />
    </g>
  </g>,
  // XIV A Temperança: a água entre as duas taças
  <g>
    <path className="veil" d="M-84 0 C-60 -12 50 -12 84 0 Z" />
    <path className="line" d="M-60 -3 H-30 M-8 -5 H26 M40 -2 H62" />
    <path className="lit" d="M18 -98 l22 10 c-4 12 -14 12 -20 6 Z M-44 -44 H-20 C-20 -32 -26 -28 -32 -28 C-38 -28 -44 -32 -44 -44 Z M-33.5 -28 h3 v10 h-3 Z M-39 -18 h14 v3 h-14 Z" />
    <path className="line" d="M20 -92 C0 -88 -30 -76 -32 -44 M22 -88 C4 -82 -24 -70 -28 -44" />
    <path className="line" d="M56 -4 C52 -24 60 -34 56 -52 M60 -4 C64 -20 70 -28 68 -40" />
    <path className="lit" d="M56 -50 c-9 -4 -6 -14 0 -16 c6 2 9 12 0 16 Z M68 -38 c-7 -3 -5 -11 0 -13 c5 2 7 10 0 13 Z" />
  </g>,
  // XV O Diabo: o pedestal e as correntes soltas
  <g>
    <path d="M-34 0 V-44 H34 V0 Z M-40 -50 H40 V-44 H-40 Z" />
    <path className="line" d="M-24 -78 C-40 -84 -44 -100 -36 -110 C-34 -98 -26 -92 -16 -90 M24 -78 C40 -84 44 -100 36 -110 C34 -98 26 -92 16 -90" />
    <path className="line" d="M0 -54 L13 -92 L-20 -69 H20 L-13 -92 Z" />
    <circle className="line" cx="0" cy="-28" r="6" />
    <path className="line dashed" d="M-5 -26 C-30 -8 -48 -16 -62 -4 M5 -26 C30 -8 48 -16 62 -4" />
    <circle className="line" cx="-68" cy="-6" r="7" />
    <circle className="line" cx="68" cy="-6" r="7" />
  </g>,
  // XVI A Torre
  <g>
    <path d="M-50 0 L-30 -20 L-16 -14 L20 -18 L46 0 Z" />
    <path d="M-20 -14 L-16 -90 H18 L22 -14 Z M-21 -98 H-13 V-93 H-7 V-98 H8 V-93 H14 V-98 H23 V-90 H-21 Z" />
    <path className="lit" d="M-6 -74 h8 v12 h-8 Z M-6 -46 h8 v12 h-8 Z" />
    <path className="lit" d="M24 -100 L48 -120 L42 -108 L58 -114 L30 -92 L36 -102 Z" />
    <path d="M-44 -98 l4 -12 l6 8 l6 -10 l3 12 l8 -4 l-6 12 l-18 2 Z" transform="rotate(-24 -34 -98)" />
    <path className="lit" d="M-30 -62 c-6 -4 0 -9 1 -13 c5 5 6 10 -1 13 Z M36 -54 c-6 -4 0 -9 1 -13 c5 5 6 10 -1 13 Z M-42 -36 c-5 -3 0 -8 1 -11 c4 4 5 8 -1 11 Z M46 -28 c-5 -3 0 -8 1 -11 c4 4 5 8 -1 11 Z" />
  </g>,
  // XVII A Estrela: a fonte, o jarro e a ave na árvore
  <g>
    <path className="veil" d="M-80 0 C-60 -12 10 -12 34 0 Z" />
    <path className="line" d="M-62 -3 H-34 M-20 -4 H8" />
    <path className="lit" d="M-34 -62 L-16 -54 C-18 -42 -30 -38 -38 -46 C-42 -52 -40 -58 -34 -62 Z" />
    <path className="line" d="M-38 -50 C-50 -42 -48 -20 -48 -6 M-36 -46 C-44 -38 -42 -20 -42 -6" />
    <path d="M52 0 L54 -44 L58 0 Z M54 -40 C34 -44 34 -66 54 -70 C76 -66 76 -44 54 -40 Z" />
    <path className="lit" d="M46 -72 C50 -84 60 -84 64 -78 L72 -76 L64 -74 C62 -68 54 -68 46 -72 Z" />
  </g>,
  // XVIII A Lua: as torres, o caminho, o cão e o lobo
  <g>
    {watchtower(-68, 78)}
    {watchtower(68, 78)}
    <path className="lit" d="M-10 0 C6 -10 -12 -18 0 -30 C8 -38 -2 -44 2 -52 L4 -52 C4 -44 14 -38 8 -28 C2 -18 24 -10 16 0 Z" />
    <path d="M-44 0 V-16 L-46 -28 L-38 -42 L-36 -36 L-30 -38 L-34 -28 L-26 -12 V0 Z M44 0 V-16 L46 -28 L38 -44 L35 -37 L28 -39 L33 -28 L26 -12 V0 Z" />
  </g>,
  // XIX O Sol: o muro e os girassóis
  <g>
    {sunflower(-56, -62)}
    {sunflower(-19, -72)}
    {sunflower(19, -64)}
    {sunflower(56, -74)}
    <path d="M-82 0 V-36 H82 V0 Z M-86 -42 H86 V-36 H-86 Z" />
    <path className="line" d="M-82 -18 H82 M-50 -36 V-18 M-10 -36 V-18 M34 -36 V-18 M-68 -18 V0 M-28 -18 V0 M12 -18 V0 M58 -18 V0" />
  </g>,
  // XX O Julgamento: a trombeta e os túmulos abertos
  <g>
    <path className="line" d="M-70 -92 C-74 -104 -58 -110 -52 -102 C-46 -114 -28 -112 -26 -100" />
    <path className="lit" d="M-46 -102 L16 -78 L22 -90 L38 -62 L8 -66 L14 -73 L-48 -97 Z" />
    <path d="M-22 -86 L-32 -60 L-6 -50 L4 -76 Z" />
    <path className="line" d="M-14 -81 L-20 -56 M-27 -72 L0 -62" />
    <path d="M-66 0 V-18 H-26 V0 Z M4 0 V-18 H44 V0 Z M-70 -18 L-30 -30 L-28 -26 L-66 -14 Z M50 0 L62 -26 L67 -24 L56 0 Z" />
  </g>,
  // XXI O Mundo: a coroa de louros
  <g>
    <ellipse className="line" cx="0" cy="-60" rx="38" ry="52" />
    {Array.from({ length: 26 }, (_, i) => {
      const a = (i / 26) * Math.PI * 2;
      return (
        <ellipse
          key={i}
          rx="4.4"
          ry="10"
          transform={`translate(${38 * Math.sin(a)} ${-60 - 52 * Math.cos(a)}) rotate(${(a * 180) / Math.PI + 62})`}
        />
      );
    })}
    <path className="line" d="M-8 -118 L8 -106 M8 -118 L-8 -106 M-8 -14 L8 -2 M8 -14 L-8 -2" />
    <circle className="lit" cx="0" cy="-86" r="6" />
    <path className="lit" d="M-5 -79 H5 L7 -56 L3 -30 H-1 L0 -52 L-10 -42 L-2 -36 L-4 -33 L-16 -42 L-6 -56 Z" />
    <path className="line" d="M-4 -76 L-20 -66 M4 -76 L20 -84 M-24 -72 L-17 -60 M17 -90 L24 -78" />
    {star8(-72, -96, 0.6)}
    {star8(72, -96, 0.6)}
    {star8(-72, -22, 0.6)}
    {star8(72, -22, 0.6)}
  </g>,
];

const groundY = (x: number) => GROUND + Math.sin(x / 63) * 2.2 + Math.sin(x / 151) * 2.4;

function run(from: number, to: number, y: (x: number) => number): string {
  let d = "";
  for (let x = from; x <= to; x += 20) d += `L${x} ${y(x).toFixed(1)} `;
  return d;
}

/* O chão tem uma falha só: o abismo do primeiro passo. */
const GAP_A = 160;
const GAP_B = 220;
const EDGE = 2000;
const LAND =
  `M${-EDGE} 420 ${run(-EDGE, GAP_A, groundY)} L${GAP_A + 6} 200 L${GAP_A - 4} 236 L${GAP_A + 8} 420 Z ` +
  `M${GAP_B - 6} 420 L${GAP_B + 4} 230 L${GAP_B - 5} 196 ${run(GAP_B, TOTAL + EDGE, groundY)} L${TOTAL + EDGE} 420 Z`;

const ridge = (seed: number, base: number, amp: number) => {
  const y = (x: number) =>
    base - amp * Math.abs(Math.sin(x / (97 + seed)) * 0.6 + Math.sin(x / (41 + seed) + seed) * 0.4);
  return `M-1000 420 ${run(-1000, 6400, y)} L6400 420 Z`;
};
const FAR = ridge(13, 150, 84);
const MID = ridge(31, 172, 44);

function layerStyle(chapter: number, depth: number) {
  return { transform: `translateX(calc(var(--fool-x) - ${(chapter * STEP + FOOL_X) * depth}px))` };
}

const Land = memo(function Land() {
  return (
    <>
      <path className="land" d={LAND} />
      {SCENES.map((scene, i) => (
        <g key={i} className="scene" transform={`translate(${i * STEP + SCENE_X} ${groundY(i * STEP + SCENE_X) + 2})`}>
          {scene}
        </g>
      ))}
    </>
  );
});

/* O Louco: trouxa ao ombro, rosa na mão e o cão aos pés. */
function Fool({ walking, leaping }: { walking: boolean; leaping: boolean }) {
  return (
    <svg className={"fool" + (walking ? " walking" : "") + (leaping ? " leaping" : "")} viewBox="-44 -82 88 86">
      <g className="fool-body">
        <path className="leg leg-a" d="M-1 -30 L-5 -15 L-9 -1 H-3" />
        <path className="leg leg-b" d="M2 -30 L7 -15 L8 -1 H14" />
        <path className="stick" d="M-24 -66 L12 -42" />
        <path className="bundle" d="M-24 -66 C-38 -64 -38 -48 -27 -47 C-16 -48 -17 -62 -24 -66 Z" />
        <path className="tunic" d="M-6 -56 C0 -60 6 -58 8 -54 L11 -28 L6 -30 L2 -26 L-3 -30 L-9 -26 Z" />
        <path className="arm" d="M5 -52 L12 -42 L22 -50" />
        <circle className="rose" cx="24" cy="-53" r="3.6" />
        <circle className="head" cx="3" cy="-65" r="6.4" />
        <path className="hat" d="M-5 -67 C-2 -76 8 -76 10 -69 Z M-3 -71 C-9 -80 -16 -80 -19 -77 C-14 -76 -9 -73 -5 -68 Z" />
      </g>
      <g className="dog">
        <path d="M22 -2 L23 -9 C24 -14 32 -14 35 -13 L37 -19 L39 -16 L43 -15 L40 -11 L38 -8 L38 0 H36 L35 -6 L27 -6 L25 0 H23 Z M23 -9 L18 -15" />
      </g>
    </svg>
  );
}

export function JourneyWorld({ chapter, walking }: { chapter: number; walking: boolean }) {
  return (
    <div className="world" aria-hidden="true">
      <svg className="world-layer far" style={layerStyle(chapter, 0.18)}>
        <path d={FAR} />
      </svg>
      <svg className="world-layer mid" style={layerStyle(chapter, 0.45)}>
        <path d={MID} />
      </svg>
      <svg className="world-layer near" style={layerStyle(chapter, 1)}>
        <Land />
      </svg>
      <Fool walking={walking} leaping={walking && chapter === 1} />
    </div>
  );
}
