'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Check, ChevronDown, ChevronLeft, ChevronRight, Eye, EyeOff, Inbox, Loader2, X } from 'lucide-react';
import { cn, initials, PRIORITY_LABEL, PRIORITY_STYLE, ROLE_LABEL, ROLE_STYLE, STATUS_LABEL, STATUS_STYLE } from '@/lib/utils';
import type { TaskPriority, TaskStatus, UserRole } from '@/types';

// ---------------- Button ----------------

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-600/20',
  secondary: 'bg-slate-800 text-slate-100 hover:bg-slate-700 border border-slate-700',
  danger: 'bg-rose-600 text-white hover:bg-rose-500',
  ghost: 'text-slate-300 hover:bg-slate-800 hover:text-white',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: 'sm' | 'md';
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({ variant = 'primary', size = 'md', loading, icon, className, children, disabled, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-60',
        size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm',
        VARIANTS[variant],
        className,
      )}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : icon}
      {children}
    </button>
  );
}

export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn('rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50', className)}
      {...rest}
    >
      {children}
    </button>
  );
}

// ---------------- Form controls ----------------

interface FieldProps {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

export function Field({ label, error, hint, required, className, children }: FieldProps) {
  return (
    <div className={className}>
      {label && (
        <label className="label">
          {label}
          {required && <span className="text-rose-400"> *</span>}
        </label>
      )}
      {children}
      {error ? (
        <p role="alert" className="mt-1 text-[11px] text-rose-400">{error}</p>
      ) : (
        hint && <p className="mt-1 text-[11px] text-slate-500">{hint}</p>
      )}
    </div>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  ({ className, invalid, ...rest }, ref) => (
    <input ref={ref} spellCheck={false} autoCorrect="off" className={cn('field', invalid && 'field-error', className)} aria-invalid={invalid} {...rest} />
  ),
);
Input.displayName = 'Input';

export const PasswordInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(
  ({ className, invalid, ...rest }, ref) => {
    const [visible, setVisible] = useState(false);
    return (
      <div className="relative">
        <input
          ref={ref}
          type={visible ? 'text' : 'password'}
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
          className={cn('field pr-11', invalid && 'field-error', className)}
          aria-invalid={invalid}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-400 hover:text-white"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    );
  },
);
PasswordInput.displayName = 'PasswordInput';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  size?: 'sm' | 'md';
  className?: string;
  id?: string;
  onBlur?: () => void;
  'aria-label'?: string;
}

/**
 * Dizaynga mos dropdown (brauzerning standart oq ro'yxati o'rniga).
 * Ro'yxat portal orqali chiziladi — modal/jadval ichida kesilib qolmaydi.
 * Klaviatura: ↑ ↓ Enter Escape Tab.
 */
export function Select({
  value,
  onChange,
  options,
  placeholder = 'Tanlang',
  disabled,
  invalid,
  size = 'md',
  className,
  id,
  onBlur,
  'aria-label': ariaLabel,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<{ left: number; width: number; top?: number; bottom?: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const selected = options.find((o) => o.value === value);

  const place = useCallback(() => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const below = window.innerHeight - rect.bottom;
    const up = below < 240 && rect.top > below;
    setPos({
      left: rect.left,
      width: rect.width,
      ...(up ? { bottom: window.innerHeight - rect.top + 6 } : { top: rect.bottom + 6 }),
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    place();
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    const onPointer = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (buttonRef.current?.contains(target) || listRef.current?.contains(target)) return;
      setOpen(false);
    };
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('touchstart', onPointer);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('touchstart', onPointer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, place]);

  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [open, active]);

  const choose = (option: SelectOption) => {
    if (option.value !== value) onChange(option.value);
    setOpen(false);
    buttonRef.current?.focus();
    onBlur?.();
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) return setOpen(true);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => (i + step + options.length) % options.length);
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (open && options[active]) choose(options[active]);
      else setOpen(true);
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      e.stopPropagation(); // modal yopilib ketmasin
      setOpen(false);
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={onKeyDown}
        className={cn(
          'field flex items-center justify-between gap-2 text-left',
          size === 'sm' && 'rounded-lg px-2.5 py-1.5 text-xs',
          open && 'border-blue-500 ring-2 ring-blue-500/20',
          invalid && 'field-error',
          className,
        )}
      >
        <span className={cn('truncate', !selected && 'text-slate-500')}>{selected?.label ?? placeholder}</span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-slate-400 transition-transform', open && 'rotate-180')} />
      </button>
      {open &&
        pos &&
        createPortal(
          <ul
            ref={listRef}
            id={listId}
            role="listbox"
            style={{ position: 'fixed', left: pos.left, top: pos.top, bottom: pos.bottom, minWidth: Math.max(pos.width, 180), maxWidth: 'calc(100vw - 16px)' }}
            className="z-[70] max-h-64 overflow-y-auto rounded-xl border border-slate-700 bg-[#0d1424] p-1 shadow-2xl shadow-black/50"
          >
            {options.length === 0 && <li className="px-3 py-2 text-sm text-slate-500">Ma’lumot yo‘q</li>}
            {options.map((option, i) => {
              const isSelected = option.value === value;
              return (
                <li
                  key={option.value || '__empty'}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(option)}
                  className={cn(
                    'flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm transition',
                    i === active ? 'bg-slate-800 text-white' : 'text-slate-300',
                    isSelected && 'font-semibold text-blue-300',
                  )}
                >
                  <span className="truncate">{option.label}</span>
                  {isSelected && <Check className="h-4 w-4 shrink-0 text-blue-400" />}
                </li>
              );
            })}
          </ul>,
          document.body,
        )}
    </>
  );
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
  ({ className, invalid, ...rest }, ref) => (
    <textarea ref={ref} className={cn('field min-h-[88px] resize-y', invalid && 'field-error', className)} {...rest} />
  ),
);
Textarea.displayName = 'Textarea';

// ---------------- Badges ----------------

const badgeBase = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold';

export const StatusBadge = ({ status }: { status: TaskStatus }) => (
  <span className={cn(badgeBase, STATUS_STYLE[status].badge)}>
    <span className={cn('h-1.5 w-1.5 rounded-full', STATUS_STYLE[status].dot)} />
    {STATUS_LABEL[status]}
  </span>
);

export const PriorityBadge = ({ priority }: { priority: TaskPriority }) => (
  <span className={cn(badgeBase, PRIORITY_STYLE[priority])}>{PRIORITY_LABEL[priority]}</span>
);

export const RoleBadge = ({ role }: { role: UserRole }) => (
  <span className={cn(badgeBase, ROLE_STYLE[role])}>{ROLE_LABEL[role]}</span>
);

export const OverdueBadge = () => (
  <span className={cn(badgeBase, 'border-rose-500/40 bg-rose-500/15 text-rose-300')}>
    <AlertTriangle className="h-3 w-3" /> Muddati o‘tgan
  </span>
);

export const Avatar = ({ name, className }: { name?: string | null; className?: string }) => (
  <span
    className={cn(
      'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-[11px] font-bold text-white',
      className,
    )}
  >
    {initials(name)}
  </span>
);

// ---------------- Feedback ----------------

export const Spinner = ({ className }: { className?: string }) => (
  <Loader2 className={cn('h-6 w-6 animate-spin text-blue-400', className)} />
);

export const PageLoader = () => (
  <div className="flex min-h-[240px] items-center justify-center">
    <Spinner />
  </div>
);

export function EmptyState({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-12 text-center">
      <Inbox className="h-10 w-10 text-slate-600" />
      <p className="text-sm font-semibold text-slate-200">{title}</p>
      {description && <p className="max-w-sm text-xs text-slate-500">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/5 px-4 py-8 text-center">
      <AlertTriangle className="h-8 w-8 text-rose-400" />
      <p className="text-sm text-rose-200">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Qayta urinish
        </Button>
      )}
    </div>
  );
}

export function Alert({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-200">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

// ---------------- Modal ----------------

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'md' | 'lg' | 'xl';
}

const MODAL_SIZE = { md: 'sm:max-w-lg', lg: 'sm:max-w-2xl', xl: 'sm:max-w-4xl' };

export function Modal({ open, onClose, title, children, footer, size = 'md' }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div
        className={cn(
          'relative flex max-h-[92vh] w-full flex-col rounded-t-2xl border border-slate-800 bg-[#0d1424] shadow-2xl sm:rounded-2xl',
          MODAL_SIZE[size],
        )}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 px-4 py-3.5 sm:px-6">
          <h2 className="truncate text-base font-bold text-white">{title}</h2>
          <IconButton label="Yopish" onClick={onClose}>
            <X className="h-4 w-4" />
          </IconButton>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">{children}</div>
        {footer && (
          <div className="flex flex-col-reverse gap-2 border-t border-slate-800 px-4 py-3.5 sm:flex-row sm:justify-end sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

interface ConfirmProps {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmText?: string;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({ open, title, message, confirmText = 'Tasdiqlash', loading, onConfirm, onClose }: ConfirmProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Bekor qilish
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={loading}>
            {confirmText}
          </Button>
        </>
      }
    >
      <p className="text-sm text-slate-300">{message}</p>
    </Modal>
  );
}

// ---------------- Pagination ----------------

interface PaginationProps {
  page: number;
  pages: number;
  total: number;
  limit: number;
  onPage: (page: number) => void;
  onLimit?: (limit: number) => void;
}

export function Pagination({ page, pages, total, limit, onPage, onLimit }: PaginationProps) {
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-800 px-4 py-3 text-xs text-slate-400 sm:flex-row">
      <span>
        {from}–{to} / jami <b className="text-slate-200">{total}</b>
      </span>
      <div className="flex items-center gap-2">
        {onLimit && (
          <Select
            size="sm"
            aria-label="Sahifadagi yozuvlar soni"
            className="w-[84px]"
            value={String(limit)}
            onChange={(v) => onLimit(Number(v))}
            options={[10, 20, 50].map((n) => ({ value: String(n), label: `${n} ta` }))}
          />
        )}
        <IconButton label="Oldingi sahifa" disabled={page <= 1} onClick={() => onPage(page - 1)} className="border border-slate-700">
          <ChevronLeft className="h-4 w-4" />
        </IconButton>
        <span className="min-w-[56px] text-center font-semibold text-slate-200">
          {page} / {pages}
        </span>
        <IconButton label="Keyingi sahifa" disabled={page >= pages} onClick={() => onPage(page + 1)} className="border border-slate-700">
          <ChevronRight className="h-4 w-4" />
        </IconButton>
      </div>
    </div>
  );
}

// ---------------- Layout helpers ----------------

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-400">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
