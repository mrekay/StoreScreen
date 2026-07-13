export interface FontOption {
  id: string;
  name: string;
  /** Canvas'a ve CSS'e verilecek tam family listesi. */
  family: string;
}

/**
 * Fontlar npm'den (@fontsource-variable) gelir, ağdan değil. Böylece Docker
 * imajı offline derlenir ve Türkçe karakterler (ğ, ş, ı, İ) latin-ext
 * alt kümesinden sorunsuz yüklenir.
 */
export const FONTS: FontOption[] = [
  { id: "inter", name: "Inter", family: "'Inter Variable', system-ui, sans-serif" },
  { id: "montserrat", name: "Montserrat", family: "'Montserrat Variable', sans-serif" },
  { id: "rubik", name: "Rubik", family: "'Rubik Variable', sans-serif" },
  { id: "space-grotesk", name: "Space Grotesk", family: "'Space Grotesk Variable', sans-serif" },
  { id: "playfair", name: "Playfair Display", family: "'Playfair Display Variable', serif" },
  { id: "lora", name: "Lora", family: "'Lora Variable', serif" },
  { id: "system", name: "Sistem", family: "system-ui, -apple-system, sans-serif" },
];

export const DEFAULT_FONT_FAMILY = FONTS[0].family;

const WEIGHTS = [400, 500, 600, 700, 800];

/**
 * Canvas, kullandığı fontu kendi indirmez — yüklenmemişse sessizce fallback'e
 * düşer. Çizimden önce ilgili yüzleri açıkça yükletmek gerekir.
 */
export async function ensureFontLoaded(family: string): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  await Promise.all(
    WEIGHTS.map((w) => document.fonts.load(`${w} 64px ${family}`).catch(() => undefined)),
  );
  await document.fonts.ready;
}

/** Export öncesi bütün ihtimalleri kapat: seçili font her ağırlıkta hazır olsun. */
export async function ensureAllFontsLoaded(families: string[]): Promise<void> {
  await Promise.all(families.map(ensureFontLoaded));
}
