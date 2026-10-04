import { Link } from 'react-router-dom'
import { Eye, Smartphone, Gauge, ShieldAlert } from 'lucide-react'

const features = [
  { icon: Eye, title: 'Fatigue & attention', text: 'Eye closure, yawning and head direction using MediaPipe.' },
  { icon: Smartphone, title: 'Phone detection', text: 'Pretrained YOLO spots a phone while you look away.' },
  { icon: Gauge, title: 'Speed monitoring', text: 'GPS speed compared with your speed limit.' },
  { icon: ShieldAlert, title: 'Risk & warnings', text: 'One combined risk level with voice warnings.' },
]

function Home() {
  return (
    <section className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-100">DriveSafe AI</h1>
        <p className="mt-2 text-slate-400">Multimodal driver safety monitoring that runs on your phone or laptop.</p>
      </div>

      <Link
        to="/live"
        className="self-start rounded-xl bg-emerald-500 px-6 py-3 font-semibold text-slate-950 hover:bg-emerald-400"
      >
        Start Monitoring
      </Link>

      <div className="grid gap-4 sm:grid-cols-2">
        {features.map(({ icon: Icon, title, text }) => (
          <div key={title} className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <Icon className="text-emerald-400" size={24} />
            <h2 className="mt-2 font-semibold text-slate-100">{title}</h2>
            <p className="text-sm text-slate-400">{text}</p>
          </div>
        ))}
      </div>
    </section>
  )
}

export default Home
