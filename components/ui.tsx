"use client";

import type { ReactNode } from "react";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faCheck } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

export function Section({
  title,
  icon,
  children,
  action,
}: {
  title: string;
  icon?: IconDefinition;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="border-b border-ink-800 px-5 py-5">
      <header className="mb-4 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-400">
          {icon && <FontAwesomeIcon icon={icon} className="h-3 w-3" />}
          {title}
        </h2>
        {action}
      </header>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="block">
      <div className="mb-1.5 flex items-baseline justify-between gap-3">
        <span className="text-xs font-medium text-neutral-300">{label}</span>
        {hint && <span className="text-[11px] tabular-nums text-ink-400">{hint}</span>}
      </div>
      {children}
    </label>
  );
}

export function Slider({
  value,
  onChange,
  min,
  max,
  step = 1,
}: {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
}) {
  return (
    <input
      type="range"
      className="w-full cursor-pointer"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
    />
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className="w-full rounded-lg border border-ink-700 bg-ink-900 px-3 py-2 text-sm text-neutral-100 outline-none transition placeholder:text-ink-400 focus:border-accent"
    />
  );
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className="w-full resize-y rounded-lg border border-ink-700 bg-ink-900 px-3 py-2 text-sm leading-relaxed text-neutral-100 outline-none transition placeholder:text-ink-400 focus:border-accent"
    />
  );
}

export function Select<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: string }>;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className="w-full cursor-pointer rounded-lg border border-ink-700 bg-ink-900 px-3 py-2 text-sm text-neutral-100 outline-none transition focus:border-accent"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value} className="bg-ink-900">
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: Array<{ value: T; label: ReactNode; title?: string }>;
}) {
  return (
    <div className="flex rounded-lg border border-ink-700 bg-ink-900 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          title={o.title}
          onClick={() => onChange(o.value)}
          className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition ${
            value === o.value
              ? "bg-ink-600 text-white"
              : "text-ink-400 hover:text-neutral-200"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ColorInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-ink-700 bg-ink-900 px-2 py-1.5">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-6 w-8 shrink-0"
      />
      <input
        type="text"
        value={value.toUpperCase()}
        onChange={(e) => {
          const next = e.target.value.trim();
          // Yarım yazılmış hex render'ı bozmasın.
          if (/^#[0-9a-fA-F]{6}$/.test(next)) onChange(next);
        }}
        className="w-full bg-transparent font-mono text-xs uppercase text-neutral-200 outline-none"
      />
    </div>
  );
}

export function Button({
  children,
  variant = "ghost",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "danger";
}) {
  const styles = {
    primary:
      "bg-accent text-white hover:bg-indigo-500 disabled:bg-ink-700 disabled:text-ink-400",
    ghost:
      "border border-ink-700 bg-ink-900 text-neutral-300 hover:border-ink-600 hover:text-white",
    danger: "text-ink-400 hover:bg-red-500/10 hover:text-red-400",
  }[variant];

  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition disabled:cursor-not-allowed ${styles}`}
    >
      {children}
    </button>
  );
}

export function Checkbox({
  checked,
  onChange,
  label,
  sublabel,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  sublabel?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition ${
        checked
          ? "border-accent/60 bg-accent/10"
          : "border-ink-700 bg-ink-900 hover:border-ink-600"
      }`}
    >
      <span
        className={`grid h-4 w-4 shrink-0 place-items-center rounded border transition ${
          checked ? "border-accent bg-accent" : "border-ink-600"
        }`}
      >
        {checked && <FontAwesomeIcon icon={faCheck} className="h-2.5 w-2.5 text-white" />}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-xs font-medium text-neutral-200">{label}</span>
        {sublabel && (
          <span className="block truncate text-[11px] tabular-nums text-ink-400">{sublabel}</span>
        )}
      </span>
    </button>
  );
}
