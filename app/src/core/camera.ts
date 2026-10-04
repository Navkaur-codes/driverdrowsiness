// Camera helpers: start and stop the front camera / webcam.
// Plain functions (no React) so the logic is easy to read and reuse.

// Start the camera and connect it to a <video> element.
// Tries the front camera at 640x480 first; if that fails, falls back to any camera.
export async function startCamera(video: HTMLVideoElement): Promise<MediaStream> {
  // mediaDevices only exists on secure pages (https or localhost)
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Camera not available. Open the app on https:// or http://localhost.')
  }

  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      audio: false,
    })
  } catch (error) {
    // Permission denied is final; for other errors try again with no constraints (fallback)
    if (error instanceof DOMException && error.name === 'NotAllowedError') throw error
    stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
  }

  video.srcObject = stream
  await video.play()
  return stream
}

// Stop all camera tracks (turns the camera light off).
export function stopCamera(stream: MediaStream | null) {
  stream?.getTracks().forEach((track) => track.stop())
}

// Turn a camera error into a simple message for the user.
export function cameraErrorMessage(error: unknown): string {
  if (error instanceof DOMException) {
    switch (error.name) {
      case 'NotAllowedError':
        return 'Camera permission was denied. Allow camera access in the browser (lock icon in the address bar) and try again.'
      case 'NotFoundError':
        return 'No camera was found on this device.'
      case 'NotReadableError':
        return 'The camera is being used by another app. Close it and try again.'
    }
  }
  return error instanceof Error ? error.message : 'Could not start the camera.'
}
