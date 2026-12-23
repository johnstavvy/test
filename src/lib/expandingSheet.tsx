import { useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { IconClose } from './icons'

const DURATION = 300
// The real curve iOS uses to present a sheet — decelerates smoothly with no bounce,
// which reads as "settling into place" rather than a spring or a generic ease-out.
const EASING = 'cubic-bezier(0.32, 0.72, 0, 1)'

// A sheet that slides up from the bottom and fades its backdrop in — the standard,
// predictable pattern for "add/edit something" on mobile. Only `transform` (the
// panel) and `opacity` (the backdrop) ever animate, both compositor-only, so this
// never touches layout or repaints during the animation.
export function ExpandingSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}) {
  const [mounted, setMounted] = useState(false)
  const [visible, setVisible] = useState(false)

  // Mount immediately when opening (visible flips true next frame, below, so the
  // slide-in transition has a from-state to start at); on close, animate first
  // and unmount after DURATION.
  useEffect(() => {
    if (open) {
      setMounted(true)
      const raf = requestAnimationFrame(() => setVisible(true))
      return () => cancelAnimationFrame(raf)
    }
    setVisible(false)
    const t = setTimeout(() => setMounted(false), DURATION)
    return () => clearTimeout(t)
  }, [open])

  useEffect(() => {
    if (!mounted) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [mounted])

  if (!mounted) return null

  return createPortal(
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label={title}>
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-slate-900/40 transition-opacity ${visible ? 'opacity-100' : 'opacity-0'}`}
        style={{ transitionDuration: `${DURATION}ms`, transitionTimingFunction: EASING }}
      />
      <div
        className="fixed inset-x-4 top-[calc(env(safe-area-inset-top)+4.5rem)] bottom-[calc(env(safe-area-inset-bottom)+6rem)] flex flex-col overflow-hidden rounded-3xl bg-white shadow-2xl shadow-slate-900/30 transition-transform dark:bg-[#212327] lg:inset-x-16 lg:top-16 lg:bottom-16"
        style={{
          transform: visible ? 'translateY(0)' : 'translateY(100%)',
          transitionDuration: `${DURATION}ms`,
          transitionTimingFunction: EASING,
        }}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-[#31343a]">
          <h2 className="font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-transform duration-150 active:scale-90 dark:bg-[#2b2e33] dark:text-slate-300"
          >
            <IconClose className="h-4 w-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto bg-white dark:bg-[#212327]">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
