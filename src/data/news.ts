/* Novidades mostradas uma vez a quem já usa a app. Para voltar a apresentar
   novidades, troca as páginas e muda o NEWS_ID. */

export const NEWS_ID = "2026-12";

export type NewsArt = "film" | "daily" | "table" | "guess";

export interface NewsPage {
  art: NewsArt;
  title: string;
  text: string;
  action: string;
  to: string;
}

export const NEWS: NewsPage[] = [
  {
    art: "film",
    title: "As cartas ganharam vida",
    text: "Caminha com o Louco pelos 22 arcanos maiores, dentro das gravuras originais de 1909. As cinco primeiras já se mexem.",
    action: "Caminhar com o Louco",
    to: "/jornada/travessia",
  },
  {
    art: "daily",
    title: "Vira a carta do dia",
    text: "A tua carta chega agora virada para baixo. Toca-lhe para descobrires qual te calhou hoje.",
    action: "Ir para a carta do dia",
    to: "/",
  },
  {
    art: "table",
    title: "A tua tiragem na mesa",
    text: "Põe as cartas que te saíram na disposição real, de uma só carta à Cruz Celta, e lê cada uma no seu lugar.",
    action: "Abrir as Leituras",
    to: "/leituras",
  },
  {
    art: "guess",
    title: "Adivinha a carta",
    text: "Lês as pistas e escolhes entre as 78. E nas Definições já podes guardar uma cópia do teu diário e das leituras.",
    action: "Jogar",
    to: "/adivinha",
  },
];
