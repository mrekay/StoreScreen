"use client";

import {
  faAlignLeft,
  faClone,
  faFileArrowDown,
  faFont,
  faMobileScreen,
  faPalette,
  faPanorama,
  faTableColumns,
  faWandMagicSparkles,
} from "@fortawesome/free-solid-svg-icons";
import { FRAME_COLORS, type Device } from "@/lib/devices";
import { FONTS } from "@/lib/fonts";
import { GRADIENT_PRESETS } from "@/lib/palette";
import { matchTemplate, type Template } from "@/lib/templates";
import type {
  BackgroundMode,
  BackgroundStyle,
  Layout,
  ScreenFit,
  StyleConfig,
  TextAlign,
  TextStyle,
} from "@/lib/render";
import type { ExportFormat, Project, Slide } from "@/lib/project";
import { TemplatePicker } from "./TemplatePicker";
import {
  ColorInput,
  Field,
  Section,
  Segmented,
  Select,
  Slider,
  TextArea,
} from "./ui";

const pct = (v: number) => `${Math.round(v * 100)}%`;
/** Font ölçüleri poster genişliğinin oranıdır; ondalıklı yüzde daha okunur. */
const ratio = (v: number) => `${(v * 100).toFixed(1)}%`;

export function StylePanel({
  project,
  slide,
  slideIndex,
  device,
  images,
  fontTick,
  onSlide,
  setStyle,
  setText,
  setBg,
  setFormat,
  setQuality,
  onAutoPalette,
  onBackgroundMode,
  onTemplate,
  hasImage,
}: {
  project: Project;
  slide: Slide;
  slideIndex: number;
  device: Device;
  images: Map<string, HTMLImageElement>;
  fontTick: number;
  onSlide: (patch: Partial<Slide>) => void;
  setStyle: (patch: Partial<StyleConfig>) => void;
  setText: (patch: Partial<TextStyle>) => void;
  setBg: (patch: Partial<BackgroundStyle>) => void;
  setFormat: (f: ExportFormat) => void;
  setQuality: (q: number) => void;
  onAutoPalette: () => void;
  onBackgroundMode: (mode: BackgroundMode) => void;
  onTemplate: (template: Template) => void;
  hasImage: boolean;
}) {
  const { style } = project;
  const textDisabled = style.layout === "device-only";
  const manualColors = style.backgroundMode === "manual";
  const activeTemplate = matchTemplate(style);

  return (
    <div className="scroll-thin h-full overflow-y-auto">
      <Section title="Şablon" icon={faWandMagicSparkles}>
        <TemplatePicker
          project={project}
          device={device}
          slideIndex={slideIndex}
          images={images}
          fontTick={fontTick}
          activeId={activeTemplate}
          onPick={onTemplate}
        />
        <p className="text-[11px] leading-relaxed text-ink-400">
          {activeTemplate
            ? "Aşağıdaki ayarlardan birini değiştirdiğinde şablon seçimi düşer; kompozisyon korunur."
            : "Şablon düzeni, rengi ve cihaz yerleşimini birlikte kurar. Font seçimin korunur."}
        </p>
      </Section>

      <Section title="İçerik" icon={faAlignLeft}>
        <Field label="Başlık">
          <TextArea
            rows={2}
            value={slide.headline}
            disabled={textDisabled}
            placeholder="Uygulamanı tek cümleyle anlat"
            onChange={(e) => onSlide({ headline: e.target.value })}
          />
        </Field>
        <Field label="Alt başlık">
          <TextArea
            rows={2}
            value={slide.subtitle}
            disabled={textDisabled}
            placeholder="Destekleyici bir açıklama"
            onChange={(e) => onSlide({ subtitle: e.target.value })}
          />
        </Field>
        {textDisabled && (
          <p className="text-[11px] leading-relaxed text-ink-400">
            &quot;Sadece cihaz&quot; düzeninde metin çizilmez.
          </p>
        )}
      </Section>

      <Section title="Düzen" icon={faTableColumns}>
        <Segmented<Layout>
          value={style.layout}
          onChange={(layout) => setStyle({ layout })}
          options={[
            { value: "text-top", label: "Metin üstte" },
            { value: "text-bottom", label: "Metin altta" },
            { value: "device-only", label: "Sadece cihaz" },
          ]}
        />
        <Field label="Kenar boşluğu" hint={pct(style.padding)}>
          <Slider
            min={0.02}
            max={0.18}
            step={0.005}
            value={style.padding}
            onChange={(padding) => setStyle({ padding })}
          />
        </Field>
      </Section>

      <Section title="Tipografi" icon={faFont}>
        <Field label="Font">
          <Select
            value={style.text.fontFamily}
            onChange={(fontFamily) => setText({ fontFamily })}
            options={FONTS.map((f) => ({ value: f.family, label: f.name }))}
          />
        </Field>

        <Field label="Hizalama">
          <Segmented<TextAlign>
            value={style.text.align}
            onChange={(align) => setText({ align })}
            options={[
              { value: "left", label: "Sol" },
              { value: "center", label: "Orta" },
              { value: "right", label: "Sağ" },
            ]}
          />
        </Field>

        <Field label="Başlık boyutu" hint={ratio(style.text.headlineSize)}>
          <Slider
            min={0.03}
            max={0.11}
            step={0.002}
            value={style.text.headlineSize}
            onChange={(headlineSize) => setText({ headlineSize })}
          />
        </Field>

        <Field label="Başlık kalınlığı" hint={String(style.text.headlineWeight)}>
          <Slider
            min={400}
            max={800}
            step={100}
            value={style.text.headlineWeight}
            onChange={(headlineWeight) => setText({ headlineWeight })}
          />
        </Field>

        <Field label="Alt başlık boyutu" hint={ratio(style.text.subtitleSize)}>
          <Slider
            min={0.018}
            max={0.06}
            step={0.002}
            value={style.text.subtitleSize}
            onChange={(subtitleSize) => setText({ subtitleSize })}
          />
        </Field>

        <Field label="Satır aralığı" hint={style.text.lineHeight.toFixed(2)}>
          <Slider
            min={1}
            max={1.6}
            step={0.02}
            value={style.text.lineHeight}
            onChange={(lineHeight) => setText({ lineHeight })}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Başlık rengi">
            <ColorInput value={style.text.color} onChange={(color) => setText({ color })} />
          </Field>
          <Field label="Alt başlık rengi">
            <ColorInput
              value={style.text.subtitleColor}
              onChange={(subtitleColor) => setText({ subtitleColor })}
            />
          </Field>
        </div>
      </Section>

      <Section
        title="Arka plan"
        icon={faPalette}
        action={
          manualColors && (
            <button
              type="button"
              onClick={onAutoPalette}
              disabled={!hasImage}
              title={hasImage ? undefined : "Önce bir ekran görüntüsü yükle"}
              className="text-[11px] font-medium text-accent transition hover:text-indigo-400 disabled:cursor-not-allowed disabled:text-ink-600"
            >
              Görselden üret
            </button>
          )
        }
      >
        <Field label="Renk kaynağı">
          <Segmented<BackgroundMode>
            value={style.backgroundMode}
            onChange={onBackgroundMode}
            options={[
              { value: "auto", label: "Otomatik", title: "Her slayt kendi görselinden renk alır" },
              {
                value: "across",
                label: "Geçişli",
                title: "İlk ve son görselin renkleri arasında yumuşak geçiş",
              },
              { value: "manual", label: "Manuel", title: "Renkleri kendin seç" },
            ]}
          />
        </Field>

        {style.backgroundMode === "auto" && (
          <p className="text-[11px] leading-relaxed text-ink-400">
            Her slaydın arka planı, o slaydın ekran görüntüsündeki baskın
            renklerden üretilir. Görsel yoksa aşağıdaki renkler kullanılır.
          </p>
        )}
        {style.backgroundMode === "across" && (
          <p className="text-[11px] leading-relaxed text-ink-400">
            Renkler ilk slaydın görselinden son slaydınkine doğru kademeli
            değişir; mağazada yana kaydırdıkça arka plan yavaşça dönüşür.
            {project.slides.length < 2 && " En az iki slayt gerekir."}
          </p>
        )}

        <Segmented<BackgroundStyle["type"]>
          value={style.background.type}
          onChange={(type) => setBg({ type })}
          options={[
            { value: "linear", label: "Doğrusal" },
            { value: "radial", label: "Dairesel" },
            { value: "solid", label: "Düz" },
          ]}
        />

        {manualColors && (
          <>
            <div className="grid grid-cols-4 gap-2">
              {GRADIENT_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  title={p.name}
                  onClick={() => setBg({ type: "linear", from: p.from, to: p.to, angle: p.angle })}
                  className="h-9 rounded-lg ring-1 ring-white/10 transition hover:ring-white/40"
                  style={{ background: `linear-gradient(${p.angle}deg, ${p.from}, ${p.to})` }}
                />
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label={style.background.type === "solid" ? "Renk" : "Başlangıç"}>
                <ColorInput value={style.background.from} onChange={(from) => setBg({ from })} />
              </Field>
              {style.background.type !== "solid" && (
                <Field label="Bitiş">
                  <ColorInput value={style.background.to} onChange={(to) => setBg({ to })} />
                </Field>
              )}
            </div>
          </>
        )}

        {style.background.type === "linear" && (
          <Field label="Açı" hint={`${style.background.angle}°`}>
            <Slider
              min={0}
              max={360}
              value={style.background.angle}
              onChange={(angle) => setBg({ angle })}
            />
          </Field>
        )}
      </Section>

      <Section title="Cihaz" icon={faMobileScreen}>
        <Segmented<"on" | "off">
          value={style.showFrame ? "on" : "off"}
          onChange={(v) => setStyle({ showFrame: v === "on" })}
          options={[
            { value: "on", label: "Çerçeveli" },
            { value: "off", label: "Çerçevesiz" },
          ]}
        />

        {style.showFrame && (
          <Field label="Çerçeve rengi">
            <div className="grid grid-cols-4 gap-2">
              {FRAME_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  title={c.name}
                  onClick={() => setStyle({ frameColorId: c.id })}
                  className={`h-9 rounded-lg ring-1 transition ${
                    style.frameColorId === c.id
                      ? "ring-2 ring-accent"
                      : "ring-white/10 hover:ring-white/40"
                  }`}
                  style={{
                    background: `linear-gradient(100deg, ${c.body[2]}, ${c.body[0]} 25%, ${c.body[1]} 55%, ${c.body[2]})`,
                  }}
                />
              ))}
            </div>
          </Field>
        )}

        <Field label="Boyut" hint={pct(style.deviceScale)}>
          <Slider
            min={0.5}
            max={1.35}
            step={0.01}
            value={style.deviceScale}
            onChange={(deviceScale) => setStyle({ deviceScale })}
          />
        </Field>

        <Field label="Yatay konum" hint={`${(style.deviceOffsetX * 100).toFixed(0)}%`}>
          <Slider
            min={-0.4}
            max={0.4}
            step={0.005}
            value={style.deviceOffsetX}
            onChange={(deviceOffsetX) => setStyle({ deviceOffsetX })}
          />
        </Field>

        <Field label="Dikey konum" hint={`${(style.deviceOffsetY * 100).toFixed(0)}%`}>
          <Slider
            min={-0.2}
            max={0.2}
            step={0.005}
            value={style.deviceOffsetY}
            onChange={(deviceOffsetY) => setStyle({ deviceOffsetY })}
          />
        </Field>

        <Field label="Eğim" hint={`${style.deviceRotation}°`}>
          <Slider
            min={-30}
            max={30}
            step={1}
            value={style.deviceRotation}
            onChange={(deviceRotation) => setStyle({ deviceRotation })}
          />
        </Field>

        <Field label="Gölge" hint={pct(style.shadow)}>
          <Slider
            min={0}
            max={0.9}
            step={0.05}
            value={style.shadow}
            onChange={(shadow) => setStyle({ shadow })}
          />
        </Field>

        <Field
          label="Ekran uyumu"
          hint={style.screenFit === "image" ? "kırpma yok" : "cihaz oranı"}
        >
          <Segmented<ScreenFit>
            value={style.screenFit}
            onChange={(screenFit) => setStyle({ screenFit })}
            options={[
              { value: "image", label: "Görsele uy", title: "Çerçeve, görselin oranını alır" },
              { value: "device", label: "Cihaza uy", title: "Görsel cihaz oranına kırpılır" },
            ]}
          />
        </Field>
      </Section>

      <Section title="İkinci cihaz" icon={faClone}>
        <Segmented<"on" | "off">
          value={style.dualDevice ? "on" : "off"}
          onChange={(v) => setStyle({ dualDevice: v === "on" })}
          options={[
            { value: "off", label: "Tek cihaz" },
            { value: "on", label: "İkili" },
          ]}
        />

        <p className="text-[11px] leading-relaxed text-ink-400">
          Slaytta ikinci bir cihaz belirir: birincinin arkasında, eğik durur ve
          boş kalan alanı doldurur. Ekranına sol panelden ayrı bir görsel
          koyabilirsin; koymazsan bir sonraki slaydın görseli kullanılır.
        </p>

        {style.dualDevice && (
          <>
            <Field label="Aralık" hint={pct(style.dualSpread)}>
              <Slider
                min={0.15}
                max={0.75}
                step={0.01}
                value={style.dualSpread}
                onChange={(dualSpread) => setStyle({ dualSpread })}
              />
            </Field>
            <p className="-mt-2 text-[11px] leading-relaxed text-ink-400">
              Aralık arttıkça cihazlar postere sığmak için küçülür. Daha iri
              görünmelerini istersen &quot;Cihaz&quot; bölümündeki Boyut&apos;u yükselt;
              alttan taşmalarına izin verilir.
            </p>

            <Field label="İkincinin boyutu" hint={pct(style.dualScale)}>
              <Slider
                min={0.5}
                max={1.1}
                step={0.01}
                value={style.dualScale}
                onChange={(dualScale) => setStyle({ dualScale })}
              />
            </Field>

            <Field label="İkincinin eğimi" hint={`${style.dualRotation}°`}>
              <Slider
                min={-30}
                max={30}
                step={1}
                value={style.dualRotation}
                onChange={(dualRotation) => setStyle({ dualRotation })}
              />
            </Field>
          </>
        )}
      </Section>

      <Section title="Panorama" icon={faPanorama}>
        <Segmented<"on" | "off">
          value={style.panorama ? "on" : "off"}
          onChange={(v) => setStyle({ panorama: v === "on" })}
          options={[
            { value: "off", label: "Kapalı" },
            { value: "on", label: "Açık" },
          ]}
        />

        <p className="text-[11px] leading-relaxed text-ink-400">
          Cihaz slayt çiftleri arasında bölünür: 1. slaytta sağ yarısı, 2. slaytta
          sol yarısı görünür. Arka plan gradyanı da slaytlar boyunca kesintisiz
          akar. Mağazada yan yana dizilince tek kompozisyon olur.
          {style.panorama && project.slides.length % 2 === 1 && (
            <span className="mt-1 block text-amber-400/90">
              Tek sayıda slayt var — sonuncusu eşsiz kalıp ortada çizilir.
            </span>
          )}
          {style.panorama && style.backgroundMode === "auto" && (
            <span className="mt-1 block text-amber-400/90">
              &quot;Otomatik&quot; renkte her slayt kendi rengini alır, bu yüzden
              arka plan slayt sınırlarında kırılır. Kesintisiz akış için
              &quot;Geçişli&quot; ya da &quot;Manuel&quot; seç.
            </span>
          )}
        </p>

        {style.panorama && (
          <Field label="Bölünme miktarı" hint={pct(style.panoramaSpread)}>
            <Slider
              min={0.2}
              max={0.8}
              step={0.01}
              value={style.panoramaSpread}
              onChange={(panoramaSpread) => setStyle({ panoramaSpread })}
            />
          </Field>
        )}
      </Section>

      <Section title="Dışa aktarma" icon={faFileArrowDown}>
        <Field label="Biçim">
          <Segmented<ExportFormat>
            value={project.format}
            onChange={setFormat}
            options={[
              { value: "auto", label: "Otomatik", title: "App Store→PNG, Google Play→JPEG" },
              { value: "png", label: "PNG" },
              { value: "jpeg", label: "JPEG" },
            ]}
          />
        </Field>

        {project.format !== "png" && (
          <Field label="JPEG kalitesi" hint={pct(project.quality)}>
            <Slider
              min={0.6}
              max={1}
              step={0.01}
              value={project.quality}
              onChange={setQuality}
            />
          </Field>
        )}

        {project.format === "png" && (
          <p className="text-[11px] leading-relaxed text-ink-400">
            Google Play alfa kanalı olmayan görsel ister. PNG&apos;yi zorlarsan
            yükleme reddedilebilir; &quot;Otomatik&quot; Play için JPEG üretir.
          </p>
        )}
      </Section>
    </div>
  );
}
