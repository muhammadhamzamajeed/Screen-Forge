/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export function Panel({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[var(--sf-radius)] border border-[var(--sf-border)] bg-[var(--sf-surface)] p-5 ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--sf-text)]">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-2xl text-sm text-[var(--sf-text-muted)]">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function Button({
  children,
  onClick,
  variant = 'secondary',
  size = 'md',
  type = 'button',
  disabled = false,
  className = '',
  title,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
  title?: string;
}) {
  const base =
    'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-lg font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sf-accent)] disabled:opacity-45 disabled:pointer-events-none cursor-pointer';
  const sizing = size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm';
  const styles =
    variant === 'primary'
      ? 'bg-[var(--sf-accent)] text-slate-950 hover:opacity-90'
      : variant === 'danger'
        ? 'border border-rose-500/30 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20'
        : variant === 'ghost'
          ? 'text-[var(--sf-text-muted)] hover:bg-[var(--sf-surface-elevated)] hover:text-[var(--sf-text)]'
          : 'border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] text-[var(--sf-text)] hover:border-sky-400/40';
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`${base} ${sizing} ${styles} ${className}`}
    >
      {children}
    </button>
  );
}

export function ToggleSwitch({
  label,
  description,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <div className="min-w-0">
        <div className="text-sm font-medium text-[var(--sf-text)]">{label}</div>
        {description && (
          <div className="mt-0.5 text-xs text-[var(--sf-text-muted)]">{description}</div>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sf-accent)] cursor-pointer disabled:opacity-40 ${
          checked
            ? 'border-transparent bg-[var(--sf-accent)]'
            : 'border-[var(--sf-border)] bg-[var(--sf-surface-elevated)]'
        }`}
      >
        <span
          className={`block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
            checked ? 'translate-x-4' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
}

export function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
  formatValue,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  formatValue?: (v: number) => string;
}) {
  return (
    <label className="block py-1.5">
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="font-medium text-[var(--sf-text-muted)]">{label}</span>
        <span className="font-mono tabular-nums text-[var(--sf-text)]">
          {formatValue ? formatValue(value) : `${value}${unit}`}
        </span>
      </div>
      <input
        type="range"
        className="sf-slider w-full cursor-pointer"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <label className="block py-1.5">
      <span className="mb-1.5 block text-xs font-medium text-[var(--sf-text-muted)]">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="w-full rounded-lg border border-[var(--sf-border)] bg-[var(--sf-surface-elevated)] px-3 py-2 text-sm text-[var(--sf-text)] focus:border-[var(--sf-accent)] focus:outline-none"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function NoticeBanner({
  tone = 'info',
  title,
  children,
  action,
}: {
  tone?: 'info' | 'warning';
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  const styles =
    tone === 'warning'
      ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
      : 'border-sky-500/25 bg-sky-500/10 text-[var(--sf-text)]';
  return (
    <div className={`flex flex-col gap-2 rounded-[var(--sf-radius)] border px-4 py-3 text-xs sm:flex-row sm:items-center sm:justify-between ${styles}`}>
      <div>
        <div className="font-semibold text-[var(--sf-text)]">{title}</div>
        <div className="mt-0.5 text-[var(--sf-text-muted)]">{children}</div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[var(--sf-radius)] border border-dashed border-[var(--sf-border)] px-6 py-10 text-center">
      <div className="font-display text-base font-medium text-[var(--sf-text)]">{title}</div>
      <p className="mt-1 max-w-sm text-xs text-[var(--sf-text-muted)]">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
