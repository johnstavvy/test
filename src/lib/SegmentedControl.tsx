import type { ReactNode } from 'react'
import { useActivePill } from './useActivePill'

// Shared "liquid glass" segmented control — a fill glides to sit behind whichever
// option is selected, same glide mechanic as the bottom nav's active-tab highlight
// (see useActivePill). `tone="solid"` (opaque accent, white label) is for a
// top-level switch between two different sections (e.g. Budget's Bills/Income);
// `tone="tint"` (accent/15 fill, accent label) is for a switch scoped inside one
// screen (theme, frequency, person), matching the bottom nav's active-tab tint.
export function SegmentedControl<T extends string | number | boolean>({
  options,
  value,
  onChange,
  tone = 'tint',
  surface = 'glass',
}: {
  options: { value: T; label: ReactNode }[]
  value: T
  onChange: (value: T) => void
  tone?: 'solid' | 'tint'
  // 'plain' skips this control's own glass chrome — for the one place it's
  // nested inside another glass surface already (the mobile header's action
  // slot), where a second layer of blur/tint would stack glass on glass.
  // 'chip' uses the tint/edge/highlight but no live backdrop-filter — for
  // anywhere this can end up inside the Add Expense sheet (Capture's "Who
  // paid" toggle), whose panel keeps a `transform` even at rest; Safari stops
  // rendering backdrop-filter for any descendant under a transformed
  // ancestor, so real blur there would silently no-op on an actual iPhone.
  surface?: 'glass' | 'chip' | 'plain'
}) {
  const active = useActivePill(String(value), [options.length])
  const fillClass = tone === 'solid' ? 'bg-accent' : 'bg-accent/15'
  const activeTextClass = tone === 'solid' ? 'text-white' : 'text-accent'
  const surfaceClass = surface === 'glass' ? 'glass glass-pill' : surface === 'chip' ? 'chip glass-pill' : 'rounded-full'

  return (
    <div ref={active.containerRef} className={`relative flex gap-1 p-1 ${surfaceClass}`}>
      <div
        aria-hidden
        className={`segmented-control-indicator pointer-events-none absolute inset-y-1 z-0 rounded-full ${fillClass} ${
          active.rect ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          left: active.rect?.start,
          width: active.rect?.size,
          transition: active.rect
            ? 'left 280ms cubic-bezier(0.22, 1, 0.36, 1), width 320ms cubic-bezier(0.34, 1.56, 0.64, 1) 20ms, opacity 200ms'
            : 'opacity 0ms',
        }}
      />
      {options.map((option) => (
        <button
          key={String(option.value)}
          ref={active.registerRef(String(option.value))}
          onClick={() => onChange(option.value)}
          className={`press-feedback relative z-10 min-w-fit flex-1 truncate rounded-full px-3 py-2 text-sm font-semibold transition-colors ${
            value === option.value ? activeTextClass : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
