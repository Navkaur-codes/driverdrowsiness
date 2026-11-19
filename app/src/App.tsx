import { lazy, Suspense, useRef } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import NavBar from './components/NavBar'
import Home from './pages/Home'
import LiveMonitor from './pages/LiveMonitor'
import Settings from './pages/Settings'
import { gsap, useGSAP, motionAllowed } from './animations/motion'

// Report and History are loaded only when they are opened (code splitting).
// The Report page uses the Recharts library, which is large, so the Home and Live pages load faster without it.
const TripReport = lazy(() => import('./pages/TripReport'))
const History = lazy(() => import('./pages/History'))
const TestResults = lazy(() => import('./pages/TestResults')) // Final plan Step 6 (also uses Recharts)

function App() {
  // Soft page change: every time the address changes, the page area fades in (opacity only).
  // Not on Live and Report: they should appear at once (user decision; they have their own animations).
  // Skipped with "reduce motion".
  const { pathname } = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      // Stop a fade that is still running from the previous page (e.g. a quick History → Report click)
      gsap.killTweensOf(mainRef.current)
      gsap.set(mainRef.current, { clearProps: 'opacity' })
      const noFade = pathname.startsWith('/live') || pathname.startsWith('/report')
      if (noFade || !motionAllowed()) return
      gsap.fromTo(mainRef.current, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power1.out', clearProps: 'opacity' })
    },
    { dependencies: [pathname] },
  )

  return (
    <div className="flex min-h-full flex-col">
      <NavBar />

      {/* pb-20 leaves space for the bottom nav bar on phones */}
      <main ref={mainRef} className="mx-auto w-full max-w-6xl flex-1 p-4 pb-20 md:p-6">
        {/* Shown for a moment while a lazy page's file is downloaded */}
        <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/live" element={<LiveMonitor />} />
            <Route path="/report" element={<TripReport />} />
            <Route path="/report/:id" element={<TripReport />} />
            <Route path="/history" element={<History />} />
            <Route path="/results" element={<TestResults />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  )
}

export default App
