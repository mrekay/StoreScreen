"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { getDevice } from "@/lib/devices";
import { renderPoster } from "@/lib/render";
import { resolveStyle } from "@/lib/background";
import { imageForDevice, secondImageForDevice, type Project } from "@/lib/project";

/** Retina'da keskin, ama 2×'in ötesinde bellek israfı. */
const MAX_DPR = 2;

export function Preview({
  project,
  deviceId,
  slideIndex,
  images,
  fontTick,
}: {
  project: Project;
  deviceId: string;
  slideIndex: number;
  images: Map<string, HTMLImageElement>;
  fontTick: number;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });

  const device = getDevice(deviceId);
  const size = device.sizes.find((s) => s.primary) ?? device.sizes[0];
  const aspect = size.w / size.h;

  // Tuvali sarmalayana sığdır: ölçüyü wrapper'dan al ki canvas'ın kendi
  // intrinsic boyutu ResizeObserver'ı tetikleyip döngü kurmasın.
  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const fit = () => {
      const { width, height } = wrap.getBoundingClientRect();
      if (!width || !height) return;
      const w = Math.min(width, height * aspect);
      setBox({ w: Math.floor(w), h: Math.floor(w / aspect) });
    };

    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [aspect]);

  const slide = project.slides[slideIndex];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !box.w || !slide) return;

    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const w = Math.round(box.w * dpr);
    const h = Math.round(box.h * dpr);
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
  }, [box, device, slide, slideIndex, images, project.style, project.slides, fontTick]);

  return (
    <div ref={wrapRef} className="grid h-full w-full place-items-center overflow-hidden p-2">
      {box.w > 0 && (
        <canvas
          ref={canvasRef}
          style={{ width: box.w, height: box.h }}
          className="rounded-xl shadow-[0_24px_60px_-15px_rgba(0,0,0,0.7)] ring-1 ring-white/5"
        />
      )}
    </div>
  );
}
