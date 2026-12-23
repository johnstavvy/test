import { Link } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import type { Bill, Expense, Income } from '../db'
import { listExpenses, totalsByCategory, totalsByMonth, totalsByPerson } from '../lib/expenses'
import { listBills, totalMonthlyBills } from '../lib/bills'
import { listIncomes, totalMonthlyIncome } from '../lib/income'
import { currentMonthKey } from '../lib/week'
import { useGrowIn } from '../lib/useGrowIn'
import { useCategoryBudgets } from '../lib/categoryBudgets'
import { budgetStatus, SpendingBar } from '../lib/spendingBar'
import { categoryColor } from '../lib/categoryColors'
import { usePeopleNames } from '../lib/people'
import { IconAlertTriangle, IconChart } from '../lib/icons'

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

function MonthlyBudget({ income, bills, spent }: { income: number; bills: number; spent: number }) {
  const { grown, settled } = useGrowIn(1250)

  if (income === 0 && bills === 0) {
    return (
      <Link
        to="/budget"
        className="flex items-center justify-between rounded-3xl border border-dashed border-slate-300 bg-white px-4 py-3 text-sm text-slate-500 shadow-sm transition-transform duration-150 active:scale-[0.98] dark:border-[#3a3e45] dark:bg-[#212327] dark:text-slate-400"
      >
        <span>Add bills and income to compare spending against your budget</span>
        <span className="ml-3 shrink-0 text-accent-text">Set up →</span>
      </Link>
    )
  }

  const discretionary = income - bills
  const { over, nearingLimit, remaining } = budgetStatus(spent, discretionary)
  const pct = discretionary > 0 ? spent / discretionary : spent > 0 ? 1 : 0

  return (
    <section className="rounded-3xl border border-slate-200 bg-white px-4 py-4 shadow-sm dark:border-[#31343a] dark:bg-[#212327]">
      <div className="mb-1 flex items-baseline justify-between text-sm">
        <span className="font-medium text-slate-700 dark:text-slate-300">
          Spent <span className="tabular-nums">{currency.format(spent)}</span> of{' '}
          <span className="tabular-nums">{currency.format(Math.max(discretionary, 0))}</span>
        </span>
        <span
          className={`tabular-nums font-semibold ${over ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}
        >
          {over ? '−' : ''}
          {currency.format(Math.abs(remaining))} {over ? 'over' : 'left'}
        </span>
      </div>
      <SpendingBar spent={spent} discretionary={discretionary} grown={grown} settled={settled} />
      {(over || nearingLimit) && (
        <p
          className={`mt-2 flex items-center gap-1.5 text-xs font-medium ${over ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'}`}
        >
          <IconAlertTriangle className="h-3.5 w-3.5 shrink-0" />
          {over
            ? "You've spent past this month's discretionary budget."
            : `You've used ${Math.round(pct * 100)}% of this month's discretionary budget.`}
        </p>
      )}
      <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
        This month's income ({currency.format(income)}) minus fixed bills ({currency.format(bills)}) leaves{' '}
        {currency.format(Math.max(discretionary, 0))} for spending.
      </p>
    </section>
  )
}

function monthLabel(key: string) {
  const [y, m] = key.split('-')
  return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  })
}

// Like BarList, but a row with a configured category budget (Settings → Category
// budgets) shows progress against its own cap instead of a bar scaled to the
// largest category — own denominator, own over/nearing color, like MonthlyBudget.
// The bar itself is the row's own background fill (not a separate track beneath
// the label), so amount and proportion read in one glance.
function CategoryBarList({ rows }: { rows: { label: string; total: number; cap?: number }[] }) {
  const max = Math.max(...rows.map((r) => r.total), 1)
  const { grown, settled } = useGrowIn(1250)
  const durationClass = settled ? 'duration-300' : 'duration-[1250ms] ease-out'

  return (
    <ul className="flex flex-col">
      {rows.map((r) => {
        const hasCap = r.cap !== undefined && r.cap > 0
        const pct = hasCap ? r.total / r.cap! : r.total / max
        const over = hasCap && r.total > r.cap!
        const nearing = hasCap && !over && pct >= 0.85
        const widthPct = grown ? Math.min(Math.max(pct * 100, r.total > 0 ? 3 : 0), 100) : 0
        // A configured cap being over/near it is a warning state that should read as
        // such regardless of category — otherwise, color the bar by category (matching
        // the same dots used on the Expenses list) so composition is scannable at a glance.
        const category = categoryColor(r.label)
        const fillClass = over
          ? 'bg-rose-500/15 dark:bg-rose-500/25'
          : nearing
            ? 'bg-amber-500/15 dark:bg-amber-500/25'
            : category.fill
        const edgeClass = over ? 'border-rose-500/40 dark:border-rose-400/60' : nearing ? 'border-amber-500/40 dark:border-amber-400/60' : category.edge

        return (
          <li key={r.label} className="relative overflow-hidden border-b border-slate-100 dark:border-[#1e2027]">
            <div
              aria-hidden
              className={`absolute inset-y-0 left-0 border-r ${fillClass} ${edgeClass} transition-all ${durationClass}`}
              style={{ width: `${widthPct}%` }}
            />
            <div className="relative flex items-baseline justify-between gap-3 px-1 py-2.5 text-sm">
              <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${category.dot}`} />
                {r.label}
              </span>
              <span
                className={`tabular-nums shrink-0 ${over ? 'font-semibold text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`}
              >
                {hasCap ? `${currency.format(r.total)} of ${currency.format(r.cap!)}` : currency.format(r.total)}
              </span>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

function BarList({ rows }: { rows: { label: string; total: number }[] }) {
  const max = Math.max(...rows.map((r) => r.total), 1)
  const { grown, settled } = useGrowIn(1250)
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="mb-1 flex items-baseline justify-between text-sm">
            <span className="font-medium text-slate-700 dark:text-slate-300">{r.label}</span>
            <span className="tabular-nums text-slate-500 dark:text-slate-400">{currency.format(r.total)}</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#2b2e33]">
            <div
              className={`h-full rounded-full bg-accent transition-all ${settled ? 'duration-300' : 'duration-[1250ms] ease-out'}`}
              style={{ width: `${grown ? Math.max((r.total / max) * 100, 4) : 0}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

export default function Summary() {
  const [expenses, setExpenses] = useState<Expense[] | null>(null)
  const [bills, setBills] = useState<Bill[] | null>(null)
  const [incomes, setIncomes] = useState<Income[] | null>(null)
  const { budgets } = useCategoryBudgets()
  const { names } = usePeopleNames()

  useEffect(() => {
    listExpenses().then(setExpenses)
    listBills().then(setBills)
    listIncomes().then(setIncomes)
  }, [])

  const monthSpent = useMemo(() => {
    const monthKey = currentMonthKey()
    return (expenses ?? []).filter((e) => e.date.startsWith(monthKey)).reduce((sum, e) => sum + e.total, 0)
  }, [expenses])

  const monthlyIncomeTotal = totalMonthlyIncome(incomes ?? [])
  const monthlyBillsTotal = totalMonthlyBills(bills ?? [])

  if (expenses === null) {
    return <p className="px-4 py-6 text-slate-500 dark:text-slate-400">Loading…</p>
  }

  if (expenses.length === 0) {
    return (
      <div className="flex flex-col gap-6 px-4 py-6">
        <MonthlyBudget income={monthlyIncomeTotal} bills={monthlyBillsTotal} spent={monthSpent} />
        <div className="flex flex-col items-center gap-3 py-10 text-center text-slate-500 dark:text-slate-400">
          <IconChart className="h-10 w-10 text-slate-300 dark:text-slate-600" />
          <p>Add a few expenses to see totals here.</p>
        </div>
      </div>
    )
  }

  const monthKey = currentMonthKey()
  const thisMonthExpenses = expenses.filter((e) => e.date.startsWith(monthKey))
  const byCategory = totalsByCategory(thisMonthExpenses).map((c) => ({
    label: c.category,
    total: c.total,
    cap: budgets[c.category],
  }))
  const byMonth = totalsByMonth(expenses)
    .slice(0, 6)
    .map((m) => ({ label: monthLabel(m.month), total: m.total }))
  const byPerson = totalsByPerson(thisMonthExpenses, names)

  return (
    <div className="flex flex-col gap-6 px-4 py-6">
      <MonthlyBudget income={monthlyIncomeTotal} bills={monthlyBillsTotal} spent={monthSpent} />

      <div className="flex flex-col gap-8 lg:flex-row lg:gap-6">
        <section className="lg:flex-1">
          <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400 dark:text-slate-500">
            By Category · This Month
          </h2>
          {byCategory.length > 0 ? (
            <CategoryBarList rows={byCategory} />
          ) : (
            <p className="text-sm text-slate-400 dark:text-slate-500">No expenses logged this month yet.</p>
          )}
        </section>

        <section className="lg:flex-1">
          <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400 dark:text-slate-500">
            By Person · This Month
          </h2>
          <BarList rows={byPerson} />
        </section>

        <section className="lg:flex-1">
          <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400 dark:text-slate-500">
            By Month
          </h2>
          <BarList rows={byMonth} />
        </section>
      </div>
    </div>
  )
}
