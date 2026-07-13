import JSZip from "jszip";
import { getDevice, recommendedFormat, STORE_LABELS, type Device } from "./devices";
import { renderToCanvas } from "./render";
import {
  imageForDevice,
  secondImageForDevice,
  IMAGE_SLOTS,
  type ExportFormat,
  type Project,
} from "./project";
import { resolveStyle } from "./background";
import { ensureAllFontsLoaded } from "./fonts";

export interface Progress {
  done: number;
  total: number;
  label: string;
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Görsel yüklenemedi"));
    img.src = src;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Görsel kodlanamadı"))),
      type,
      quality,
    );
  });
}

function resolveFormat(format: ExportFormat, device: Device): "png" | "jpeg" {
  return format === "auto" ? recommendedFormat(device.store) : format;
}

/** Dosya adlarında sorun çıkaran karakterleri (özellikle inç tırnağı) temizler. */
function slug(text: string): string {
  return text
    .replace(/["'`]/g, "")
    .replace(/[^\p{L}\p{N}.-]+/gu, "-")
    .replace(/^-+|-+$/g, "");
}

/** Tarayıcının ana iş parçacığını serbest bırakır; ilerleme çubuğu donmasın. */
const yieldToUI = () => new Promise((r) => setTimeout(r, 0));

/** Projedeki her benzersiz dataURL'i bir kez çözer. */
async function preloadImages(project: Project): Promise<Map<string, HTMLImageElement>> {
  const srcs = new Set<string>();
  for (const slide of project.slides) {
    for (const slot of IMAGE_SLOTS) {
      const src = slide[slot];
      if (src) srcs.add(src);
    }
  }
  const entries = await Promise.all(
    [...srcs].map(async (src) => [src, await loadImage(src)] as const),
  );
  return new Map(entries);
}

export async function exportZip(
  project: Project,
  onProgress?: (p: Progress) => void,
): Promise<Blob> {
  await ensureAllFontsLoaded([project.style.text.fontFamily]);

  const devices = project.deviceIds.map(getDevice);
  const total = devices.reduce(
    (sum, d) => sum + d.sizes.length * project.slides.length,
    0,
  );
  if (total === 0) throw new Error("Dışa aktarılacak bir şey yok");

  const images = await preloadImages(project);
  const zip = new JSZip();
  let done = 0;

  for (const device of devices) {
    const type = resolveFormat(project.format, device);
    const mime = type === "png" ? "image/png" : "image/jpeg";
    const ext = type === "png" ? "png" : "jpg";

    for (const size of device.sizes) {
      const folder = `${slug(STORE_LABELS[device.store])}/${slug(device.name)}-${size.w}x${size.h}`;

      for (const [index, slide] of project.slides.entries()) {
        const src = imageForDevice(slide, device);
        const secondSrc = secondImageForDevice(project.slides, index, device);
        const canvas = renderToCanvas({
          width: size.w,
          height: size.h,
          device,
          image: src ? (images.get(src) ?? null) : null,
          secondImage: secondSrc ? (images.get(secondSrc) ?? null) : null,
          slide,
          style: resolveStyle(project.style, project.slides, index, device.kind, images),
          slideIndex: index,
          slideCount: project.slides.length,
        });

        const blob = await canvasToBlob(canvas, mime, project.quality);
        zip.file(`${folder}/${String(index + 1).padStart(2, "0")}.${ext}`, blob);

        // Büyük tuvaller (2064×2752 ≈ 22 MB) hemen serbest bırakılmalı.
        canvas.width = 0;
        canvas.height = 0;

        done++;
        onProgress?.({
          done,
          total,
          label: `${device.name} · ${size.w}×${size.h} · ${index + 1}/${project.slides.length}`,
        });
        await yieldToUI();
      }
    }
  }

  return zip.generateAsync({ type: "blob" });
}

export async function exportSingle(
  project: Project,
  deviceId: string,
  slideIndex: number,
): Promise<{ blob: Blob; filename: string }> {
  await ensureAllFontsLoaded([project.style.text.fontFamily]);

  const device = getDevice(deviceId);
  const size = device.sizes.find((s) => s.primary) ?? device.sizes[0];
  const slide = project.slides[slideIndex];
  const src = imageForDevice(slide, device);
  const secondSrc = secondImageForDevice(project.slides, slideIndex, device);

  // "across" modu ilk ve son slaydın paletine bakar; tek slayt yetmez.
  const images = await preloadImages(project);

  const canvas = renderToCanvas({
    width: size.w,
    height: size.h,
    device,
    image: src ? (images.get(src) ?? null) : null,
    secondImage: secondSrc ? (images.get(secondSrc) ?? null) : null,
    slide,
    style: resolveStyle(project.style, project.slides, slideIndex, device.kind, images),
    slideIndex,
    slideCount: project.slides.length,
  });

  const type = resolveFormat(project.format, device);
  const mime = type === "png" ? "image/png" : "image/jpeg";
  const ext = type === "png" ? "png" : "jpg";
  const blob = await canvasToBlob(canvas, mime, project.quality);

  canvas.width = 0;
  canvas.height = 0;

  return {
    blob,
    filename: `${slug(device.name)}-${size.w}x${size.h}-${String(slideIndex + 1).padStart(2, "0")}.${ext}`,
  };
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Tarayıcı indirmeyi kuyruğa alana kadar URL yaşamalı.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Seçili cihazların üreteceği toplam dosya sayısı — export butonunun altına yazılır. */
export function countOutputs(project: Project): number {
  return project.deviceIds
    .map(getDevice)
    .reduce((sum, d) => sum + d.sizes.length * project.slides.length, 0);
}
