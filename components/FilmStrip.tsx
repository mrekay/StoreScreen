"use client";

import { useEffect, useRef } from "react";
import { getDevice } from "@/lib/devices";
import { renderPoster } from "@/lib/render";
import { resolveStyle } from "@/lib/background";
import { imageForDevice, secondImageForDevice, type Project } from "@/lib/project";

const STRIP_HEIGHT = 132;
const DPR = 1.5;

/**
 * Slaytları mağazadaki gibi yan yana gösterir. Panorama ve "geçişli" renk modu
 * ancak komşu slaytlarla birlikte anlam kazanır; tek tek bakarak ayarlanamaz.
 */
export function FilmStrip({
  project,
  deviceId,
  images,
  fontTick,
  activeSlide,
  onSelect,
}: {
  project: Project;
  deviceId: string;
  images: Map<string, HTMLImageElement>;
  fontTick: number;
  activeSlide: number;
  onSelect: (index: number) => void;
}) {
  const device = getDevice(deviceId);
  const size = device.sizes.find((s) => s.primary) ?? device.sizes[0];
  const aspect = size.w / size.h;
  const cssW = Math.round(STRIP_HEIGHT * aspect);

  // Panoramada slaytlar bitişik durmalı, yoksa bölünen cihaz birleşmiş görünmez.
  const gap = project.style.panorama ? "gap-0" : "gap-1.5";

  return (
    <div
      className={`scroll-thin flex shrink-0 items-center ${gap} overflow-x-auto border-t border-ink-800 px-4 py-3`}
    >
      {project.slides.map((_, i) => (
        <button
          key={project.slides[i].id}
          type="button"
          onClick={() => onSelect(i)}
          className={`shrink-0 overflow-hidden transition ${
            project.style.panorama ? "rounded-none" : "rounded-md"
          } ${
            i === activeSlide
              ? "ring-2 ring-accent"
              : "opacity-70 ring-1 ring-white/10 hover:opacity-100"
          }`}
          style={{ width: cssW, height: STRIP_HEIGHT }}
          title={`Slayt ${i + 1}`}
        >
          <StripCanvas
            project={project}
            deviceId={deviceId}
            slideIndex={i}
            images={images}
            fontTick={fontTick}
            cssW={cssW}
          />
        </button>
      ))}
    </div>
  );
}

function StripCanvas({
  project,
  deviceId,
  slideIndex,
  images,
  fontTick,
  cssW,
}: {
  project: Project;
  deviceId: string;
  slideIndex: number;
  images: Map<string, HTMLImageElement>;
  fontTick: number;
  cssW: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const device = getDevice(deviceId);
  const slide = project.slides[slideIndex];

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !slide) return;

    const w = Math.round(cssW * DPR);
    const h = Math.round(STRIP_HEIGHT * DPR);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const src = imageForDevice(slide, device);
    const secondSrc = secondImageForDevice(project.slides, slideIndex, device);
    renderPoster(ctx, {
      width: w,
      height: h,
      device,
      image: src ? (images.get(src) ?? null) : null,
      secondImage: secondSrc ? (images.get(secondSrc) ?? null) : null,
      slide,
      style: resolveStyle(project.style, project.slides, slideIndex, device.kind, images),
      slideIndex,
      slideCount: project.slides.length,
    });
  }, [cssW, device, slide, slideIndex, images, project.style, project.slides, fontTick]);

  return <canvas ref={ref} style={{ width: cssW, height: STRIP_HEIGHT }} className="block" />;
}
