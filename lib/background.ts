import type { Kind } from "./devices";
import { extractPalette } from "./palette";
import { imageForKind, type Slide } from "./project";
import type { StyleConfig } from "./render";

export interface Palette {
  from: string;
  to: string;
}

/** Palet çıkarımı görüntü başına bir kez yapılır; her karede tekrarı pahalıdır. */
const paletteCache = new Map<string, Palette>();

export function cachedPalette(src: string, img: HTMLImageElement): Palette {
  const hit = paletteCache.get(src);
  if (hit) return hit;
  const palette = extractPalette(img);
  paletteCache.set(src, palette);
  return palette;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const h = (v: number) => Math.round(v).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

export function lerpHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

/** Bir slaydın görüntüsünden palet; görüntü yoksa null. */
function paletteOf(
  slide: Slide | undefined,
  kind: Kind,
  images: Map<string, HTMLImageElement>,
): Palette | null {
  if (!slide) return null;
  const src = imageForKind(slide, kind);
  if (!src) return null;
  const img = images.get(src);
  return img ? cachedPalette(src, img) : null;
}

/**
 * Seçili moda göre bu slaydın arka plan renklerini hesaplar. Gradyan tipi ve
 * açısı her zaman kullanıcınındır; mod yalnızca iki rengi belirler.
 *
 * Gerekli görüntü yoksa sessizce manuel renklere düşer — boş bir önizleme
 * göstermektense kullanıcının seçtiği renkleri korumak yeğdir.
 */
export function resolveStyle(
  style: StyleConfig,
  slides: Slide[],
  slideIndex: number,
  kind: Kind,
  images: Map<string, HTMLImageElement>,
): StyleConfig {
  if (style.backgroundMode === "manual") return style;

  if (style.backgroundMode === "auto") {
    const palette = paletteOf(slides[slideIndex], kind, images);
    if (!palette) return style;
    return { ...style, background: { ...style.background, ...palette } };
  }

  // "across": ilk ve son slaydın paletleri arasında yumuşak geçiş.
  const first = paletteOf(slides[0], kind, images);
  const last = paletteOf(slides[slides.length - 1], kind, images);
  if (!first || !last) return style;

  // Panoramada gradyan zaten tüm slaytlara yayılıyor. Bir de slayt başına renk
  // kaydırırsak geçiş iki kez uygulanır ve slayt sınırlarında kırılma olur;
  // sadece uçları verip sürekliliği yayılmaya bırak.
  if (style.panorama) {
    return { ...style, background: { ...style.background, from: first.from, to: last.to } };
  }

  const t = slides.length > 1 ? slideIndex / (slides.length - 1) : 0;
  return {
    ...style,
    background: {
      ...style.background,
      from: lerpHex(first.from, last.from, t),
      to: lerpHex(first.to, last.to, t),
    },
  };
}
