import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { db, type Category, type Expense } from '../db'
import { deleteExpense, updateExpense } from '../lib/expenses'
import { guessCategory } from '../lib/categorize'
import { addCustomRule } from '../lib/customCategories'
import { useCategories } from '../lib/userCategories'
import { usePeopleNames } from '../lib/people'
import { SegmentedControl } from '../lib/SegmentedControl'
import { useToast } from '../lib/toast'
import { addToTrash, removeFromTrash } from '../lib/trash'

export default function ExpenseDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [expense, setExpense] = useState<Expense | null>(null)
  const [saving, setSaving] = useState(false)
  const [rememberCategory, setRememberCategory] = useState(true)
  const { categories } = useCategories()
  const { names } = usePeopleNames()

  useEffect(() => {
    if (!id) return
    db.expenses.get(Number(id)).then((e) => setExpense(e ?? null))
  }, [id])

  if (!expense) {
    return <p className="px-4 py-6 text-slate-500 dark:text-slate-400">Loading…</p>
  }

  function set<K extends keyof Expense>(key: K, value: Expense[K]) {
    setExpense((prev) => (prev ? { ...prev, [key]: value } : prev))
  }

  // Only offer to teach a rule when the current category diverges from what the
  // scanner would guess for this merchant — i.e. exactly when a correction is
  // happening, so the prompt doesn't nag when the category was already right.
  const showTeachRule = expense.merchant.trim() !== '' && expense.category !== guessCategory(expense.merchant)

  async function handleSave() {
    if (!expense) return
    // Blur before navigating away so iOS Safari doesn't stay zoomed on the
    // now-unmounted input.
    ;(document.activeElement as HTMLElement | null)?.blur()
    setSaving(true)
    await updateExpense(expense.id, {
      merchant: expense.merchant,
      date: expense.date,
      total: expense.total,
      category: expense.category,
      person: expense.person,
    })
    if (showTeachRule && rememberCategory) addCustomRule(expense.merchant, expense.category)
    navigate('/expenses')
    toast.show({ message: `Saved "${expense.merchant}"` })
  }

  async function handleDelete() {
    if (!expense) return
    const toDelete = expense
    await deleteExpense(toDelete.id)
    const trashId = await addToTrash('expense', toDelete)
    navigate('/')
    toast.show({
      message: `Deleted "${toDelete.merchant}"`,
      actionLabel: 'Undo',
      onAction: async () => {
        await db.expenses.put(toDelete)
        await removeFromTrash(trashId)
      },
    })
  }

  return (
    <div className="flex flex-col gap-4 px-4 py-6 lg:mx-auto lg:max-w-xl">
      <h1 className="hidden text-[17px] font-semibold text-slate-900 dark:text-slate-100 lg:block">Edit expense</h1>

      {expense.imageDataUrl && (
        <img
          src={expense.imageDataUrl}
          alt="Receipt"
          className="max-h-56 w-full rounded-3xl object-contain shadow"
        />
      )}

      <label className="flex flex-col gap-1 text-sm font-medium text-slate-600 dark:text-slate-300">
        Merchant
        <input
          value={expense.merchant}
          onChange={(e) => set('merchant', e.target.value)}
          className="rounded-full border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 transition-shadow focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 dark:border-[#3a3e45] dark:bg-[#212327] dark:text-slate-100"
        />
      </label>

      <div className="flex gap-3">
        <label className="flex flex-1 flex-col gap-1 text-sm font-medium text-slate-600 dark:text-slate-300">
          Date
          <input
            type="date"
            value={expense.date}
            onChange={(e) => set('date', e.target.value)}
            className="rounded-full border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 transition-shadow focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 dark:border-[#3a3e45] dark:bg-[#212327] dark:text-slate-100"
          />
        </label>
        <label className="flex flex-1 flex-col gap-1 text-sm font-medium text-slate-600 dark:text-slate-300">
          Total ($)
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            value={Number.isNaN(expense.total) ? '' : expense.total}
            onChange={(e) => set('total', e.target.value === '' ? NaN : parseFloat(e.target.value))}
            onBlur={() => Number.isNaN(expense.total) && set('total', 0)}
            className="rounded-full border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 transition-shadow focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 dark:border-[#3a3e45] dark:bg-[#212327] dark:text-slate-100"
          />
        </label>
      </div>

      <label className="flex flex-col gap-1 text-sm font-medium text-slate-600 dark:text-slate-300">
        Category
        <select
          value={expense.category}
          onChange={(e) => set('category', e.target.value as Category)}
          className="rounded-full border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 transition-shadow focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30 dark:border-[#3a3e45] dark:bg-[#212327] dark:text-slate-100"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-slate-600 dark:text-slate-300">
        Who paid
        <SegmentedControl
          value={expense.person === 2 ? 2 : 1}
          onChange={(p) => set('person', p)}
          options={[
            { value: 1, label: names[0] },
            { value: 2, label: names[1] },
          ]}
        />
      </label>

      {showTeachRule && (
        <label className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={rememberCategory}
            onChange={(e) => setRememberCategory(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
          />
          <span>
            Remember "{expense.merchant.trim()}" as <span className="font-medium">{expense.category}</span> for next
            time
          </span>
        </label>
      )}

      {expense.rawText && (
        <details className="text-sm text-slate-500 dark:text-slate-400">
          <summary className="cursor-pointer font-medium">Raw scanned text</summary>
          <pre className="mt-2 whitespace-pre-wrap rounded-3xl bg-slate-50 p-3 text-xs dark:bg-[#212327]">{expense.rawText}</pre>
        </details>
      )}

      <div className="mt-2 flex gap-3">
        <button
          onClick={handleDelete}
          className="flex-1 rounded-full border border-rose-300 px-4 py-3.5 font-medium text-rose-600 transition-transform duration-150 active:scale-[0.97] active:bg-rose-50 dark:border-rose-800 dark:text-rose-400 dark:active:bg-rose-950"
        >
          Delete
        </button>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex-1 rounded-full bg-accent px-4 py-3.5 font-semibold text-white shadow-sm transition-transform duration-150 active:scale-[0.97] active:opacity-90 disabled:opacity-60 disabled:active:scale-100"
        >
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </div>
    </div>
  )
}
