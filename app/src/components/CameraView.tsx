import { useEffect, useState, type RefObject } from 'react'
import { CameraOff, RefreshCw } from 'lucide-react'
import { startCamera, stopCamera, cameraErrorMessage } from '../core/camera'

type Props = {
  // The page owns the <video> element so the detection code (Task 1.7+) can read frames from it.
  videoRef: RefObject<HTMLVideoElement | null>
  // Optional transparent canvas on top of the video for drawing face points.
  overlayRef?: RefObject<HTMLCanvasElement | null>
}

// Shows the live camera feed, mirrored like a selfie (same as cv2.flip in the minor project).
function CameraView({ videoRef, overlayRef }: Props) {
  const [status, setStatus] = useState<'starting' | 'running' | 'error'>('starting')
  const [errorText, setErrorText] = useState('')
  const [attempt, setAttempt] = useState(0) // increase to retry

  useEffect(() => {
    let stream: MediaStream | null = null
    let cancelled = false
    const video = videoRef.current
    if (!video) return

    setStatus('starting')
    startCamera(video)
      .then((s) => {
        stream = s
        // The page may have been left while the camera was starting
        if (cancelled) stopCamera(s)
        else setStatus('running')
      })
      .catch((error) => {
        if (cancelled) return
        setErrorText(cameraErrorMessage(error))
        setStatus('error')
      })

    // Stop the camera when the page is left
    return () => {
      cancelled = true
      stopCamera(stream)
    }
  }, [videoRef, attempt])

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-800 bg-black">
      <video ref={videoRef} className="h-full w-full -scale-x-100 object-cover" playsInline muted />
      {/* Same size, fit and mirroring as the video, so the drawn points line up */}
      {overlayRef && (
        <canvas ref={overlayRef} className="absolute inset-0 h-full w-full -scale-x-100 object-cover" />
      )}

      {status === 'starting' && (
        <div className="absolute inset-0 flex items-center justify-center text-slate-400">Starting camera…</div>
      )}

      {status === 'error' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
          <CameraOff className="text-red-400" size={36} />
          <p className="text-sm text-slate-300">{errorText}</p>
          <button
            onClick={() => setAttempt((n) => n + 1)}
            className="flex items-center gap-2 rounded-lg bg-slate-800 px-4 py-2 text-sm text-slate-100 hover:bg-slate-700"
          >
            <RefreshCw size={16} /> Try again
          </button>
        </div>
      )}
    </div>
  )
}

export default CameraView
