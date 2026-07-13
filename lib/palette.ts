/** Ekran görüntüsünden arka plan için renk çifti çıkarır. */

const SAMPLE_SIZE = 48;
/** Kanal başına 4 bit; 4096 kova yeterince ayırt edici, sayması ucuz. */
const BUCKET_SHIFT = 4;

interface Bucket {
  count: number;
  r: number;
  g: number;
  b: number;
}

function toHex(r: number, g: number, b: number) {
  const h = (n: number) => Math.round(n).toString(16).padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}

function saturation(r: number, g: number, b: number) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max === 0 ? 0 : (max - min) / max;
}

function luminance(r: number, g: number, b: number) {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

function distance(a: Bucket, b: Bucket) {
  return Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
}

function mixToward(
  r: number,
  g: number,
  b: number,
  target: [number, number, number],
  t: number,
): [number, number, number] {
  return [
    r + (target[0] - r) * t,
    g + (target[1] - g) * t,
    b + (target[2] - b) * t,
  ];
}

/**
 * Görüntünün baskın renklerinden bir gradyan çifti üretir. Çok soluk ya da çok
 * karanlık görüntülerde renkleri okunur bir aralığa çeker.
 */
export function extractPalette(img: HTMLImageElement): { from: string; to: string } {
  const canvas = document.createElement("canvas");
  canvas.width = SAMPLE_SIZE;
  canvas.height = SAMPLE_SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return { from: "#6366f1", to: "#22d3ee" };

  ctx.drawImage(img, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
  const { data } = ctx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);

  const buckets = new Map<number, Bucket>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // Neredeyse beyaz ya da neredeyse siyah pikseller gradyanı taşımaz.
    const lum = luminance(r, g, b);
    if (lum > 0.94 || lum < 0.06) continue;

    const key =
      ((r >> BUCKET_SHIFT) << 8) | ((g >> BUCKET_SHIFT) << 4) | (b >> BUCKET_SHIFT);
    const bucket = buckets.get(key);
    if (bucket) {
      bucket.count++;
      bucket.r += r;
      bucket.g += g;
      bucket.b += b;
    } else {
      buckets.set(key, { count: 1, r, g, b });
    }
  }

  if (buckets.size === 0) return { from: "#6366f1", to: "#22d3ee" };

  const ranked = [...buckets.values()]
    .map((bucket) => ({
      count: bucket.count,
      r: bucket.r / bucket.count,
      g: bucket.g / bucket.count,
      b: bucket.b / bucket.count,
    }))
    // Sıklığı doygunlukla ağırlıklandır: gri arayüz yüzeyleri baskın çıkmasın.
    .sort(
      (a, b) =>
        b.count * (0.35 + saturation(b.r, b.g, b.b)) -
        a.count * (0.35 + saturation(a.r, a.g, a.b)),
    );

  const primary = ranked[0];
  // İkinci rengi birinciden yeterince uzak seç, yoksa türet.
  const secondary =
    ranked.slice(1, 12).find((c) => distance(c, primary) > 60) ?? null;

  const [pr, pg, pb] = normalize(primary.r, primary.g, primary.b);
  const [sr, sg, sb] = secondary
    ? normalize(secondary.r, secondary.g, secondary.b)
    : mixToward(pr, pg, pb, [20, 24, 48], 0.55);

  return { from: toHex(pr, pg, pb), to: toHex(sr, sg, sb) };
}

/** Rengi, üstünde beyaz metnin okunduğu bir parlaklık aralığına çeker. */
function normalize(r: number, g: number, b: number): [number, number, number] {
  const lum = luminance(r, g, b);
  if (lum > 0.62) return mixToward(r, g, b, [0, 0, 0], (lum - 0.62) * 1.1);
  if (lum < 0.18) return mixToward(r, g, b, [255, 255, 255], (0.18 - lum) * 1.3);
  return [r, g, b];
}

export interface GradientPreset {
  id: string;
  name: string;
  from: string;
  to: string;
  angle: number;
}

export const GRADIENT_PRESETS: GradientPreset[] = [
  { id: "indigo", name: "İndigo", from: "#6366f1", to: "#22d3ee", angle: 160 },
  { id: "sunset", name: "Gün Batımı", from: "#f97316", to: "#db2777", angle: 150 },
  { id: "forest", name: "Orman", from: "#059669", to: "#0f766e", angle: 170 },
  { id: "grape", name: "Üzüm", from: "#7c3aed", to: "#2563eb", angle: 145 },
  { id: "ember", name: "Kor", from: "#dc2626", to: "#7c2d12", angle: 165 },
  { id: "slate", name: "Arduvaz", from: "#334155", to: "#0f172a", angle: 160 },
  { id: "mint", name: "Nane", from: "#34d399", to: "#3b82f6", angle: 155 },
  { id: "rose", name: "Gül", from: "#fb7185", to: "#8b5cf6", angle: 150 },
];
