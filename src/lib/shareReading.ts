import { badgeText, cardBySlug } from "../data";
import { CARD_H, SpreadPosition, layoutFor } from "../data/spreads";
import { Reading } from "./readings";
import { loadEngraving, loadImage, wrapText } from "./shareCard";

/* Cartão vertical (1080x1920) de uma leitura: as cartas dispostas no
   esquema, a pergunta se existir, e a marca. Partilha com a Web Share
   API, com fallback para descarregar. */

export async function shareReadingImage(
  reading: Reading,
  spreadName: string,
  positions: SpreadPosition[]
) {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  try {
    await (document as Document & { fonts?: FontFaceSet }).fonts?.ready;
  } catch {
    // segue com as fontes que houver
  }

  ctx.fillStyle = "#0b0c14";
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, -150, 80, W / 2, -150, 900);
  glow.addColorStop(0, "rgba(231, 207, 146, 0.15)");
  glow.addColorStop(1, "rgba(231, 207, 146, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const gold = "#b89344";
  const goldLight = "#e7cf92";
  const parch = "#ede4d3";

  const mark = await loadImage(import.meta.env.BASE_URL + "marca.png");
  if (mark) ctx.drawImage(mark, W / 2 - 52, 76, 104, 104);
  ctx.textAlign = "center";
  ctx.fillStyle = goldLight;
  ctx.font = "600 42px 'EB Garamond', Georgia, serif";
  ctx.fillText("Tarot by 3SIGILOS", W / 2, 246);
  ctx.fillStyle = "#978b7a";
  ctx.font = "500 28px Inter, Arial, sans-serif";
  ctx.fillText(spreadName, W / 2, 298);

  // Pergunta, por baixo do título
  let top = 350;
  if (reading.question) {
    ctx.fillStyle = parch;
    ctx.font = "italic 38px 'EB Garamond', Georgia, serif";
    const lines = wrapText(ctx, reading.question, W - 200);
    if (lines.length > 3) lines[2] += "…";
    for (const l of lines.slice(0, 3)) {
      ctx.fillText(l, W / 2, top + 22);
      top += 50;
    }
    top += 20;
  }

  // Legenda numerada, reservada em baixo
  const n = reading.cards.length;
  const legendCols = n > 5 ? 2 : 1;
  const legendRows = Math.ceil(n / legendCols);
  const rowH = 82;
  const legendTop = H - 190 - legendRows * rowH;

  // A mesa, na disposição real da tiragem
  const { w, h, slots } = layoutFor(n);
  const areaH = legendTop - top - 50;
  const u = Math.min((W - 150) / w, areaH / h, 440);
  const ox = (W - w * u) / 2;
  const oy = top + (areaH - h * u) / 2;
  const cw = u * 0.96;
  const ch = u * CARD_H * 0.96;
  const images = await Promise.all(
    reading.cards.map((e) => {
      const c = cardBySlug(e.slug);
      return c ? loadEngraving(c) : null;
    })
  );

  reading.cards.forEach((entry, i) => {
    const card = cardBySlug(entry.slug);
    if (!card) return;
    const s = slots[i];
    ctx.save();
    ctx.translate(ox + s.x * u, oy + s.y * u);
    ctx.save();
    ctx.rotate(((s.across ? 90 : 0) + (entry.reversed ? 180 : 0)) * (Math.PI / 180));
    ctx.fillStyle = "#16131e";
    ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
    ctx.strokeStyle = gold;
    ctx.lineWidth = 2;
    ctx.strokeRect(-cw / 2, -ch / 2, cw, ch);
    const img = images[i];
    if (img) {
      const scale = Math.min((cw - 10) / img.width, (ch - 10) / img.height);
      ctx.drawImage(img, (-img.width * scale) / 2, (-img.height * scale) / 2, img.width * scale, img.height * scale);
    } else {
      ctx.fillStyle = gold;
      ctx.font = `600 ${Math.round(u * 0.28)}px 'EB Garamond', Georgia, serif`;
      ctx.fillText(badgeText(card), 0, u * 0.1);
    }
    ctx.restore();
    // Número da posição, no canto, para ler com a legenda
    if (n > 1) {
      const bx = s.across ? ch / 2 - 6 : -cw / 2 + 6;
      const by = s.across ? -cw / 2 + 6 : -ch / 2 + 6;
      ctx.beginPath();
      ctx.arc(bx, by, 19, 0, Math.PI * 2);
      ctx.fillStyle = "#0b0c14";
      ctx.fill();
      ctx.strokeStyle = gold;
      ctx.stroke();
      ctx.fillStyle = goldLight;
      ctx.font = "600 22px Inter, Arial, sans-serif";
      ctx.fillText(String(i + 1), bx, by + 8);
    }
    ctx.restore();
  });

  const colW = (W - 140) / legendCols;
  reading.cards.forEach((entry, i) => {
    const card = cardBySlug(entry.slug);
    if (!card) return;
    const x = 70 + Math.floor(i / legendRows) * colW + (legendCols === 1 ? colW / 2 : 0);
    const y = legendTop + (i % legendRows) * rowH + 26;
    ctx.textAlign = legendCols === 1 ? "center" : "left";
    ctx.fillStyle = "#a99c86";
    ctx.font = "500 23px Inter, Arial, sans-serif";
    ctx.fillText((n > 1 ? i + 1 + ". " : "") + (positions[i]?.name ?? ""), x, y, colW - 20);
    ctx.fillStyle = parch;
    ctx.font = "600 32px 'EB Garamond', Georgia, serif";
    ctx.fillText(card.pt + (entry.reversed ? " (invertida)" : ""), x, y + 36, colW - 20);
  });
  ctx.textAlign = "center";

  ctx.fillStyle = gold;
  ctx.font = "500 30px Inter, Arial, sans-serif";
  ctx.fillText("✦", W / 2, H - 120);
  ctx.fillStyle = "#978b7a";
  ctx.fillText(
    new Date(reading.createdAt).toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric" }),
    W / 2,
    H - 74
  );

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) return;
  const file = new File([blob], "leitura.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "Tarot by 3SIGILOS" });
      return;
    } catch {
      return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "leitura.png";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
