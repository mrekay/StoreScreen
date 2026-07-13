export type Platform = "ios" | "android";
export type Store = "appstore" | "googleplay";
export type Kind = "phone" | "tablet";

/** Ekran üstündeki kesitin biçimi. */
export type Cutout = "island" | "notch" | "punch" | "camera";

/** Mağazanın kabul ettiği tek bir piksel boyutu. */
export interface ExportSize {
  id: string;
  w: number;
  h: number;
  /** Mağazanın birincil olarak istediği boyut. */
  primary?: boolean;
}

/**
 * Çerçeve geometrisi. Tüm oranlar ekran genişliğine (screenW) görelidir,
 * `buttons.top` ve `buttons.length` ise ekran yüksekliğine görelidir.
 * Böylece çerçeve, hangi çözünürlükte çizilirse çizilsin aynı görünür.
 */
export interface Geometry {
  bezel: number;
  screenRadius: number;
  cutout: Cutout;
  cutoutW: number;
  cutoutH: number;
  cutoutTop: number;
  buttons: Array<{ side: "left" | "right"; top: number; length: number }>;
}

export interface Device {
  id: string;
  name: string;
  platform: Platform;
  store: Store;
  kind: Kind;
  sizes: ExportSize[];
  /** Ekran görüntüsü yüklenmediğinde kullanılacak en/boy oranı. */
  nominalAspect: number;
  geom: Geometry;
}

const iosPhoneButtons: Geometry["buttons"] = [
  { side: "left", top: 0.125, length: 0.035 },
  { side: "left", top: 0.18, length: 0.065 },
  { side: "left", top: 0.262, length: 0.065 },
  { side: "right", top: 0.225, length: 0.105 },
];

const androidPhoneButtons: Geometry["buttons"] = [
  { side: "right", top: 0.15, length: 0.07 },
  { side: "right", top: 0.24, length: 0.115 },
];

const tabletButtons: Geometry["buttons"] = [
  { side: "right", top: 0.05, length: 0.06 },
  { side: "right", top: 0.13, length: 0.06 },
];

export const DEVICES: Device[] = [
  {
    id: "iphone-69",
    name: 'iPhone 6.9"',
    platform: "ios",
    store: "appstore",
    kind: "phone",
    sizes: [
      { id: "1320x2868", w: 1320, h: 2868, primary: true },
      { id: "1290x2796", w: 1290, h: 2796 },
    ],
    nominalAspect: 1320 / 2868,
    geom: {
      bezel: 0.028,
      screenRadius: 0.128,
      cutout: "island",
      cutoutW: 0.29,
      cutoutH: 0.085,
      cutoutTop: 0.026,
      buttons: iosPhoneButtons,
    },
  },
  {
    id: "iphone-65",
    name: 'iPhone 6.5"',
    platform: "ios",
    store: "appstore",
    kind: "phone",
    sizes: [
      { id: "1284x2778", w: 1284, h: 2778, primary: true },
      { id: "1242x2688", w: 1242, h: 2688 },
    ],
    nominalAspect: 1284 / 2778,
    geom: {
      bezel: 0.032,
      screenRadius: 0.095,
      cutout: "notch",
      cutoutW: 0.505,
      cutoutH: 0.072,
      cutoutTop: 0,
      buttons: iosPhoneButtons,
    },
  },
  {
    id: "ipad-13",
    name: 'iPad 13"',
    platform: "ios",
    store: "appstore",
    kind: "tablet",
    sizes: [{ id: "2064x2752", w: 2064, h: 2752, primary: true }],
    nominalAspect: 2064 / 2752,
    geom: {
      bezel: 0.036,
      screenRadius: 0.022,
      cutout: "camera",
      cutoutW: 0.014,
      cutoutH: 0.014,
      cutoutTop: 0,
      buttons: tabletButtons,
    },
  },
  {
    id: "ipad-11",
    name: 'iPad 11"',
    platform: "ios",
    store: "appstore",
    kind: "tablet",
    sizes: [{ id: "1668x2388", w: 1668, h: 2388, primary: true }],
    nominalAspect: 1668 / 2388,
    geom: {
      bezel: 0.042,
      screenRadius: 0.026,
      cutout: "camera",
      cutoutW: 0.016,
      cutoutH: 0.016,
      cutoutTop: 0,
      buttons: tabletButtons,
    },
  },
  {
    id: "android-phone",
    name: "Android Telefon",
    platform: "android",
    store: "googleplay",
    kind: "phone",
    sizes: [{ id: "1080x1920", w: 1080, h: 1920, primary: true }],
    nominalAspect: 1080 / 1920,
    geom: {
      bezel: 0.024,
      screenRadius: 0.09,
      cutout: "punch",
      cutoutW: 0.055,
      cutoutH: 0.055,
      cutoutTop: 0.028,
      buttons: androidPhoneButtons,
    },
  },
  {
    id: "android-tablet-7",
    name: 'Android Tablet 7"',
    platform: "android",
    store: "googleplay",
    kind: "tablet",
    sizes: [{ id: "1080x1920", w: 1080, h: 1920, primary: true }],
    nominalAspect: 1080 / 1920,
    geom: {
      bezel: 0.045,
      screenRadius: 0.03,
      cutout: "punch",
      cutoutW: 0.03,
      cutoutH: 0.03,
      cutoutTop: 0.018,
      buttons: tabletButtons,
    },
  },
  {
    id: "android-tablet-10",
    name: 'Android Tablet 10"',
    platform: "android",
    store: "googleplay",
    kind: "tablet",
    sizes: [{ id: "1600x2560", w: 1600, h: 2560, primary: true }],
    nominalAspect: 1600 / 2560,
    geom: {
      bezel: 0.05,
      screenRadius: 0.028,
      cutout: "punch",
      cutoutW: 0.028,
      cutoutH: 0.028,
      cutoutTop: 0.016,
      buttons: tabletButtons,
    },
  },
];

export const DEVICE_BY_ID = new Map(DEVICES.map((d) => [d.id, d]));

export function getDevice(id: string): Device {
  const d = DEVICE_BY_ID.get(id);
  if (!d) throw new Error(`Bilinmeyen cihaz: ${id}`);
  return d;
}

export const STORE_LABELS: Record<Store, string> = {
  appstore: "App Store",
  googleplay: "Google Play",
};

/** Google Play, alfa kanalı olmayan görsel ister; PNG yerine JPEG güvenli seçim. */
export function recommendedFormat(store: Store): "png" | "jpeg" {
  return store === "googleplay" ? "jpeg" : "png";
}

export interface FrameColor {
  id: string;
  name: string;
  /** Gövde gradyanı için açıktan koyuya duraklar. */
  body: [string, string, string];
  /** Ekran çevresindeki siyah çerçeve. */
  bezel: string;
}

export const FRAME_COLORS: FrameColor[] = [
  {
    id: "graphite",
    name: "Grafit",
    body: ["#6b6f76", "#3a3d42", "#24262a"],
    bezel: "#0b0b0d",
  },
  {
    id: "silver",
    name: "Gümüş",
    body: ["#e8eaed", "#b9bec6", "#8a9099"],
    bezel: "#101013",
  },
  {
    id: "midnight",
    name: "Gece Yarısı",
    body: ["#3c4351", "#232833", "#14171e"],
    bezel: "#08090c",
  },
  {
    id: "gold",
    name: "Altın",
    body: ["#f2e2c4", "#d9bd8e", "#b0925f"],
    bezel: "#100e0a",
  },
];

export const FRAME_COLOR_BY_ID = new Map(FRAME_COLORS.map((c) => [c.id, c]));
