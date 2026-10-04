// Phone detection with a PRETRAINED YOLO11n model (COCO dataset, no training), run in the browser
// with ONNX Runtime Web. YOLO only finds the phone OBJECT; phoneEvent.ts decides "possible phone use".
// 'onnxruntime-web/wasm' = the WebAssembly-only build (no WebGPU), which is all we need.
// (The default build expects extra WebGPU "jsep" runtime files.)
import * as ort from 'onnxruntime-web/wasm'
import { CONFIG } from './config'
import type { PhoneBox } from './signals'

// The runtime's .wasm file is served from our own app (public/models/ort) so it works offline.
// Only the .wasm path is given: its JavaScript loader is already bundled into 'onnxruntime-web/wasm'.
ort.env.wasm.wasmPaths = { wasm: '/models/ort/ort-wasm-simd-threaded.wasm' }
// Multi-threading needs special server headers; one thread is simpler and fast enough at 320 px.
ort.env.wasm.numThreads = 1

const MODEL_URL = '/models/yolo11n.onnx'
const INPUT_SIZE = 320 // the model was exported with imgsz=320
const PAD_COLOR = 'rgb(114, 114, 114)' // grey padding, same as Ultralytics letterbox

export async function loadPhoneDetector(): Promise<ort.InferenceSession> {
  return ort.InferenceSession.create(MODEL_URL, { executionProviders: ['wasm'] })
}

// Reused canvas for resizing frames (created once)
let canvas: HTMLCanvasElement | null = null

type Source = HTMLVideoElement | HTMLImageElement

function sourceSize(source: Source) {
  return source instanceof HTMLVideoElement
    ? { width: source.videoWidth, height: source.videoHeight }
    : { width: source.naturalWidth, height: source.naturalHeight }
}

// Step 1: "letterbox" the frame into a 320x320 square (keep aspect ratio, pad with grey),
// then convert pixels to a Float32 tensor [1, 3, 320, 320] with values 0–1 (RGB planes).
function preprocess(source: Source) {
  const { width, height } = sourceSize(source)
  const scale = Math.min(INPUT_SIZE / width, INPUT_SIZE / height)
  const drawWidth = Math.round(width * scale)
  const drawHeight = Math.round(height * scale)
  const padX = (INPUT_SIZE - drawWidth) / 2
  const padY = (INPUT_SIZE - drawHeight) / 2

  canvas ??= document.createElement('canvas')
  canvas.width = INPUT_SIZE
  canvas.height = INPUT_SIZE
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = PAD_COLOR
  ctx.fillRect(0, 0, INPUT_SIZE, INPUT_SIZE)
  ctx.drawImage(source, padX, padY, drawWidth, drawHeight)

  const pixels = ctx.getImageData(0, 0, INPUT_SIZE, INPUT_SIZE).data // RGBA, RGBA, ...
  const area = INPUT_SIZE * INPUT_SIZE
  const input = new Float32Array(3 * area)
  for (let i = 0; i < area; i++) {
    input[i] = pixels[i * 4] / 255 // R plane
    input[area + i] = pixels[i * 4 + 1] / 255 // G plane
    input[2 * area + i] = pixels[i * 4 + 2] / 255 // B plane
  }

  return { tensor: new ort.Tensor('float32', input, [1, 3, INPUT_SIZE, INPUT_SIZE]), scale, padX, padY, width, height }
}

// Overlap between two boxes: intersection area / union area (0 = no overlap, 1 = identical)
function iou(a: PhoneBox, b: PhoneBox): number {
  const x1 = Math.max(a.x, b.x)
  const y1 = Math.max(a.y, b.y)
  const x2 = Math.min(a.x + a.width, b.x + b.width)
  const y2 = Math.min(a.y + a.height, b.y + b.height)
  const intersection = Math.max(0, x2 - x1) * Math.max(0, y2 - y1)
  const union = a.width * a.height + b.width * b.height - intersection
  return union > 0 ? intersection / union : 0
}

// Non-Maximum Suppression: keep the best box, drop others that overlap it too much (duplicates).
function nonMaxSuppression(boxes: PhoneBox[]): PhoneBox[] {
  const sorted = [...boxes].sort((a, b) => b.confidence - a.confidence)
  const kept: PhoneBox[] = []
  for (const box of sorted) {
    if (kept.every((k) => iou(k, box) < CONFIG.PHONE_NMS_IOU)) kept.push(box)
  }
  return kept
}

// Run YOLO on one frame and return the boxes of ONE class (default: cell phone),
// in normalised 0–1 coordinates of the original frame, best first.
export async function detectObjects(
  session: ort.InferenceSession,
  source: Source,
  classId = CONFIG.PHONE_CLASS_ID,
): Promise<PhoneBox[]> {
  const { tensor, scale, padX, padY, width, height } = preprocess(source)
  const results = await session.run({ [session.inputNames[0]]: tensor })
  const output = results[session.outputNames[0]]

  // Output shape [1, 84, 2100]: rows 0–3 = box (cx, cy, w, h), rows 4–83 = 80 class scores.
  const data = output.data as Float32Array
  const count = output.dims[2] // 2100 candidate boxes
  const value = (row: number, i: number) => data[row * count + i]

  const boxes: PhoneBox[] = []
  for (let i = 0; i < count; i++) {
    const confidence = value(4 + classId, i)
    if (confidence < CONFIG.PHONE_CONFIDENCE) continue

    // Undo the letterbox: 320x320 model space -> original frame pixels -> 0–1
    const cx = (value(0, i) - padX) / scale
    const cy = (value(1, i) - padY) / scale
    const w = value(2, i) / scale
    const h = value(3, i) / scale
    boxes.push({ x: (cx - w / 2) / width, y: (cy - h / 2) / height, width: w / width, height: h / height, confidence })
  }

  return nonMaxSuppression(boxes)
}
