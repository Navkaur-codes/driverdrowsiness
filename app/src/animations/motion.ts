// Small GSAP setup shared by all animations (Phase 6, visual polish only).
// Rules: animations never touch the detection loop or DriverSignals, and they only
// change CSS transform / opacity, which the browser can animate cheaply.
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'

// useGSAP = React hook that runs GSAP code and automatically undoes it when the component disappears.
gsap.registerPlugin(useGSAP)

// The device setting "reduce motion" (Windows: Animation effects off; Android: Remove animations; iOS: Reduce Motion).
export const MOTION_OK_QUERY = '(prefers-reduced-motion: no-preference)'

// Runs `animate` only when the user has NOT asked for reduced motion. Otherwise nothing runs
// and the page simply shows its final state. If the setting changes, GSAP undoes or re-runs it.
// Returns a cleanup function (useGSAP calls it automatically when used inside it).
export function whenMotionAllowed(animate: () => void): () => void {
  const mm = gsap.matchMedia()
  mm.add(MOTION_OK_QUERY, animate)
  return () => mm.revert()
}

// For one-off reactions (risk level changed, banner leaving): true = animate, false = jump to the end state.
export function motionAllowed(): boolean {
  return typeof window === 'undefined' || !window.matchMedia ? true : window.matchMedia(MOTION_OK_QUERY).matches
}

// Counts every number in an element's text up from 0, e.g. "2.20 km" or "2 min 30 s" (the units stay).
// The final text comes from the element's data-value attribute (not from the screen), so an interrupted
// animation can always put the correct value back. Only the existing text node is changed, so React
// still owns the element.
export function countUp(el: Element, duration = 0.9) {
  const finalText = el.getAttribute('data-value') ?? ''
  const textNode = el.firstChild
  if (!textNode || textNode.nodeType !== Node.TEXT_NODE) return
  const parts = finalText.split(/(\d+(?:\.\d+)?)/) // odd positions are the numbers
  if (parts.length < 2) return // no number in it (e.g. "Overspeed")

  const decimals = (n: string) => n.split('.')[1]?.length ?? 0
  const showFinal = () => (textNode.nodeValue = finalText)
  const progress = { p: 0 }
  const showProgress = () => {
    textNode.nodeValue = parts.map((part, i) => (i % 2 ? (Number(part) * progress.p).toFixed(decimals(part)) : part)).join('')
  }
  // Show the 0 state right away; otherwise the real value is visible until the first animation frame
  // (the page can be busy drawing charts), then drops to 0 = a flicker.
  showProgress()
  gsap.to(progress, {
    p: 1,
    duration,
    ease: 'power2.out',
    onUpdate: showProgress,
    onComplete: showFinal,
    onInterrupt: showFinal, // stopped early (page left, setting changed): show the real value
  })
}

export { gsap, useGSAP }
