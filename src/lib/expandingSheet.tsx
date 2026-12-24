import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { IconClose } from './icons'

const DURATION = 420
// A back-out curve (overshoots slightly past 1 before settling) reads as a
// spring, unlike a pure ease-out — the previous grow-from-button animation
// used a decelerate-only curve here, which is part of why it felt flat/
// mechanical rather than lively.
const EASING = 'cubic-bezier(0.34, 1.4, 0.64, 1)'

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function flipTransform(panel: HTMLDivElement, originRect: DOMRect) {
  const finalRect = panel.getBoundingClientRect()
  const scaleX = originRect.width / finalRect.width
  const scaleY = originRect.height / finalRect.height
  const dx = originRect.left + originRect.width / 2 - (finalRect.left + finalRect.width / 2)
  const dy = originRect.top + originRect.height / 2 - (finalRect.top + finalRect.height / 2)
  return `translate(${dx}px, ${dy}px) scale(${scaleX}, ${scaleY})`
}

// Renders `children` inside a rounded panel that visually grows out of
// `originRect` (a trigger button's getBoundingClientRect(), captured on
// click) and shrinks back into it on close — the Liquid Glass "sheet grows
// from the button that opened it" pattern.
//
// Only `transform` and `opacity` are ever animated, both compositor-only.
// The panel itself never gets a real backdrop-filter while growing/shrinking:
// Safari stops rendering backdrop-filter under a transformed ancestor (this
// codebase hit that bug once already — see the nav bar's dropped scroll-
// recede), so the "glass" look here comes from .chip/.chip-accent (tint +
// edge highlight + shadow, no blur) instead. The header's glass highlight is
// a gradient only for the same reason — no blur to fake over opaque content.
export function ExpandingSheet({
  open,
  originRect,
  onClose,
  title,
  children,
}: {
  open: boolean
  originRect: DOMRect | null
  onClose: () => void
  title: string
  children: ReactNode
}) {
  const [mounted, setMounted] = useState(false)
  const [visible, setVisible] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  // Mount immediately when opening; on close, animate first and unmount after DURATION.
  useEffect(() => {
    if (open) {
      setMounted(true)
      return
    }
    const panel = panelRef.current
    // Reduced motion: skip the grow/shrink transform entirely, just fade in place.
    if (panel && originRect && !prefersReducedMotion()) {
      panel.style.transition = `transform ${DURATION}ms ${EASING}`
      panel.style.transform = flipTransform(panel, originRect)
    }
    setVisible(false)
    const t = setTimeout(() => setMounted(false), prefersReducedMotion() ? 150 : DURATION)
    return () => clearTimeout(t)
  }, [open, originRect])

  // Once the panel is in the DOM at its resting position, snap it to look like the
  // origin rect (no transition), then animate it open on the next frame.
  useLayoutEffect(() => {
    const panel = panelRef.current
    if (!mounted || !open || !originRect || !panel) return

    if (prefersReducedMotion()) {
      setVisible(true)
      return
    }

    panel.style.transition = 'none'
    panel.style.transform = flipTransform(panel, originRect)
    panel.getBoundingClientRect() // flush the styles above before animating

    const raf = requestAnimationFrame(() => {
      panel.style.transition = `transform ${DURATION}ms ${EASING}`
      panel.style.transform = 'translate(0px, 0px) scale(1, 1)'
      setVisible(true)
    })
    return () => cancelAnimationFrame(raf)
  }, [mounted]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!mounted) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [mounted])

  if (!mounted || !originRect) return null

  return createPortal(
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label={title}>
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity duration-300 ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div
        ref={panelRef}
        style={{ willChange: 'transform' }}
        className="fixed inset-x-4 top-[calc(env(safe-area-inset-top)+4.5rem)] bottom-[calc(env(safe-area-inset-bottom)+6rem)] overflow-hidden rounded-3xl shadow-2xl shadow-slate-900/30 lg:inset-x-16 lg:top-16 lg:bottom-16"
      >
        {/* Echoes the accent-glass trigger button, then cross-fades to the
            sheet's own chrome — same duration/no-delay pairing as before so
            the two always sum to full opacity with no gap. */}
        <div className={`chip-accent-opaque absolute inset-0 transition-opacity duration-150 ${visible ? 'opacity-0' : 'opacity-100'}`} />
        <div className={`chip-opaque absolute inset-0 transition-opacity duration-150 ${visible ? 'opacity-100' : 'opacity-0'}`} />
        {/* Content: clipped to the card shape, fades in last / out first so it
            isn't being repainted while most of the transform is happening. */}
        <div
          className={`relative flex h-full flex-col overflow-hidden rounded-3xl transition-opacity duration-150 ${
            visible ? 'opacity-100 delay-150' : 'opacity-0'
          }`}
        >
          <div className="flex shrink-0 items-center justify-between border-b border-[color:var(--glass-edge)] px-4 py-3">
            <h2 className="font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
            <button
              onClick={onClose}
              aria-label="Close"
              className="chip glass-interactive glass-circle flex h-11 w-11 items-center justify-center text-slate-500 dark:text-slate-300"
            >
              <IconClose className="h-4 w-4" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
