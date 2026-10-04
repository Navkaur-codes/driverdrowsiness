// Draws the face landmarks on a <canvas> placed over the video.
// Drawing happens directly on the canvas every frame (not through React) to keep it fast.
import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import { LEFT_EYE, RIGHT_EYE } from './config'
import type { PhoneBox } from './signals'

const EYE_POINTS = [...LEFT_EYE, ...RIGHT_EYE]

export function drawFace(
  canvas: HTMLCanvasElement,
  video: HTMLVideoElement,
  landmarks: NormalizedLandmark[] | null,
  eyesClosed: boolean,
) {
  // Match the canvas to the camera resolution so the points line up with the video
  if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
  }

  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  if (!landmarks) return

  // All 478 points as small faint dots (x, y are 0–1, so multiply by the size)
  ctx.fillStyle = 'rgba(148, 163, 184, 0.5)'
  for (const p of landmarks) {
    ctx.fillRect(p.x * canvas.width - 1, p.y * canvas.height - 1, 2, 2)
  }

  // The 12 EAR eye points, bigger: green when open, red when closed
  ctx.fillStyle = eyesClosed ? '#f87171' : '#34d399'
  for (const i of EYE_POINTS) {
    const p = landmarks[i]
    ctx.beginPath()
    ctx.arc(p.x * canvas.width, p.y * canvas.height, 3, 0, Math.PI * 2)
    ctx.fill()
  }
}

// Draws YOLO phone boxes on top (call after drawFace, which clears the canvas).
export function drawPhoneBoxes(canvas: HTMLCanvasElement, boxes: PhoneBox[]) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  for (const box of boxes) {
    const x = box.x * canvas.width
    const y = box.y * canvas.height
    const w = box.width * canvas.width
    const h = box.height * canvas.height

    ctx.strokeStyle = '#f97316' // orange
    ctx.lineWidth = 3
    ctx.strokeRect(x, y, w, h)

    // The canvas is mirrored on screen (like the video), so flip the text back to make it readable.
    // In the mirrored view the box's right edge (x + w) appears on the left, so the label starts there.
    ctx.save()
    ctx.scale(-1, 1)
    ctx.font = 'bold 16px system-ui, sans-serif'
    ctx.fillStyle = '#f97316'
    ctx.fillText(`phone ${(box.confidence * 100).toFixed(0)}%`, -(x + w), Math.max(16, y - 6))
    ctx.restore()
  }
}
