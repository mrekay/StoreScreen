import { DEFAULT_STYLE, type StyleConfig } from "./render";
import { DEFAULT_FONT_FAMILY } from "./fonts";
import type { Device, Kind } from "./devices";

export interface Slide {
  id: string;
  /**
   * Telefon ve tablet ekran görüntüleri farklı en/boy oranındadır; aynı görseli
   * iki çerçeveye de sokmak birini bozar. dataURL olarak tutulur.
   */
  phoneImage: string | null;
  tabletImage: string | null;
  /**
   * "İkili" yerleşimde arkadaki cihazın ekranı. Boş bırakılırsa sonraki slaydın
   * görseline düşer.
   */
  secondPhoneImage: string | null;
  secondTabletImage: string | null;
  headline: string;
  subtitle: string;
}

export type ImageSlot =
  | "phoneImage"
  | "tabletImage"
  | "secondPhoneImage"
  | "secondTabletImage";

/** Bir slaydın tüm görsel yuvaları; önyükleme ve temizleme buradan gezer. */
export const IMAGE_SLOTS: ImageSlot[] = [
  "phoneImage",
  "tabletImage",
  "secondPhoneImage",
  "secondTabletImage",
];

export function slotFor(kind: Kind, second = false): ImageSlot {
  if (second) return kind === "tablet" ? "secondTabletImage" : "secondPhoneImage";
  return kind === "tablet" ? "tabletImage" : "phoneImage";
}

export type ExportFormat = "auto" | "png" | "jpeg";

export interface Project {
  version: 1;
  slides: Slide[];
  deviceIds: string[];
  style: StyleConfig;
  format: ExportFormat;
  quality: number;
}

/** Cihaz ailesine uyan görsel; yoksa diğerine düşer ki önizleme boş kalmasın. */
export function imageForKind(slide: Slide, kind: Kind): string | null {
  return kind === "tablet"
    ? (slide.tabletImage ?? slide.phoneImage)
    : (slide.phoneImage ?? slide.tabletImage);
}

export function imageForDevice(slide: Slide, device: Device): string | null {
  return imageForKind(slide, device.kind);
}

/**
 * İkinci cihazın ekranı. Kullanıcı bu slayda özel bir görsel koyduysa o; yoksa
 * bir sonraki slaydın görseli — böylece ikili yerleşim aynı görüntüyü iki kez
 * göstermek yerine akışın devamını gösterir. Tek slaytta kaçınılmaz olarak aynı
 * görsele düşer.
 *
 * Özel görsel yalnızca kendi cihaz ailesinde kullanılır; telefon görselini
 * tablet çerçevesine sokmak oranı bozar.
 */
export function secondImageForDevice(
  slides: Slide[],
  slideIndex: number,
  device: Device,
): string | null {
  const explicit = slides[slideIndex]?.[slotFor(device.kind, true)];
  if (explicit) return explicit;
  const next = slides[(slideIndex + 1) % slides.length];
  return next ? imageForDevice(next, device) : null;
}

/**
 * Görselleri, yuvası boş olan ilk slayttan başlayarak dağıtır; artanlar için yeni
 * slayt açar. Tek tek eklemek de doldurulmuş bir slaydı ezmez.
 *
 * `firstIndex` ilk dokunulan slayttır: yükleme sonrası oraya atlamazsak, aktif
 * slayt değişmediği için ekranda hiçbir şey oynamaz ve görsel kaybolmuş görünür.
 */
export function placeImages(
  slides: Slide[],
  urls: string[],
  slot: ImageSlot,
): { slides: Slide[]; firstIndex: number } {
  const out = [...slides];
  let cursor = 0;
  let firstIndex = -1;

  for (const url of urls) {
    while (cursor < out.length && out[cursor][slot]) cursor++;
    if (firstIndex < 0) firstIndex = cursor;

    const slide: Slide =
      cursor < out.length ? { ...out[cursor] } : createSlide(out.length + 1);
    slide[slot] = url;

    if (cursor < out.length) out[cursor] = slide;
    else out.push(slide);
    cursor++;
  }

  return { slides: out, firstIndex };
}

/** Bir cihaz ailesi için hiç görsel yüklenmemişse kullanıcıyı uyarmak üzere. */
export function hasImageForKind(slides: Slide[], kind: Kind): boolean {
  const key = kind === "tablet" ? "tabletImage" : "phoneImage";
  return slides.some((s) => s[key]);
}

export function createSlide(index: number): Slide {
  return {
    id: `slide-${index}-${Math.random().toString(36).slice(2, 8)}`,
    phoneImage: null,
    tabletImage: null,
    secondPhoneImage: null,
    secondTabletImage: null,
    headline: "Uygulamanı tek bakışta anlat",
    subtitle: "Bu satırı özelliğini açıklayan kısa bir cümleyle değiştir.",
  };
}

export function createProject(): Project {
  return {
    version: 1,
    slides: [createSlide(1)],
    deviceIds: ["iphone-69", "ipad-13", "android-phone"],
    style: {
      ...DEFAULT_STYLE,
      text: { ...DEFAULT_STYLE.text, fontFamily: DEFAULT_FONT_FAMILY },
    },
    format: "auto",
    quality: 0.92,
  };
}

const STORAGE_KEY = "app-screenshot-studio:v1";

/**
 * Görseller dataURL olarak megabaytlarca yer tutar ve localStorage kotasını
 * aşar; oturumlar arası yalnızca metin ve stil korunur.
 */
export function saveToStorage(project: Project) {
  if (typeof localStorage === "undefined") return;
  const light: Project = {
    ...project,
    slides: project.slides.map((s) => ({
      ...s,
      phoneImage: null,
      tabletImage: null,
      secondPhoneImage: null,
      secondTabletImage: null,
    })),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(light));
  } catch {
    // Kota dolu ya da özel mod; kaydetmemek çalışmayı engellemez.
  }
}

export function loadFromStorage(): Project | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Project;
    if (parsed.version !== 1 || !Array.isArray(parsed.slides)) return null;
    return migrate(parsed);
  } catch {
    return null;
  }
}

/** Eksik alanları varsayılanla doldurur; eski config dosyaları da açılsın. */
export function migrate(project: Project): Project {
  const base = createProject();
  return {
    ...base,
    ...project,
    slides: project.slides.length
      ? project.slides.map((s, i) => ({ ...createSlide(i + 1), ...s }))
      : base.slides,
    deviceIds: project.deviceIds?.length ? project.deviceIds : base.deviceIds,
    style: {
      ...base.style,
      ...project.style,
      background: { ...base.style.background, ...project.style?.background },
      text: { ...base.style.text, ...project.style?.text },
    },
  };
}

export function exportConfig(project: Project): Blob {
  return new Blob([JSON.stringify(project, null, 2)], {
    type: "application/json",
  });
}

export async function importConfig(file: File): Promise<Project> {
  const text = await file.text();
  const parsed = JSON.parse(text) as Project;
  if (parsed.version !== 1) throw new Error("Desteklenmeyen config sürümü");
  return migrate(parsed);
}
