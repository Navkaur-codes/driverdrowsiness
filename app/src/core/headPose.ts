// Head pose: how much the driver's head is turned (yaw), nodded (pitch) and tilted (roll), in degrees.
// Main method: MediaPipe's 4x4 facial transformation matrix (rotation of the face in 3D).
// Fallback: a rough estimate from the nose position inside the face.
import type { NormalizedLandmark } from '@mediapipe/tasks-vision'

export type HeadPose = { yaw: number; pitch: number; roll: number }

const toDegrees = (radians: number) => (radians * 180) / Math.PI
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

// Read the 16 matrix numbers as a 3x3 rotation r[row][col].
// The array may be column-major or row-major. The translation (head position, a large number)
// sits in data[12..14] for column-major and in data[3], [7], [11] for row-major,
// so we check where it is instead of guessing.
function rotationFromMatrix(data: number[]): number[][] {
  const columnMajor = Math.abs(data[14]) >= Math.abs(data[11])
  const at = (row: number, col: number) => (columnMajor ? data[col * 4 + row] : data[row * 4 + col])
  return [
    [at(0, 0), at(0, 1), at(0, 2)],
    [at(1, 0), at(1, 1), at(1, 2)],
    [at(2, 0), at(2, 1), at(2, 2)],
  ]
}

// Main method: angles from the transformation matrix.
// Standard rotation-matrix-to-angles formulas (rotation order Z * Y * X):
//   pitch (around x) = atan2(r21, r22)
//   yaw   (around y) = asin(-r20)
//   roll  (around z) = atan2(r10, r00)
// MediaPipe's 3D space has y pointing UP and the face looking at the camera (+z). Looking down tips the
// face towards -y, which gives a POSITIVE atan2 angle, so the pitch sign is flipped: + pitch = looking up
// (the convention used by attention.ts and the landmark fallback below).
export function headPoseFromMatrix(data: number[]): HeadPose {
  const r = rotationFromMatrix(data)
  return {
    pitch: -toDegrees(Math.atan2(r[2][1], r[2][2])),
    yaw: toDegrees(Math.asin(clamp(-r[2][0], -1, 1))),
    roll: toDegrees(Math.atan2(r[1][0], r[0][0])),
  }
}

// Fallback: rough angles from where the nose tip sits inside the face.
// Nose in the middle = looking straight; nose near one side = head turned.
export function headPoseFromLandmarks(landmarks: NormalizedLandmark[]): HeadPose {
  const nose = landmarks[1]
  const leftEdge = landmarks[234] // face sides (cheeks)
  const rightEdge = landmarks[454]
  const top = landmarks[10] // forehead
  const bottom = landmarks[152] // chin
  const leftEye = landmarks[33] // outer eye corners, for roll
  const rightEye = landmarks[263]

  const midX = (leftEdge.x + rightEdge.x) / 2
  const halfWidth = Math.abs(rightEdge.x - leftEdge.x) / 2
  const midY = (top.y + bottom.y) / 2
  const halfHeight = Math.abs(bottom.y - top.y) / 2

  return {
    yaw: toDegrees(Math.asin(clamp((nose.x - midX) / halfWidth, -1, 1))),
    pitch: toDegrees(Math.asin(clamp((midY - nose.y) / halfHeight, -1, 1))),
    roll: toDegrees(Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x)),
  }
}

// Use the matrix when available, otherwise the fallback.
// Both methods measure yaw in the CAMERA image, which is not mirrored (only the screen is).
// The camera faces the driver, so the driver's right is the image's left -> flip the yaw sign
// so that + yaw = the DRIVER's right (the convention used by attention.ts).
export function getHeadPose(matrix: number[] | null, landmarks: NormalizedLandmark[]): HeadPose {
  const pose = matrix && matrix.length === 16 ? headPoseFromMatrix(matrix) : headPoseFromLandmarks(landmarks)
  return { ...pose, yaw: -pose.yaw }
}

// Angles relative to the driver's calibrated "looking at the road" position.
// Example: if the phone is mounted to the side, the driver's normal yaw may be 15 deg;
// after subtracting it, looking at the road reads as about 0.
export function relativePose(pose: HeadPose, neutral: HeadPose | null): HeadPose {
  if (!neutral) return pose
  return { yaw: pose.yaw - neutral.yaw, pitch: pose.pitch - neutral.pitch, roll: pose.roll - neutral.roll }
}
