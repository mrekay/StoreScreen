"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { faAndroid, faApple, faGooglePlay } from "@fortawesome/free-brands-svg-icons";
import {
  faCircleExclamation,
  faCloudArrowUp,
  faFileArrowDown,
  faFileExport,
  faFileImport,
  faFileZipper,
  faMobileScreenButton,
  faPlus,
  faRotate,
  faSpinner,
  faTabletScreenButton,
  faTrashCan,
  faTriangleExclamation,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { DEVICES, STORE_LABELS, getDevice, type Kind, type Store } from "@/lib/devices";
import { ensureFontLoaded } from "@/lib/fonts";
import { extractPalette } from "@/lib/palette";
import { resolveStyle } from "@/lib/background";
import { applyTemplate, type Template } from "@/lib/templates";
import type {
  BackgroundMode,
  BackgroundStyle,
  StyleConfig,
  TextStyle,
} from "@/lib/render";
import {
  createProject,
  createSlide,
  exportConfig,
  hasImageForKind,
  imageForKind,
  IMAGE_SLOTS,
  importConfig,
  loadFromStorage,
  placeImages,
  saveToStorage,
  slotFor,
  type ExportFormat,
  type ImageSlot,
  type Project,
  type Slide,
} from "@/lib/project";
import {
  countOutputs,
  downloadBlob,
  exportSingle,
  exportZip,
  loadImage,
  type Progress,
} from "@/lib/export";
import { FilmStrip } from "./FilmStrip";
import { Preview } from "./Preview";
import { StylePanel } from "./StylePanel";
import { Button, Checkbox } from "./ui";

function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error(`${file.name} okunamadı`));
    reader.readAsDataURL(file);
  });
}

/** Aktif slaydın tek bir görsel yuvası: önizleme, değiştir, kaldır. */
function SlotRow({
  label,
  icon,
  src,
  emptyText,
  onPick,
  onClear,
}: {
  label: string;
  icon: IconDefinition;
  src: string | null;
  emptyText: string;
  onPick: () => void;
  onClear: () => void;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-ink-700 bg-ink-900 px-2 py-1.5">
      <span className="grid h-10 w-7 shrink-0 place-items-center overflow-hidden rounded border border-ink-700 bg-ink-950">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="h-full w-full object-cover" />
        ) : (
          <FontAwesomeIcon icon={icon} className="h-3.5 w-3.5 text-ink-600" />
        )}
      </span>

      <span className="min-w-0 flex-1">
        <span className="block truncate text-xs font-medium text-neutral-200">{label}</span>
        <span className="block truncate text-[11px] text-ink-400">
          {src ? "yüklendi" : emptyText}
        </span>
      </span>

      <button
        type="button"
        onClick={onPick}
        title={src ? "Görseli değiştir" : "Görsel seç"}
        className="shrink-0 rounded px-1.5 py-1 text-ink-400 transition hover:text-white"
      >
        <FontAwesomeIcon icon={src ? faRotate : faPlus} className="h-3 w-3" />
      </button>

      {src && (
        <button
          type="button"
          onClick={onClear}
          title="Görseli kaldır"
          className="shrink-0 rounded px-1.5 py-1 text-ink-400 transition hover:text-red-400"
        >
          <FontAwesomeIcon icon={faTrashCan} className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

export function Studio() {
  const [project, setProject] = useState<Project>(createProject);
  const [activeSlide, setActiveSlide] = useState(0);
  const [previewDeviceId, setPreviewDeviceId] = useState("iphone-69");
  const [images, setImages] = useState<Map<string, HTMLImageElement>>(new Map());
  const [progress, setProgress] = useState<Progress | null>(null);
  const [fontTick, setFontTick] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const phoneInput = useRef<HTMLInputElement>(null);
  const tabletInput = useRef<HTMLInputElement>(null);
  const configInput = useRef<HTMLInputElement>(null);
  // Tek gizli input dört yuvaya da hizmet eder; hangisi olduğunu ref taşır.
  const slotInput = useRef<HTMLInputElement>(null);
  const slotTarget = useRef<ImageSlot>("phoneImage");

  const previewDevice = getDevice(
    project.deviceIds.includes(previewDeviceId) ? previewDeviceId : (project.deviceIds[0] ?? "iphone-69"),
  );

  /* Kalıcılık ------------------------------------------------------------- */

  useEffect(() => {
    const saved = loadFromStorage();
    if (saved) setProject(saved);
  }, []);

  useEffect(() => {
    const id = setTimeout(() => saveToStorage(project), 400);
    return () => clearTimeout(id);
  }, [project]);

  /* Görsel ve font hazırlığı ---------------------------------------------- */

  useEffect(() => {
    // Aynı dataURL birden çok yuvada olabilir; her birini bir kez çöz.
    const missing = [
      ...new Set(
        project.slides
          .flatMap((s) => IMAGE_SLOTS.map((slot) => s[slot]))
          .filter((src): src is string => !!src && !images.has(src)),
      ),
    ];
    if (!missing.length) return;

    let cancelled = false;
    Promise.all(missing.map(async (src) => [src, await loadImage(src)] as const))
      .then((entries) => {
        if (cancelled) return;
        setImages((prev) => {
          const next = new Map(prev);
          for (const [src, img] of entries) next.set(src, img);
          return next;
        });
      })
      .catch(() => setError("Bir görsel yüklenemedi."));

    return () => {
      cancelled = true;
    };
  }, [project.slides, images]);

  // Canvas fontu kendi indirmez; yüklenince yeniden çizmek için sayacı artır.
  useEffect(() => {
    let cancelled = false;
    ensureFontLoaded(project.style.text.fontFamily).then(() => {
      if (!cancelled) setFontTick((n) => n + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [project.style.text.fontFamily]);

  useEffect(() => {
    if (project.deviceIds.length && !project.deviceIds.includes(previewDeviceId)) {
      setPreviewDeviceId(project.deviceIds[0]);
    }
  }, [project.deviceIds, previewDeviceId]);

  useEffect(() => {
    if (activeSlide >= project.slides.length) setActiveSlide(project.slides.length - 1);
  }, [project.slides.length, activeSlide]);

  /* Güncelleyiciler -------------------------------------------------------- */

  const setStyle = useCallback(
    (patch: Partial<StyleConfig>) =>
      setProject((p) => ({ ...p, style: { ...p.style, ...patch } })),
    [],
  );

  const setText = useCallback(
    (patch: Partial<TextStyle>) =>
      setProject((p) => ({ ...p, style: { ...p.style, text: { ...p.style.text, ...patch } } })),
    [],
  );

  const setBg = useCallback(
    (patch: Partial<BackgroundStyle>) =>
      setProject((p) => ({
        ...p,
        style: { ...p.style, background: { ...p.style.background, ...patch } },
      })),
    [],
  );

  const updateSlide = useCallback(
    (index: number, patch: Partial<Slide>) =>
      setProject((p) => ({
        ...p,
        slides: p.slides.map((s, i) => (i === index ? { ...s, ...patch } : s)),
      })),
    [],
  );

  const toggleDevice = useCallback(
    (id: string, on: boolean) =>
      setProject((p) => ({
        ...p,
        deviceIds: on ? [...p.deviceIds, id] : p.deviceIds.filter((d) => d !== id),
      })),
    [],
  );

  /* Dosya alma ------------------------------------------------------------- */

  const addFiles = useCallback(
    async (files: File[], kind: Kind) => {
      const accepted = files.filter((f) => f.type.startsWith("image/"));
      if (!accepted.length) {
        setError("Yalnızca görsel dosyaları kabul ediliyor (PNG, JPEG, WebP).");
        return;
      }
      setError(null);

      try {
        const urls = await Promise.all(accepted.map(readAsDataURL));
        const { slides, firstIndex } = placeImages(project.slides, urls, slotFor(kind));
        setProject((p) => ({ ...p, slides }));

        // Yükleme sonrası ilk dolan slayda atla. Aksi halde dosya başka bir
        // slayda düşer, ekrandaki poster hiç değişmez ve görsel yutulmuş görünür.
        if (firstIndex >= 0) setActiveSlide(firstIndex);

        // Aynı sebeple: önizlemede telefon dururken tablet yüklersen değişen
        // şeyi göremezsin. Seçili cihazlar arasında o aileden biri varsa geç.
        if (previewDevice.kind !== kind) {
          const match = project.deviceIds.find((id) => getDevice(id).kind === kind);
          if (match) setPreviewDeviceId(match);
        }
        // Arka plan "otomatik" ya da "geçişli" modda zaten yeni görsellere uyar.
      } catch {
        setError("Dosyalar okunamadı.");
      }
    },
    [project.slides, project.deviceIds, previewDevice.kind],
  );

  /** Aktif slaydın tek bir yuvasını değiştirir ya da boşaltır. */
  const setSlot = useCallback(
    (slot: ImageSlot, url: string | null) => {
      setProject((p) => ({
        ...p,
        slides: p.slides.map((s, i) => (i === activeSlide ? { ...s, [slot]: url } : s)),
      }));
    },
    [activeSlide],
  );

  const pickSlot = useCallback((slot: ImageSlot) => {
    slotTarget.current = slot;
    slotInput.current?.click();
  }, []);

  const autoPalette = useCallback(async () => {
    const slide = project.slides[activeSlide];
    const src = slide && imageForKind(slide, previewDevice.kind);
    if (!src) return;
    const img = images.get(src) ?? (await loadImage(src));
    const { from, to } = extractPalette(img);
    setBg({ type: "linear", from, to });
  }, [project.slides, activeSlide, previewDevice.kind, images, setBg]);

  // Manuel'e geçerken o an ekranda duran renkleri dondur; aksi halde kullanıcı
  // beğendiği otomatik paleti kaybeder ve varsayılana geri döner.
  const setBackgroundMode = useCallback(
    (mode: BackgroundMode) =>
      setProject((p) => {
        if (mode !== "manual" || p.style.backgroundMode === "manual") {
          return { ...p, style: { ...p.style, backgroundMode: mode } };
        }
        const resolved = resolveStyle(
          p.style,
          p.slides,
          activeSlide,
          previewDevice.kind,
          images,
        );
        return {
          ...p,
          style: { ...p.style, backgroundMode: "manual", background: resolved.background },
        };
      }),
    [activeSlide, previewDevice.kind, images],
  );

  const applyTemplateStyle = useCallback(
    (template: Template) =>
      setProject((p) => ({ ...p, style: applyTemplate(template, p.style.text.fontFamily) })),
    [],
  );

  /* Dışa aktarma ----------------------------------------------------------- */

  const outputs = useMemo(() => countOutputs(project), [project]);

  const handleExportZip = useCallback(async () => {
    if (!project.deviceIds.length) {
      setError("En az bir cihaz seç.");
      return;
    }
    setError(null);
    setProgress({ done: 0, total: outputs, label: "Hazırlanıyor…" });
    try {
      const blob = await exportZip(project, setProgress);
      downloadBlob(blob, "app-screenshots.zip");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Dışa aktarma başarısız.");
    } finally {
      setProgress(null);
    }
  }, [project, outputs]);

  const handleExportSingle = useCallback(async () => {
    setError(null);
    try {
      const { blob, filename } = await exportSingle(project, previewDevice.id, activeSlide);
      downloadBlob(blob, filename);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Dışa aktarma başarısız.");
    }
  }, [project, previewDevice.id, activeSlide]);

  /* Türetilmiş durum ------------------------------------------------------- */

  const slide = project.slides[activeSlide] ?? project.slides[0];

  const grouped = useMemo(() => {
    const map = new Map<Store, typeof DEVICES>();
    for (const d of DEVICES) map.set(d.store, [...(map.get(d.store) ?? []), d]);
    return [...map.entries()];
  }, []);

  // Tablet seçili ama tablet görseli yoksa, telefon görseli tablet çerçevesinde
  // yanlış oranla görünür — sessizce kabul etmek yerine söyle.
  const tabletWarning =
    project.deviceIds.some((id) => getDevice(id).kind === "tablet") &&
    project.slides.some((s) => s.phoneImage) &&
    !hasImageForKind(project.slides, "tablet");

  return (
    <div
      className="flex h-screen flex-col bg-ink-950"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        void addFiles([...e.dataTransfer.files], previewDevice.kind);
      }}
    >
      <header className="flex shrink-0 items-center justify-between border-b border-ink-800 px-5 py-3">
        <div className="flex items-baseline gap-3">
          <h1 className="text-sm font-semibold tracking-tight text-white">
            App Screenshot Studio
          </h1>
          <p className="hidden text-xs text-ink-400 sm:block">
            iPhone · iPad · Android telefon · Android tablet — her şey tarayıcında
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={configInput}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              try {
                setProject(await importConfig(file));
                setActiveSlide(0);
                setError(null);
              } catch {
                setError("Config dosyası okunamadı.");
              }
              e.target.value = "";
            }}
          />
          <Button onClick={() => configInput.current?.click()}>
            <FontAwesomeIcon icon={faFileImport} className="h-3.5 w-3.5" />
            Config yükle
          </Button>
          <Button onClick={() => downloadBlob(exportConfig(project), "screenshot-config.json")}>
            <FontAwesomeIcon icon={faFileExport} className="h-3.5 w-3.5" />
            Config indir
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Sol: yükleme, slaytlar, cihaz seçimi */}
        <aside className="scroll-thin flex w-64 shrink-0 flex-col overflow-y-auto border-r border-ink-800">
          <div className="space-y-2 border-b border-ink-800 p-4">
            <input
              ref={phoneInput}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                void addFiles([...(e.target.files ?? [])], "phone");
                e.target.value = "";
              }}
            />
            <input
              ref={tabletInput}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                void addFiles([...(e.target.files ?? [])], "tablet");
                e.target.value = "";
              }}
            />
            <input
              ref={slotInput}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                if (!file.type.startsWith("image/")) {
                  setError("Yalnızca görsel dosyaları kabul ediliyor (PNG, JPEG, WebP).");
                  return;
                }
                try {
                  setError(null);
                  setSlot(slotTarget.current, await readAsDataURL(file));
                } catch {
                  setError("Dosya okunamadı.");
                }
              }}
            />
            <button
              type="button"
              onClick={() => phoneInput.current?.click()}
              className="grid w-full place-items-center gap-1 rounded-xl border-2 border-dashed border-ink-700 px-3 py-5 text-center transition hover:border-accent/60 hover:bg-accent/5"
            >
              <FontAwesomeIcon icon={faMobileScreenButton} className="h-5 w-5 text-ink-400" />
              <span className="text-xs font-medium text-neutral-300">Telefon görselleri</span>
              <span className="text-[11px] text-ink-400">iPhone · Android telefon</span>
            </button>
            <button
              type="button"
              onClick={() => tabletInput.current?.click()}
              className="grid w-full place-items-center gap-1 rounded-xl border-2 border-dashed border-ink-700 px-3 py-5 text-center transition hover:border-accent/60 hover:bg-accent/5"
            >
              <FontAwesomeIcon icon={faTabletScreenButton} className="h-5 w-5 text-ink-400" />
              <span className="text-xs font-medium text-neutral-300">Tablet görselleri</span>
              <span className="text-[11px] text-ink-400">iPad · Android tablet</span>
            </button>
            <p className="pt-1 text-[11px] leading-relaxed text-ink-400">
              Dosyalar boş yuvası olan ilk slayttan itibaren dağıtılır ve o slayda
              atlanır. Sürükleyip bıraktığında aktif cihazın ailesine eklenir.
            </p>
          </div>

          {slide && (
            <div className="space-y-1.5 border-b border-ink-800 p-4">
              <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400">
                Slayt {activeSlide + 1} görselleri
              </h2>

              <SlotRow
                label="Telefon"
                icon={faMobileScreenButton}
                src={slide.phoneImage}
                emptyText="boş"
                onPick={() => pickSlot("phoneImage")}
                onClear={() => setSlot("phoneImage", null)}
              />
              <SlotRow
                label="Tablet"
                icon={faTabletScreenButton}
                src={slide.tabletImage}
                emptyText="boş"
                onPick={() => pickSlot("tabletImage")}
                onClear={() => setSlot("tabletImage", null)}
              />

              {project.style.dualDevice && (
                <>
                  <p className="pb-0.5 pt-2.5 text-[11px] font-medium text-neutral-400">
                    Arkadaki ikinci cihaz
                  </p>
                  <SlotRow
                    label="Telefon"
                    icon={faMobileScreenButton}
                    src={slide.secondPhoneImage}
                    emptyText="sonraki slayt"
                    onPick={() => pickSlot("secondPhoneImage")}
                    onClear={() => setSlot("secondPhoneImage", null)}
                  />
                  <SlotRow
                    label="Tablet"
                    icon={faTabletScreenButton}
                    src={slide.secondTabletImage}
                    emptyText="sonraki slayt"
                    onPick={() => pickSlot("secondTabletImage")}
                    onClear={() => setSlot("secondTabletImage", null)}
                  />
                </>
              )}
            </div>
          )}

          <div className="border-b border-ink-800 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400">
                Slaytlar
              </h2>
              <button
                type="button"
                onClick={() =>
                  setProject((p) => ({ ...p, slides: [...p.slides, createSlide(p.slides.length + 1)] }))
                }
                className="text-ink-400 transition hover:text-white"
                title="Boş slayt ekle"
              >
                <FontAwesomeIcon icon={faPlus} className="h-3 w-3" />
              </button>
            </div>

            <ul className="space-y-1.5">
              {project.slides.map((s, i) => {
                const thumb = s.phoneImage ?? s.tabletImage;
                const slots = [s.phoneImage && "telefon", s.tabletImage && "tablet"].filter(Boolean);
                return (
                  <li key={s.id}>
                    <div
                      className={`group flex items-center gap-2.5 rounded-lg border px-2 py-2 transition ${
                        i === activeSlide
                          ? "border-accent/60 bg-accent/10"
                          : "border-transparent hover:bg-ink-800"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveSlide(i)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <span className="grid h-10 w-7 shrink-0 place-items-center overflow-hidden rounded border border-ink-700 bg-ink-900">
                          {thumb ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={thumb} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <span className="text-[10px] text-ink-400">{i + 1}</span>
                          )}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-xs text-neutral-200">
                            {s.headline.split("\n")[0] || `Slayt ${i + 1}`}
                          </span>
                          <span className="block text-[11px] text-ink-400">
                            {slots.length ? slots.join(" + ") : "görsel yok"}
                          </span>
                        </span>
                      </button>
                      {project.slides.length > 1 && (
                        <button
                          type="button"
                          title="Slaytı sil"
                          onClick={() =>
                            setProject((p) => ({ ...p, slides: p.slides.filter((_, j) => j !== i) }))
                          }
                          className="shrink-0 rounded px-1 text-ink-400 opacity-0 transition hover:text-red-400 group-hover:opacity-100"
                        >
                          <FontAwesomeIcon icon={faXmark} className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="p-4">
            <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400">
              Cihazlar
            </h2>
            <div className="space-y-4">
              {grouped.map(([store, devices]) => (
                <div key={store}>
                  <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-neutral-400">
                    <FontAwesomeIcon
                      icon={store === "appstore" ? faApple : faGooglePlay}
                      className="h-3 w-3"
                    />
                    {STORE_LABELS[store]}
                  </p>
                  <div className="space-y-1.5">
                    {devices.map((d) => (
                      <Checkbox
                        key={d.id}
                        checked={project.deviceIds.includes(d.id)}
                        onChange={(on) => toggleDevice(d.id, on)}
                        label={d.name}
                        sublabel={d.sizes.map((s) => `${s.w}×${s.h}`).join(" · ")}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Orta: önizleme */}
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="scroll-thin flex shrink-0 items-center gap-1 overflow-x-auto border-b border-ink-800 px-4 py-2">
            {project.deviceIds.length === 0 && (
              <span className="py-1 text-xs text-ink-400">Soldan en az bir cihaz seç.</span>
            )}
            {project.deviceIds.map((id) => {
              const d = getDevice(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPreviewDeviceId(id)}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    previewDevice.id === id
                      ? "bg-ink-700 text-white"
                      : "text-ink-400 hover:text-neutral-200"
                  }`}
                >
                  <FontAwesomeIcon
                    icon={d.platform === "ios" ? faApple : faAndroid}
                    className="h-3 w-3"
                  />
                  {d.name}
                </button>
              );
            })}
          </div>

          <div className="checkerboard min-h-0 flex-1">
            {project.deviceIds.length > 0 && slide && (
              <Preview
                project={project}
                deviceId={previewDevice.id}
                slideIndex={activeSlide}
                images={images}
                fontTick={fontTick}
              />
            )}
          </div>

          {project.deviceIds.length > 0 && project.slides.length > 1 && (
            <FilmStrip
              project={project}
              deviceId={previewDevice.id}
              images={images}
              fontTick={fontTick}
              activeSlide={activeSlide}
              onSelect={setActiveSlide}
            />
          )}

          <div className="shrink-0 border-t border-ink-800 px-4 py-3">
            {error && (
              <p className="mb-2 flex items-start gap-2 rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-300">
                <FontAwesomeIcon icon={faCircleExclamation} className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {error}
              </p>
            )}
            {!error && tabletWarning && (
              <p className="mb-2 flex items-start gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                <FontAwesomeIcon icon={faTriangleExclamation} className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  Tablet için ayrı görsel yüklemedin. Telefon görselleri tablet
                  çerçevesinde yanlış oranda görünür — sol üstten tablet görsellerini yükle.
                </span>
              </p>
            )}

            {progress ? (
              <div>
                <div className="mb-1.5 flex justify-between text-[11px] text-ink-400">
                  <span className="flex items-center gap-2">
                    <FontAwesomeIcon icon={faSpinner} spin className="h-3 w-3" />
                    {progress.label}
                  </span>
                  <span className="tabular-nums">
                    {progress.done}/{progress.total}
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-ink-800">
                  <div
                    className="h-full rounded-full bg-accent transition-[width]"
                    style={{ width: `${(progress.done / progress.total) * 100}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] text-ink-400">
                  {outputs} dosya · {project.deviceIds.length} cihaz ·{" "}
                  {project.slides.length} slayt
                </p>
                <div className="flex gap-2">
                  <Button onClick={handleExportSingle} disabled={!project.deviceIds.length}>
                    <FontAwesomeIcon icon={faFileArrowDown} className="h-3.5 w-3.5" />
                    Bu görseli indir
                  </Button>
                  <Button
                    variant="primary"
                    onClick={handleExportZip}
                    disabled={!project.deviceIds.length}
                  >
                    <FontAwesomeIcon icon={faFileZipper} className="h-3.5 w-3.5" />
                    Tümünü ZIP indir
                  </Button>
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Sağ: stil paneli */}
        <aside className="w-80 shrink-0 border-l border-ink-800">
          {slide && (
            <StylePanel
              project={project}
              slide={slide}
              slideIndex={activeSlide}
              device={previewDevice}
              images={images}
              fontTick={fontTick}
              onSlide={(patch) => updateSlide(activeSlide, patch)}
              setStyle={setStyle}
              setText={setText}
              setBg={setBg}
              setFormat={(format: ExportFormat) => setProject((p) => ({ ...p, format }))}
              setQuality={(quality) => setProject((p) => ({ ...p, quality }))}
              onAutoPalette={() => void autoPalette()}
              onBackgroundMode={setBackgroundMode}
              onTemplate={applyTemplateStyle}
              hasImage={!!imageForKind(slide, previewDevice.kind)}
            />
          )}
        </aside>
      </div>

      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center bg-ink-950/80 backdrop-blur-sm">
          <div className="grid place-items-center gap-3 rounded-2xl border-2 border-dashed border-accent px-10 py-8 text-center">
            <FontAwesomeIcon icon={faCloudArrowUp} className="h-8 w-8 text-accent" />
            <p className="text-sm font-medium text-white">
              Bırak — {previewDevice.kind === "tablet" ? "tablet" : "telefon"} görseli olarak eklenecek
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
