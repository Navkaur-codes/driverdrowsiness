import cv2
import mediapipe as mp
import numpy as np
import threading
import winsound

# =========================================
# MediaPipe Setup
# =========================================
mp_face_mesh = mp.solutions.face_mesh

face_mesh = mp_face_mesh.FaceMesh(
    refine_landmarks=True,
    max_num_faces=5
)

draw_utils = mp.solutions.drawing_utils
specs = mp.solutions.drawing_styles.get_default_face_mesh_tesselation_style()

# =========================================
# Eye Landmark Indices
# =========================================
LEFT_EYE = [362, 385, 387, 263, 373, 380]
RIGHT_EYE = [33, 160, 158, 133, 153, 144]

# =========================================
# Drowsiness Parameters
# =========================================
EAR_THRESHOLD = 0.3
FRAME_LIMIT = 15

# =========================================
# Alarm Variables
# =========================================
alarm_on = False
frame_counter = 0

# =========================================
# Alarm Function
# =========================================
def play_alarm():
    global alarm_on

    while alarm_on:
        winsound.Beep(1000, 500)

# =========================================
# User Selection
# =========================================
SIDE_MODE = input(
    "Track which side person? (LEFT/RIGHT): "
).strip().upper()

# =========================================
# EAR Calculation
# =========================================
def aspect_ratio(landmarks, eye_indices):

    points = [landmarks[i] for i in eye_indices]

    # Horizontal distance
    hor = np.linalg.norm(
        np.array([points[0].x, points[0].y]) -
        np.array([points[3].x, points[3].y])
    )

    # Vertical distances
    ver1 = np.linalg.norm(
        np.array([points[1].x, points[1].y]) -
        np.array([points[5].x, points[5].y])
    )

    ver2 = np.linalg.norm(
        np.array([points[2].x, points[2].y]) -
        np.array([points[4].x, points[4].y])
    )

    return (ver1 + ver2) / (2.0 * hor)

# =========================================
# Webcam
# =========================================
cap = cv2.VideoCapture(0)

if not cap.isOpened():
    print("Error: Webcam not accessible.")
    exit()

# =========================================
# Main Loop
# =========================================
while True:

    ret, frame = cap.read()

    if not ret:
        break

    frame = cv2.flip(frame, 1)

    rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

    result = face_mesh.process(rgb)

    status = "ACTIVE"
    color = (0, 255, 0)

    ear_value = "--"
    detected_side = "NONE"

    selected_face = None

    # =========================================
    # Face Detection
    # =========================================
    if result.multi_face_landmarks:

        faces = []

        # -----------------------------------------
        # Store all faces with x-position
        # -----------------------------------------
        for face_landmarks in result.multi_face_landmarks:

            landmarks = face_landmarks.landmark

            # Nose position
            nose_x = landmarks[1].x

            faces.append((nose_x, face_landmarks))

        # -----------------------------------------
        # If only ONE face → detect directly
        # -----------------------------------------
        if len(faces) == 1:

            selected_face = faces[0][1]
            detected_side = "SINGLE"

        else:

            # -----------------------------------------
            # Multiple faces logic
            # -----------------------------------------

            # Sort faces based on horizontal position
            faces.sort(key=lambda x: x[0])

            if SIDE_MODE == "LEFT":

                # Leftmost face
                selected_face = faces[0][1]
                detected_side = "LEFT"

            elif SIDE_MODE == "RIGHT":

                # Rightmost face
                selected_face = faces[-1][1]
                detected_side = "RIGHT"

        # =========================================
        # Process Selected Face Only
        # =========================================
        if selected_face is not None:

            landmarks = selected_face.landmark

            # EAR Calculation
            left_ear = aspect_ratio(landmarks, LEFT_EYE)
            right_ear = aspect_ratio(landmarks, RIGHT_EYE)

            # Average EAR
            ear = (left_ear + right_ear) / 2.0

            ear_value = f"{ear:.2f}"

            # =========================================
            # Drowsiness Detection
            # =========================================
            if ear < EAR_THRESHOLD:

                frame_counter += 1

                if frame_counter >= FRAME_LIMIT:

                    status = "DROWSY!"
                    color = (0, 0, 255)

                    if not alarm_on:

                        alarm_on = True

                        threading.Thread(
                            target=play_alarm,
                            daemon=True
                        ).start()

                else:

                    status = "EYES CLOSED"
                    color = (0, 165, 255)

            else:

                frame_counter = 0
                alarm_on = False

            # =========================================
            # Draw ONLY Selected Face
            # =========================================
            draw_utils.draw_landmarks(
                image=frame,
                landmark_list=selected_face,
                connections=mp_face_mesh.FACEMESH_TESSELATION,
                landmark_drawing_spec=None,
                connection_drawing_spec=specs
            )

    else:

        frame_counter = 0
        alarm_on = False

        status = "NO FACE"
        color = (255, 255, 0)

    # =========================================
    # Display Text
    # =========================================
    cv2.putText(
        frame,
        f"EAR: {ear_value}",
        (30, 40),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.8,
        (255, 255, 0),
        2
    )

    cv2.putText(
        frame,
        f"Status: {status}",
        (30, 80),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.9,
        color,
        2
    )

    cv2.putText(
        frame,
        f"Tracking Side: {SIDE_MODE}",
        (30, 120),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.7,
        (200, 200, 200),
        2
    )

    cv2.putText(
        frame,
        f"Detected: {detected_side}",
        (30, 160),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.7,
        (255, 255, 255),
        2
    )

    # =========================================
    # Show Frame
    # =========================================
    cv2.imshow("Driver Drowsiness Detection", frame)

    # Quit with Q
    if cv2.waitKey(1) & 0xFF == ord('q'):
        break

# =========================================
# Cleanup
# =========================================
alarm_on = False

cap.release()
cv2.destroyAllWindows()