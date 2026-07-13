import { DEFAULT_FONT_FAMILY } from "./fonts";
import {
  DEFAULT_STYLE,
  type BackgroundStyle,
  type StyleConfig,
  type TextStyle,
} from "./render";

export interface Template {
  id: string;
  name: string;
  /** Şablonun ne yaptığını tek cümleyle anlatır; kartın tooltip'i olur. */
  hint: string;
  style: StyleConfig;
}

type StylePatch = Partial<Omit<StyleConfig, "text" | "background">> & {
  text?: Partial<TextStyle>;
  background?: Partial<BackgroundStyle>;
};

/**
 * Şablon stilin tamamını belirler. Yalnızca dokunduğu alanları yamalamak, önceki
 * şablonun artıklarını (eğim, ikinci cihaz, panorama…) taşır; ortaya hiçbir
 * şablona benzemeyen bir kompozisyon çıkar.
 */
function build(id: string, name: string, hint: string, patch: StylePatch): Template {
  return {
    id,
    name,
    hint,
    style: {
      ...DEFAULT_STYLE,
      ...patch,
      text: { ...DEFAULT_STYLE.text, fontFamily: DEFAULT_FONT_FAMILY, ...patch.text },
      background: { ...DEFAULT_STYLE.background, ...patch.background },
    },
  };
}

export const TEMPLATES: Template[] = [
  build("vitrin", "Vitrin", "Renkler ekran görüntüsünden gelir; cihaz ortada, metin üstte.", {
    backgroundMode: "auto",
    background: { type: "linear", from: "#6366f1", to: "#22d3ee", angle: 160 },
  }),

  build("sade", "Sade", "Açık zemin, koyu metin, gümüş çerçeve.", {
    backgroundMode: "manual",
    background: { type: "linear", from: "#f8fafc", to: "#dbe2ea", angle: 165 },
    text: { color: "#0f172a", subtitleColor: "#64748b" },
    frameColorId: "silver",
    shadow: 0.28,
    padding: 0.095,
  }),

  build("gece", "Gece", "Derin koyu zemin; metin altta, ışık cihazın üstünde.", {
    backgroundMode: "manual",
    background: { type: "radial", from: "#3730a3", to: "#020617", angle: 160 },
    layout: "text-bottom",
    text: { color: "#ffffff", subtitleColor: "#a5b4fc" },
    frameColorId: "midnight",
    shadow: 0.75,
    // 1'in üstündeki her ölçek cihazı alanından iki yana taşırır; alttaki
    // metnin üstüne binmemesi için taşan payı yukarı al.
    deviceScale: 1.05,
    deviceOffsetY: -0.02,
    padding: 0.08,
  }),

  build("akis", "Akış", "Renkler ilk slayttan son slayda doğru yavaşça kayar.", {
    backgroundMode: "across",
    background: { type: "linear", angle: 150 },
    deviceRotation: -6,
    deviceScale: 0.97,
    padding: 0.085,
  }),

  build("ikili", "İkili", "İki cihaz: biri düz ve önde, diğeri eğik ve arkada.", {
    backgroundMode: "auto",
    dualDevice: true,
    dualSpread: 0.34,
    dualScale: 0.86,
    dualRotation: 14,
    deviceScale: 1.12,
    padding: 0.07,
  }),

  build("panorama", "Panorama", "Eğik cihaz iki slayta bölünür; arka plan kesintisiz akar.", {
    backgroundMode: "across",
    panorama: true,
    panoramaSpread: 0.5,
    deviceRotation: -10,
    // İri cihaz panoramanın bütün meselesi, ama ölçek taşmayı iki yana dağıtır:
    // aşağı kaydırmazsak üstteki alt başlığın üzerine biner.
    deviceScale: 1.1,
    deviceOffsetY: 0.045,
    padding: 0.07,
  }),
];

/**
 * Şablon düzeni, rengi ve cihaz yerleşimini kurar; font ayrı bir eksendir ve
 * kullanıcının seçimi korunur.
 */
export function applyTemplate(template: Template, fontFamily: string): StyleConfig {
  return {
    ...template.style,
    text: { ...template.style.text, fontFamily },
  };
}

/**
 * Stilin kimliği — fontFamily hariç, çünkü şablon onu belirlemez. Alan listesi
 * elle yazılır: JSON.stringify anahtar sırasına bağlıdır ve içe aktarılan bir
 * config dosyasında sıra farklı olabilir.
 */
function styleKey(s: StyleConfig): string {
  return [
    s.backgroundMode,
    s.background.type,
    s.background.from,
    s.background.to,
    s.background.angle,
    s.layout,
    s.padding,
    s.deviceScale,
    s.deviceOffsetX,
    s.deviceOffsetY,
    s.deviceRotation,
    s.dualDevice,
    s.dualSpread,
    s.dualScale,
    s.dualRotation,
    s.panorama,
    s.panoramaSpread,
    s.frameColorId,
    s.shadow,
    s.showFrame,
    s.screenFit,
    s.text.headlineSize,
    s.text.subtitleSize,
    s.text.headlineWeight,
    s.text.subtitleWeight,
    s.text.color,
    s.text.subtitleColor,
    s.text.align,
    s.text.lineHeight,
  ].join("|");
}

/**
 * Geçerli stile birebir uyan şablon; yoksa null. Ayrı bir "seçili şablon"
 * durumu tutmaktansa stilden türetmek doğrusu: kullanıcı bir kaydıracı
 * oynattığı anda seçim kendiliğinden düşer.
 */
export function matchTemplate(style: StyleConfig): string | null {
  const key = styleKey(style);
  return TEMPLATES.find((t) => styleKey(t.style) === key)?.id ?? null;
}
