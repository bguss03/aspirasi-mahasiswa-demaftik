import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Gabungkan class Tailwind; class yang belakangan menang bila bentrok. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/* Tombol mekanis neo-brutalism (target sentuh >= 44px) */
const btnBase =
  'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 whitespace-nowrap rounded-control border-2 px-4 py-2 font-sans text-sm leading-tight font-bold no-underline ' +
  'motion-safe:transition-[transform,box-shadow,background-color] motion-safe:duration-100 motion-safe:ease-out ' +
  'motion-safe:not-disabled:active:translate-x-0.5 motion-safe:not-disabled:active:translate-y-0.5 motion-safe:not-disabled:active:shadow-none'

const btnVariants = {
  default: 'border-ink bg-surface text-fg shadow-sm not-disabled:hover:bg-surface-hover',
  primary: 'border-ink bg-accent text-on-accent shadow-sm not-disabled:hover:bg-accent-hover',
  ink: 'border-ink bg-fg text-surface shadow-sm not-disabled:hover:opacity-92',
  navActive: 'border-ink bg-fg text-surface shadow-none not-disabled:hover:opacity-92',
  ghost:
    'border-transparent bg-transparent text-fg-secondary shadow-none not-disabled:hover:border-ink not-disabled:hover:bg-surface-muted not-disabled:hover:text-fg',
  upvoteActive:
    'border-accent-text bg-accent-subtle text-accent-text shadow-[2px_2px_0px_var(--color-accent-text)]',
} as const

export type BtnVariant = keyof typeof btnVariants

export function btn(variant: BtnVariant = 'default', ...extra: ClassValue[]) {
  return cn(btnBase, btnVariants[variant], ...extra)
}

/* Permukaan */
export const card = 'border-2 border-ink bg-surface p-5 shadow-md'
export const cardMuted = 'border-2 border-ink bg-surface-muted p-4'

/* Tipografi */
export const pageTitle = 'm-0 text-[clamp(1.5rem,3.2vw,2rem)] leading-[1.18] font-extrabold tracking-[-0.02em] text-fg'
export const sectionTitle = 'm-0 text-[clamp(1.125rem,2.2vw,1.375rem)] leading-tight font-extrabold text-fg'
export const cardTitle = 'm-0 text-[1.0625rem] leading-[1.35] font-extrabold text-fg'
export const bodyCopy = 'm-0 text-[0.9375rem] leading-[1.6] text-fg-secondary'
export const monoCode = 'font-mono text-xs font-bold tracking-[0.02em]'

/* Form */
export const fieldGroup = 'flex flex-col gap-1.5'
export const fieldLabel = 'text-sm font-bold text-fg'
export const fieldHint = 'm-0 text-[0.8125rem] text-fg-muted'
export const fieldError = 'm-0 flex items-center gap-1.5 text-[0.8125rem] font-bold text-rejected-text'

const controlBase =
  'w-full rounded-control border-2 border-ink bg-surface px-3 py-2.5 font-sans text-[0.9375rem] font-medium text-fg placeholder:text-fg-muted ' +
  'aria-invalid:border-rejected-border aria-invalid:bg-rejected-bg'
export const input = cn(controlBase, 'min-h-11')
export const select = cn(controlBase, 'min-h-11')
export const textarea = cn(controlBase, 'min-h-29 resize-y leading-normal')

/* Chip kode tiket */
export const ticketChip =
  'rounded-control border-2 border-ink bg-surface-muted px-2 py-0.75 font-mono text-xs font-bold text-fg'
