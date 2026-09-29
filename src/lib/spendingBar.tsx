// Shared by Home's HomeHero and Summary's MonthlyBudget — both show the same
// "spent vs. discretionary budget" meter, so the fill logic lives in one place
// rather than two copies that can drift out of sync.
export function budgetStatus(spent: number, discretionary: number) {
  // Bills alone can exceed income, making discretionary <= 0 — in that case any
  // spending at all is over budget, not just spending past a positive discretionary
  // figure (spent > discretionary was always false once discretionary went negative).
  const over = spent > Math.max(discretionary, 0)
  const nearingLimit = !over && discretionary > 0 && spent / discretionary >= 0.85
  const remaining = discretionary - spent
  return { over, nearingLimit, remaining }
}

export function SpendingBar({
  spent,
  discretionary,
  grown,
  settled,
  heightClass = 'h-2',
}: {
  spent: number
  discretionary: number
  grown: boolean
  settled: boolean
  heightClass?: string
}) {
  const { over, nearingLimit } = budgetStatus(spent, discretionary)
  const durationClass = settled ? 'duration-300' : 'duration-[1250ms] ease-out'
  const trackClass = `relative w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#2b2e33] ${heightClass}`

  if (!over) {
    const pct = discretionary > 0 ? spent / discretionary : spent > 0 ? 1 : 0
    const widthPct = grown ? Math.min(Math.max(pct * 100, spent > 0 ? 4 : 0), 100) : 0
    return (
      <div className={trackClass}>
        <div
          className={`h-full rounded-full transition-all ${durationClass} ${nearingLimit ? 'bg-amber-500' : 'bg-accent'}`}
          style={{ width: `${widthPct}%` }}
        />
      </div>
    )
  }

  // Over budget: scale the track to fit however far over spending has gone (at
  // least 1.5x the budget) instead of clamping at 100% width, so the color
  // change from accent to rose lands at the actual budget line and the rose
  // segment's own width still shows how far past it spending is — a flat solid-red
  // bar the instant you cross 100% can't distinguish "just over" from "way over".
  const ceiling = discretionary > 0 ? Math.max(discretionary * 1.5, spent) : Math.max(spent, 1)
  const budgetPct = discretionary > 0 ? Math.min((discretionary / ceiling) * 100, 100) : 0
  const spentPct = Math.min((spent / ceiling) * 100, 100)
  const withinBudgetPct = grown ? Math.min(budgetPct, spentPct) : 0
  const overBudgetPct = grown ? Math.max(spentPct - budgetPct, 0) : 0

  return (
    <div className={trackClass}>
      <div
        className={`absolute inset-y-0 left-0 rounded-l-full bg-accent/50 transition-all ${durationClass}`}
        style={{ width: `${withinBudgetPct}%` }}
      />
      <div
        className={`absolute inset-y-0 rounded-r-full bg-rose-500 transition-all ${durationClass}`}
        style={{ left: `${withinBudgetPct}%`, width: `${overBudgetPct}%` }}
      />
    </div>
  )
}
