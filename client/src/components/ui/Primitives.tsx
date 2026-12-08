import React, { useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-[#143663]/40 focus:ring-offset-1 disabled:opacity-50 disabled:pointer-events-none cursor-pointer';

  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-[#082340] text-white hover:bg-[#0e355e] dark:bg-[#143663] dark:text-white dark:hover:bg-[#1b4680] shadow-sm',
    gold:
      'bg-[#C9A46A] text-[#082340] hover:bg-[#b89256] font-semibold shadow-sm',
    secondary:
      'bg-[var(--dm-paper-alt)] text-[var(--dm-ink)] border border-[var(--dm-border)] hover:border-[#C9A46A]/70',
    ghost:
      'text-[var(--dm-ink-muted)] hover:text-[var(--dm-ink)] hover:bg-black/5 dark:hover:bg-white/5',
    danger:
      'bg-rose-600 text-white hover:bg-rose-500 shadow-sm',
  };

  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm',
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, className = '', type, ...props }: InputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const effectiveType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label className="text-[11px] font-medium uppercase tracking-wider text-[var(--dm-ink-muted)]">
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        <input
          type={effectiveType}
          className={`w-full rounded-lg border border-[var(--dm-border)] bg-[var(--dm-paper)] px-3 py-2 ${
            isPassword ? 'pr-10' : ''
          } text-sm text-[var(--dm-ink)] placeholder:text-[var(--dm-ink-muted)]/60 focus:border-[#082340] dark:focus:border-[#C9A46A] focus:outline-none focus:ring-2 focus:ring-[#082340]/15 dark:focus:ring-[#C9A46A]/20 transition-all ${className}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-2.5 p-1 rounded-md text-[var(--dm-ink-muted)] hover:text-[var(--dm-ink)] cursor-pointer transition-colors"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            title={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        )}
      </div>
      {error && <span className="text-xs text-rose-500">{error}</span>}
    </div>
  );
}

interface TextAreaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
}

export function TextArea({ label, className = '', ...props }: TextAreaProps) {
  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label className="text-[11px] font-medium uppercase tracking-wider text-[var(--dm-ink-muted)]">
          {label}
        </label>
      )}
      <textarea
        className={`w-full rounded-lg border border-[var(--dm-border)] bg-[var(--dm-paper)] px-3 py-2.5 text-sm text-[var(--dm-ink)] placeholder:text-[var(--dm-ink-muted)]/60 focus:border-[#082340] dark:focus:border-[#C9A46A] focus:outline-none focus:ring-2 focus:ring-[#082340]/15 dark:focus:ring-[#C9A46A]/20 transition-all ${className}`}
        {...props}
      />
    </div>
  );
}

export function GlassCard({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-lg border border-[var(--dm-border)] bg-[var(--dm-glass)] backdrop-blur-md p-4 ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  color,
  className = '',
}: {
  children: React.ReactNode;
  color?: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium border border-[var(--dm-border)] ${className}`}
      style={
        color
          ? {
              backgroundColor: `${color}16`,
              borderColor: `${color}40`,
              color,
            }
          : undefined
      }
    >
      {children}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
      <div
        className={`w-full ${maxWidth} rounded-lg border border-[var(--dm-border)] bg-[var(--dm-paper)] p-6 shadow-2xl max-h-[90vh] overflow-y-auto`}
      >
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--dm-border)]">
          <h3 className="text-lg font-semibold text-[var(--dm-ink)]">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-[var(--dm-ink-muted)] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
