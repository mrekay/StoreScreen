import { FRAME_COLOR_BY_ID, type Device } from "./devices";

export type BackgroundType = "solid" | "linear" | "radial";
export type Layout = "text-top" | "text-bottom" | "device-only";
export type ScreenFit = "image" | "device";
export type TextAlign = "left" | "center" | "right";

/**
 * manual — her slayt aynı renkleri kullanır.
 * auto   — her slaydın renkleri kendi ekran görüntüsünden türetilir.
 * across — ilk ve son slaydın paletleri arasında, slayt sırasına göre yumuşak geçiş.
 */
export type BackgroundMode = "manual" | "auto" | "across";

export interface BackgroundStyle {
  type: BackgroundType;
  from: string;
  to: string;
  angle: number;
}

export interface TextStyle {
  fontFamily: string;
  headlineSize: number;
  subtitleSize: number;
  headlineWeight: number;
  subtitleWeight: number;
  color: string;
  subtitleColor: string;
  align: TextAlign;
  lineHeight: number;
}

export interface StyleConfig {
  background: BackgroundStyle;
  backgroundMode: BackgroundMode;
  text: TextStyle;
  layout: Layout;
  padding: number;
  deviceScale: number;
  deviceOffsetX: number;
  deviceOffsetY: number;
  /** Cihazın eğimi, derece. */
  deviceRotation: number;
  /** Açıkken slaytta ikinci bir cihaz belirir: boş alanı dolduran, eğik, arkada duran. */
  dualDevice: boolean;
  /** İki cihazın birbirinden uzaklığı (poster genişliğine oran). */
  dualSpread: number;
  /** İkinci cihazın birinciye göre boyutu. */
  dualScale: number;
  /** İkinci cihazın eğimi, derece. */
  dualRotation: number;
  /** Açıkken cihaz slayt çiftleri arasında bölünür ve arka plan kesintisiz akar. */
  panorama: boolean;
  /** Panoramada cihazın slayt sınırına doğru kayma miktarı (poster genişliğine oran). */
  panoramaSpread: number;
  frameColorId: string;
  shadow: number;
  showFrame: boolean;
  screenFit: ScreenFit;
}

export interface SlideText {
  headline: string;
  subtitle: string;
}

export interface RenderInput {
  width: number;
  height: number;
  device: Device;
  image: HTMLImageElement | null;
  /** İkinci cihazın ekranı; genelde bir sonraki slaydın görseli. */
  secondImage?: HTMLImageElement | null;
  slide: SlideText;
  style: StyleConfig;
  /** Panorama hesabı için; verilmezse tek başına duran bir poster çizilir. */
  slideIndex?: number;
  slideCount?: number;
}

/** Bir cihazın posterdeki yeri; iki cihaz aynı çizim yolunu paylaşır. */
interface Placement {
  offsetX: number;
  offsetY: number;
  scale: number;
  rotation: number;
  image: HTMLImageElement | null;
}

/** Metin bloğunun poster yüksekliğinde kaplayabileceği en fazla oran. */
const MAX_TEXT_HEIGHT_RATIO = 0.45;
/** Metin ile cihaz arasındaki boşluk, poster yüksekliğine oranla. */
const TEXT_DEVICE_GAP = 0.035;

export const DEFAULT_STYLE: StyleConfig = {
  background: { type: "linear", from: "#6366f1", to: "#22d3ee", angle: 160 },
  backgroundMode: "auto",
  text: {
    fontFamily: "system-ui, sans-serif",
    headlineSize: 0.062,
    subtitleSize: 0.034,
    headlineWeight: 700,
    subtitleWeight: 400,
    color: "#ffffff",
    subtitleColor: "#e8ecff",
    align: "center",
    lineHeight: 1.22,
  },
  layout: "text-top",
  padding: 0.085,
  deviceScale: 1,
  deviceOffsetX: 0,
  deviceOffsetY: 0,
  deviceRotation: 0,
  dualDevice: false,
  dualSpread: 0.34,
  dualScale: 0.86,
  dualRotation: 14,
  panorama: false,
  panoramaSpread: 0.5,
  frameColorId: "graphite",
  shadow: 0.45,
  showFrame: true,
  screenFit: "image",
};

/**
 * Panoramada cihaz, komşu slaytların paylaştığı bir sınıra oturur: çift indeksli
 * slaytta sağa, tek indeksli slaytta sola kayar. Tek sayıda slaytta sonuncusu
 * eşsiz kalır ve ortada bırakılır.
 */
export function panoramaOffset(index: number, count: number, spread: number): number {
  const isLastOdd = count % 2 === 1 && index === count - 1;
  if (isLastOdd) return 0;
  return index % 2 === 0 ? spread : -spread;
}

/* -------------------------------------------------------------------------- */
/* Arka plan                                                                   */
/* -------------------------------------------------------------------------- */

function paintBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bg: BackgroundStyle,
  span: { index: number; count: number },
) {
  // Panoramada gradyan, tüm slaytların yan yana dizildiği geniş sanal tuvale
  // çizilir; bu slayt onun bir penceresini gösterir.
  const totalW = w * span.count;
  const shiftX = -w * span.index;

  if (bg.type === "solid") {
    ctx.fillStyle = bg.from;
  } else if (bg.type === "radial") {
    const cx = shiftX + totalW / 2;
    const g = ctx.createRadialGradient(
      cx,
      h * 0.36,
      Math.min(w, h) * 0.05,
      cx,
      h * 0.36,
      Math.max(totalW, h) * 0.78,
    );
    g.addColorStop(0, bg.from);
    g.addColorStop(1, bg.to);
    ctx.fillStyle = g;
  } else {
    // 0° yukarıdan aşağı, 90° soldan sağa.
    const rad = (bg.angle * Math.PI) / 180;
    const dx = Math.sin(rad);
    const dy = Math.cos(rad);
    const half = (Math.abs(dx) * totalW + Math.abs(dy) * h) / 2;
    const cx = shiftX + totalW / 2;
    const cy = h / 2;
    const g = ctx.createLinearGradient(
      cx - dx * half,
      cy - dy * half,
      cx + dx * half,
      cy + dy * half,
    );
    g.addColorStop(0, bg.from);
    g.addColorStop(1, bg.to);
    ctx.fillStyle = g;
  }
  ctx.fillRect(0, 0, w, h);
}

/* -------------------------------------------------------------------------- */
/* Metin                                                                       */
/* -------------------------------------------------------------------------- */

function fontString(weight: number, px: number, family: string) {
  return `${weight} ${px}px ${family}`;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const out: string[] = [];
  for (const paragraph of text.split("\n")) {
    if (paragraph.trim() === "") {
      out.push("");
      continue;
    }
    let line = "";
    for (const word of paragraph.split(/\s+/)) {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && line) {
        out.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) out.push(line);
  }
  return out;
}

interface TextBlock {
  headlineLines: string[];
  subtitleLines: string[];
  headlinePx: number;
  subtitlePx: number;
  height: number;
}

function measureTextBlock(
  ctx: CanvasRenderingContext2D,
  input: RenderInput,
  maxWidth: number,
  maxHeight: number,
): TextBlock {
  const { text } = input.style;
  const headline = input.slide.headline.trim();
  const subtitle = input.slide.subtitle.trim();

  // Metin ayrılan alana sığmıyorsa kademeli küçült; bir slaydın uzun başlığı
  // cihazı ezmesin.
  let scale = 1;
  for (let attempt = 0; attempt < 12; attempt++) {
    const headlinePx = input.width * text.headlineSize * scale;
    const subtitlePx = input.width * text.subtitleSize * scale;

    ctx.font = fontString(text.headlineWeight, headlinePx, text.fontFamily);
    const headlineLines = headline ? wrapLines(ctx, headline, maxWidth) : [];

    ctx.font = fontString(text.subtitleWeight, subtitlePx, text.fontFamily);
    const subtitleLines = subtitle ? wrapLines(ctx, subtitle, maxWidth) : [];

    const headlineH = headlineLines.length * headlinePx * text.lineHeight;
    const subtitleH = subtitleLines.length * subtitlePx * text.lineHeight;
    const gap = headlineLines.length && subtitleLines.length ? subtitlePx * 0.7 : 0;
    const height = headlineH + gap + subtitleH;

    if (height <= maxHeight || scale <= 0.55) {
      return { headlineLines, subtitleLines, headlinePx, subtitlePx, height };
    }
    scale *= 0.93;
  }
  throw new Error("ulaşılamaz");
}

function paintTextBlock(
  ctx: CanvasRenderingContext2D,
  input: RenderInput,
  block: TextBlock,
  left: number,
  top: number,
  maxWidth: number,
) {
  const { text } = input.style;
  const x =
    text.align === "left"
      ? left
      : text.align === "right"
        ? left + maxWidth
        : left + maxWidth / 2;

  ctx.textAlign = text.align;
  ctx.textBaseline = "alphabetic";

  let y = top;

  ctx.fillStyle = text.color;
  ctx.font = fontString(text.headlineWeight, block.headlinePx, text.fontFamily);
  for (const line of block.headlineLines) {
    y += block.headlinePx * text.lineHeight;
    // Baseline'ı satır kutusunun altına değil, optik ortasına yakın koy.
    ctx.fillText(line, x, y - block.headlinePx * (text.lineHeight - 1) * 0.5);
  }

  if (block.headlineLines.length && block.subtitleLines.length) {
    y += block.subtitlePx * 0.7;
  }

  ctx.fillStyle = text.subtitleColor;
  ctx.font = fontString(text.subtitleWeight, block.subtitlePx, text.fontFamily);
  for (const line of block.subtitleLines) {
    y += block.subtitlePx * text.lineHeight;
    ctx.fillText(line, x, y - block.subtitlePx * (text.lineHeight - 1) * 0.5);
  }
}

/* -------------------------------------------------------------------------- */
/* Cihaz çerçevesi                                                             */
/* -------------------------------------------------------------------------- */

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}

function drawScreenImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function drawPlaceholder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, "#2c2f36");
  g.addColorStop(1, "#1b1d22");
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `500 ${w * 0.055}px system-ui, sans-serif`;
  ctx.fillText("Ekran görüntüsü yok", x + w / 2, y + h / 2);
}

function drawCutout(
  ctx: CanvasRenderingContext2D,
  device: Device,
  screenX: number,
  screenY: number,
  screenW: number,
  bezelPx: number,
) {
  const { geom } = device;
  ctx.fillStyle = "#000000";

  if (geom.cutout === "island") {
    const w = screenW * geom.cutoutW;
    const h = screenW * geom.cutoutH;
    const top = screenY + screenW * geom.cutoutTop;
    roundRectPath(ctx, screenX + (screenW - w) / 2, top, w, h, h / 2);
    ctx.fill();
    return;
  }

  if (geom.cutout === "notch") {
    const w = screenW * geom.cutoutW;
    const h = screenW * geom.cutoutH;
    const r = h * 0.42;
    const x = screenX + (screenW - w) / 2;
    const y = screenY;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (geom.cutout === "punch") {
    const d = screenW * geom.cutoutW;
    const cx = screenX + screenW / 2;
    const cy = screenY + screenW * geom.cutoutTop + d / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, d / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // "camera": kesit ekranda değil, üst bezelin ortasında duran küçük lens.
  const d = screenW * geom.cutoutW;
  const cx = screenX + screenW / 2;
  const cy = screenY - bezelPx / 2;
  ctx.fillStyle = "#15171c";
  ctx.beginPath();
  ctx.arc(cx, cy, d / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(90,110,150,0.55)";
  ctx.beginPath();
  ctx.arc(cx, cy, d / 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawButtons(
  ctx: CanvasRenderingContext2D,
  device: Device,
  bodyX: number,
  bodyY: number,
  bodyW: number,
  bodyH: number,
  bodyColor: string,
) {
  const thickness = bodyW * 0.012;
  ctx.fillStyle = bodyColor;
  for (const b of device.geom.buttons) {
    const y = bodyY + bodyH * b.top;
    const h = bodyH * b.length;
    const x = b.side === "left" ? bodyX - thickness : bodyX + bodyW;
    const r = thickness * 0.45;
    roundRectPath(ctx, x, y, thickness, h, r);
    ctx.fill();
  }
}

interface DeviceBox {
  bodyX: number;
  bodyY: number;
  bodyW: number;
  bodyH: number;
  screenW: number;
  screenH: number;
}

function layoutDevice(
  input: RenderInput,
  areaX: number,
  areaY: number,
  areaW: number,
  areaH: number,
  placement: Placement,
): DeviceBox {
  const { device, style } = input;
  const image = placement.image;

  let aspect = device.nominalAspect;
  if (image && style.screenFit === "image") {
    const iw = image.naturalWidth || image.width;
    const ih = image.naturalHeight || image.height;
    if (iw > 0 && ih > 0) aspect = iw / ih;
  }

  const bezel = style.showFrame ? device.geom.bezel : 0;
  // Ekran genişliği 1 birim kabul edilerek gövde oranları.
  const unitBodyW = 1 + 2 * bezel;
  const unitBodyH = 1 / aspect + 2 * bezel;

  const screenW =
    Math.min(areaW / unitBodyW, areaH / unitBodyH) * style.deviceScale * placement.scale;
  const screenH = screenW / aspect;
  const bodyW = screenW * unitBodyW;
  const bodyH = screenH + 2 * bezel * screenW;

  return {
    bodyX: areaX + (areaW - bodyW) / 2 + input.width * placement.offsetX,
    bodyY: areaY + (areaH - bodyH) / 2 + input.height * placement.offsetY,
    bodyW,
    bodyH,
    screenW,
    screenH,
  };
}

function paintDevice(
  ctx: CanvasRenderingContext2D,
  input: RenderInput,
  box: DeviceBox,
  placement: Placement,
) {
  const { device, style } = input;
  const image = placement.image;
  const { bodyX, bodyY, bodyW, bodyH, screenW, screenH } = box;
  const bezelPx = style.showFrame ? device.geom.bezel * screenW : 0;
  const screenX = bodyX + bezelPx;
  const screenY = bodyY + bezelPx;
  const screenRadius = device.geom.screenRadius * screenW;
  const bodyRadius = screenRadius + bezelPx;

  ctx.save();
  if (placement.rotation !== 0) {
    // Cihazı kendi merkezinden eğ; gölge ve butonlar da onunla döner.
    const cx = bodyX + bodyW / 2;
    const cy = bodyY + bodyH / 2;
    ctx.translate(cx, cy);
    ctx.rotate((placement.rotation * Math.PI) / 180);
    ctx.translate(-cx, -cy);
  }

  // Gölge tüm gövdenin altına bir kez düşer; ekranın kendisi gölge üretmez.
  if (style.shadow > 0) {
    ctx.save();
    ctx.shadowColor = `rgba(0,0,0,${style.shadow})`;
    ctx.shadowBlur = bodyW * 0.09;
    ctx.shadowOffsetY = bodyW * 0.035;
    ctx.fillStyle = "#000";
    roundRectPath(ctx, bodyX, bodyY, bodyW, bodyH, bodyRadius);
    ctx.fill();
    ctx.restore();
  }

  if (style.showFrame) {
    const color =
      FRAME_COLOR_BY_ID.get(style.frameColorId) ?? FRAME_COLOR_BY_ID.get("graphite")!;

    // Butonlar gövdenin arkasından çıkar; gövdeden önce çizilmeli.
    drawButtons(ctx, device, bodyX, bodyY, bodyW, bodyH, color.body[2]);

    const g = ctx.createLinearGradient(bodyX, 0, bodyX + bodyW, 0);
    g.addColorStop(0, color.body[2]);
    g.addColorStop(0.12, color.body[0]);
    g.addColorStop(0.5, color.body[1]);
    g.addColorStop(0.88, color.body[0]);
    g.addColorStop(1, color.body[2]);

    roundRectPath(ctx, bodyX, bodyY, bodyW, bodyH, bodyRadius);
    ctx.fillStyle = g;
    ctx.fill();

    // Metal gövdenin iç kenarındaki ince parlama.
    ctx.lineWidth = Math.max(1, bodyW * 0.0035);
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.stroke();

    // Ekranı saran siyah çerçeve.
    roundRectPath(
      ctx,
      bodyX + bezelPx * 0.35,
      bodyY + bezelPx * 0.35,
      bodyW - bezelPx * 0.7,
      bodyH - bezelPx * 0.7,
      bodyRadius - bezelPx * 0.35,
    );
    ctx.fillStyle = color.bezel;
    ctx.fill();
  }

  ctx.save();
  roundRectPath(ctx, screenX, screenY, screenW, screenH, screenRadius);
  ctx.clip();
  if (image) {
    drawScreenImage(ctx, image, screenX, screenY, screenW, screenH);
  } else {
    drawPlaceholder(ctx, screenX, screenY, screenW, screenH);
  }
  if (style.showFrame && device.geom.cutout !== "camera") {
    drawCutout(ctx, device, screenX, screenY, screenW, bezelPx);
  }
  ctx.restore();

  if (style.showFrame && device.geom.cutout === "camera") {
    drawCutout(ctx, device, screenX, screenY, screenW, bezelPx);
  }

  ctx.restore();
}

/* -------------------------------------------------------------------------- */
/* Poster                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * Bir posteri verilen bağlama çizer. Ölçek bağımsızdır: tüm ölçüler `width`
 * üzerinden türetilir, dolayısıyla 400 px'lik önizleme ile 2064 px'lik export
 * birebir aynı kompozisyonu üretir.
 */
export function renderPoster(
  ctx: CanvasRenderingContext2D,
  input: RenderInput,
): void {
  const { width, height, style } = input;
  const slideIndex = input.slideIndex ?? 0;
  const slideCount = Math.max(input.slideCount ?? 1, 1);

  const span = style.panorama
    ? { index: slideIndex, count: slideCount }
    : { index: 0, count: 1 };

  const baseX =
    style.deviceOffsetX +
    (style.panorama ? panoramaOffset(slideIndex, slideCount, style.panoramaSpread) : 0);

  // İkili yerleşimde cihazlar merkezden simetrik olarak ayrılır: biri sola düz,
  // diğeri sağa eğik. Böylece tek kaydıraç kompozisyonun tamamını açar/kapatır.
  const half = style.dualDevice ? style.dualSpread / 2 : 0;

  const primary: Placement = {
    offsetX: baseX - half,
    offsetY: style.deviceOffsetY,
    scale: 1,
    rotation: style.deviceRotation,
    image: input.image,
  };

  const secondary: Placement | null = style.dualDevice
    ? {
        offsetX: baseX + half,
        // İkincil biraz aşağıda durunca arkada kaldığı okunur.
        offsetY: style.deviceOffsetY + 0.02,
        scale: style.dualScale,
        rotation: style.dualRotation,
        image: input.secondImage ?? input.image,
      }
    : null;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, width, height);
  paintBackground(ctx, width, height, style.background, span);

  const pad = width * style.padding;
  const contentW = width - pad * 2;
  const gap = height * TEXT_DEVICE_GAP;

  // İkincil cihaz önce çizilir ki birincilin arkasında kalsın.
  const drawDevices = (x: number, y: number, w: number, h: number) => {
    // İki cihaz merkezden ±spread/2 kayacağı için, sığdırma alanını o kadar
    // daralt; yoksa ikisi de tam genişlikte çizilip posterin dışına taşar.
    const inset = style.dualDevice ? Math.min(style.dualSpread * width, w * 0.6) : 0;
    const areaX = x + inset / 2;
    const areaW = w - inset;

    if (secondary) {
      paintDevice(ctx, input, layoutDevice(input, areaX, y, areaW, h, secondary), secondary);
    }
    paintDevice(ctx, input, layoutDevice(input, areaX, y, areaW, h, primary), primary);
  };

  if (style.layout === "device-only") {
    drawDevices(pad, pad, contentW, height - pad * 2);
    ctx.restore();
    return;
  }

  const block = measureTextBlock(
    ctx,
    input,
    contentW,
    height * MAX_TEXT_HEIGHT_RATIO,
  );

  if (style.layout === "text-top") {
    paintTextBlock(ctx, input, block, pad, pad, contentW);
    const areaY = pad + block.height + gap;
    drawDevices(pad, areaY, contentW, height - pad - areaY);
  } else {
    const textTop = height - pad - block.height;
    drawDevices(pad, pad, contentW, textTop - gap - pad);
    paintTextBlock(ctx, input, block, pad, textTop, contentW);
  }

  ctx.restore();
}

/** Bir posteri bellekteki tuvale çizip döndürür (export yolu). */
export function renderToCanvas(input: RenderInput): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = input.width;
  canvas.height = input.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D bağlam oluşturulamadı");
  renderPoster(ctx, input);
  return canvas;
}
