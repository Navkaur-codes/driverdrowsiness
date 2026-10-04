import { Routes, Route } from 'react-router-dom'
import NavBar from './components/NavBar'
import Home from './pages/Home'
import LiveMonitor from './pages/LiveMonitor'
import TripReport from './pages/TripReport'
import History from './pages/History'
import Settings from './pages/Settings'

function App() {
  return (
    <div className="flex min-h-full flex-col">
      <NavBar />

      {/* pb-20 leaves space for the bottom nav bar on phones */}
      <main className="mx-auto w-full max-w-6xl flex-1 p-4 pb-20 md:p-6">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/live" element={<LiveMonitor />} />
          <Route path="/report" element={<TripReport />} />
          <Route path="/history" element={<History />} />
          <Route path="/settings" element={<Settings />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
