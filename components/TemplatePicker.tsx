"use client";

import { useEffect, useMemo, useRef } from "react";
import { faCheck } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { resolveStyle } from "@/lib/background";
import type { Device } from "@/lib/devices";
import { imageForDevice, secondImageForDevice, type Project, type Slide } from "@/lib/project";
import { renderPoster, type StyleConfig } from "@/lib/render";
import { applyTemplate, TEMPLATES, type Template } from "@/lib/templates";

/**
 * Küçük resim posterin kendisiyle aynı motordan çıkar (renderPoster ölçek
 * bağımsızdır), yani kart tıklandığında olacak şeyi gösterir — mockup değil.
 */
const THUMB_W = 180;
const THUMB_MAX_H = 132;

export function TemplatePicker({
  project,
  device,
  slideIndex,
  images,
  fontTick,
  activeId,
  onPick,
}: {
  project: Project;
  device: Device;
  slideIndex: number;
  images: Map<string, HTMLImageElement>;
  fontTick: number;
  activeId: string | null;
  onPick: (template: Template) => void;
}) {
  const slide = project.slides[slideIndex];
  const fontFamily = project.style.text.fontFamily;

  // Şablon stilleri kullanıcının stilinden yalnızca fontu miras alır. Nesne
  // kimliğini sabitlemezsek her kaydıraç hareketinde altı tuval boşuna çizilir.
  const styles = useMemo(
    () =>
      TEMPLATES.map((template) =>
        resolveStyle(
          applyTemplate(template, fontFamily),
          project.slides,
          slideIndex,
          device.kind,
          images,
        ),
      ),
    [fontFamily, project.slides, slideIndex, device.kind, images],
  );

  if (!slide) return null;

  const src = imageForDevice(slide, device);
  const secondSrc = secondImageForDevice(project.slides, slideIndex, device);

  return (
    <div className="grid grid-cols-3 gap-2">
      {TEMPLATES.map((template, i) => (
        <Thumb
          key={template.id}
          template={template}
          device={device}
          slide={slide}
          style={styles[i]}
          image={src ? (images.get(src) ?? null) : null}
          secondImage={secondSrc ? (images.get(secondSrc) ?? null) : null}
          active={activeId === template.id}
          fontTick={fontTick}
          onPick={() => onPick(template)}
        />
      ))}
    </div>
  );
}

function Thumb({
  template,
  device,
  slide,
  style,
  image,
  secondImage,
  active,
  fontTick,
  onPick,
}: {
  template: Template;
  device: Device;
  slide: Slide;
  style: StyleConfig;
  image: HTMLImageElement | null;
  secondImage: HTMLImageElement | null;
  active: boolean;
  fontTick: number;
  onPick: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const height = Math.round(THUMB_W / device.nominalAspect);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    if (canvas.width !== THUMB_W) canvas.width = THUMB_W;
    if (canvas.height !== height) canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    renderPoster(ctx, {
      width: THUMB_W,
      height,
      device,
      image,
      secondImage,
      slide,
      style,
      // Panorama şablonu ancak bir çiftin parçasıyken kendini gösterir; tek
      // slayt varmış gibi çizersek cihaz ortalanır ve bölünme görünmez.
      slideIndex: 0,
      slideCount: 2,
    });
  }, [device, height, image, secondImage, slide, style, fontTick]);

  return (
    <button
      type="button"
      onClick={onPick}
      title={template.hint}
      className={`group rounded-lg border p-1 transition ${
        active
          ? "border-accent bg-accent/10"
          : "border-ink-700 hover:border-ink-600 hover:bg-ink-800/60"
      }`}
    >
      <span className="relative block">
        <canvas
          ref={ref}
          className="mx-auto block rounded"
          style={{ maxWidth: "100%", maxHeight: THUMB_MAX_H, width: "auto", height: "auto" }}
        />
        {active && (
          <span className="absolute right-1 top-1 grid h-4 w-4 place-items-center rounded-full bg-accent">
            <FontAwesomeIcon icon={faCheck} className="h-2 w-2 text-white" />
          </span>
        )}
      </span>
      <span
        className={`mt-1 block truncate text-[11px] font-medium ${
          active ? "text-white" : "text-ink-400 group-hover:text-neutral-300"
        }`}
      >
        {template.name}
      </span>
    </button>
  );
}
