// Single source of truth for per-category color, shared by every place that shows
// a category visually (Expenses' row dots, Summary's category bars, ...) so a
// category reads as the same color everywhere instead of drifting per-page.
// Tailwind's scanner needs full class names as literal source text, so these are
// written out per category rather than built from a color-name variable.
export const CATEGORY_COLOR: Record<
  string,
  { dot: string; fill: string; edge: string }
> = {
  Groceries: { dot: 'bg-emerald-500', fill: 'bg-emerald-500/15 dark:bg-emerald-500/25', edge: 'border-emerald-500/40 dark:border-emerald-400/60' },
  Dining: { dot: 'bg-orange-500', fill: 'bg-orange-500/15 dark:bg-orange-500/25', edge: 'border-orange-500/40 dark:border-orange-400/60' },
  Transport: { dot: 'bg-blue-500', fill: 'bg-blue-500/15 dark:bg-blue-500/25', edge: 'border-blue-500/40 dark:border-blue-400/60' },
  Shopping: { dot: 'bg-purple-500', fill: 'bg-purple-500/15 dark:bg-purple-500/25', edge: 'border-purple-500/40 dark:border-purple-400/60' },
  Utilities: { dot: 'bg-yellow-500', fill: 'bg-yellow-500/15 dark:bg-yellow-500/25', edge: 'border-yellow-500/40 dark:border-yellow-400/60' },
  Health: { dot: 'bg-rose-500', fill: 'bg-rose-500/15 dark:bg-rose-500/25', edge: 'border-rose-500/40 dark:border-rose-400/60' },
  Entertainment: { dot: 'bg-pink-500', fill: 'bg-pink-500/15 dark:bg-pink-500/25', edge: 'border-pink-500/40 dark:border-pink-400/60' },
  Travel: { dot: 'bg-cyan-500', fill: 'bg-cyan-500/15 dark:bg-cyan-500/25', edge: 'border-cyan-500/40 dark:border-cyan-400/60' },
  'Personal Care': { dot: 'bg-violet-500', fill: 'bg-violet-500/15 dark:bg-violet-500/25', edge: 'border-violet-500/40 dark:border-violet-400/60' },
  'Home & Garden': { dot: 'bg-teal-500', fill: 'bg-teal-500/15 dark:bg-teal-500/25', edge: 'border-teal-500/40 dark:border-teal-400/60' },
  Pets: { dot: 'bg-amber-500', fill: 'bg-amber-500/15 dark:bg-amber-500/25', edge: 'border-amber-500/40 dark:border-amber-400/60' },
  Education: { dot: 'bg-indigo-500', fill: 'bg-indigo-500/15 dark:bg-indigo-500/25', edge: 'border-indigo-500/40 dark:border-indigo-400/60' },
  'Gifts & Donations': { dot: 'bg-fuchsia-500', fill: 'bg-fuchsia-500/15 dark:bg-fuchsia-500/25', edge: 'border-fuchsia-500/40 dark:border-fuchsia-400/60' },
  'Fees & Charges': { dot: 'bg-stone-500', fill: 'bg-stone-500/15 dark:bg-stone-500/25', edge: 'border-stone-500/40 dark:border-stone-400/60' },
  Other: { dot: 'bg-slate-400', fill: 'bg-slate-400/15 dark:bg-slate-400/25', edge: 'border-slate-400/40 dark:border-slate-300/60' },
}

export function categoryColor(category: string) {
  return CATEGORY_COLOR[category] ?? CATEGORY_COLOR.Other
}
