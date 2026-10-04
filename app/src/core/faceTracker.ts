// Face tracking with MediaPipe FaceLandmarker (web version of the Face Mesh used in the minor project).
// It finds 478 face points per face. We keep only the driver's face (the largest one).
import { FaceLandmarker, FilesetResolver, type NormalizedLandmark } from '@mediapipe/tasks-vision'
import { CONFIG } from './config'

// Model files are served from our own app (public/models) so it works offline.
const LOCAL_WASM = '/models/wasm'
const LOCAL_MODEL = '/models/face_landmarker.task'
// Fallback: the official online copies, used only if the local files fail to load.
const CDN_WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm'
const CDN_MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

export type DriverFace = {
  landmarks: NormalizedLandmark[] // 478 points, x/y between 0 and 1
  matrix: number[] | null // 4x4 head transformation matrix (used for head pose in Phase 2)
}

async function createLandmarker(wasmPath: string, modelPath: string, delegate: 'GPU' | 'CPU') {
  const fileset = await FilesetResolver.forVisionTasks(wasmPath)
  return FaceLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: modelPath, delegate },
    runningMode: 'VIDEO',
    numFaces: CONFIG.MAX_FACES,
    outputFacialTransformationMatrixes: true,
  })
}

// Load the face model. Tries: local files + GPU -> local files + CPU -> online files + CPU.
export async function loadFaceTracker(): Promise<FaceLandmarker> {
  const attempts: [string, string, 'GPU' | 'CPU'][] = [
    [LOCAL_WASM, LOCAL_MODEL, 'GPU'],
    [LOCAL_WASM, LOCAL_MODEL, 'CPU'],
    [CDN_WASM, CDN_MODEL, 'CPU'],
  ]

  let lastError: unknown
  for (const [wasm, model, delegate] of attempts) {
    try {
      return await createLandmarker(wasm, model, delegate)
    } catch (error) {
      lastError = error
      console.warn(`FaceLandmarker failed (${wasm}, ${delegate}), trying next option`, error)
    }
  }
  throw lastError
}

// Area of the box around a face (all values are normalised 0–1).
function faceArea(landmarks: NormalizedLandmark[]): number {
  const xs = landmarks.map((p) => p.x)
  const ys = landmarks.map((p) => p.y)
  return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys))
}

// Run detection on the current video frame and return only the driver's face (or null).
// The driver is the LARGEST face = closest to the camera.
// (The minor project instead asked the user for LEFT/RIGHT in the console.)
export function detectDriverFace(
  tracker: FaceLandmarker,
  video: HTMLVideoElement,
  timestampMs: number,
): DriverFace | null {
  const result = tracker.detectForVideo(video, timestampMs)
  const faces = result.faceLandmarks
  if (faces.length === 0) return null

  let driverIndex = 0
  for (let i = 1; i < faces.length; i++) {
    if (faceArea(faces[i]) > faceArea(faces[driverIndex])) driverIndex = i
  }

  return {
    landmarks: faces[driverIndex],
    matrix: result.facialTransformationMatrixes?.[driverIndex]?.data ?? null,
  }
}
