#!/usr/bin/env sh
# Downloads the models used by Face Login into public/models:
#   face-api (descriptor): tiny_face_detector, face_landmark_68, face_recognition
#   MediaPipe Face Landmarker (blink liveness): face_landmarker.task + its wasm runtime (from node_modules)
set -e
cd "$(dirname "$0")/.."
mkdir -p public/models/mediapipe/wasm
for f in tiny_face_detector_model face_landmark_68_model face_recognition_model; do
  for ext in .bin -weights_manifest.json; do
    curl -fsSL -o "public/models/$f$ext" "https://raw.githubusercontent.com/vladmandic/face-api/master/model/$f$ext"
  done
done
curl -fsSL -o public/models/mediapipe/face_landmarker.task \
  https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task
cp node_modules/@mediapipe/tasks-vision/wasm/* public/models/mediapipe/wasm/
echo "Models saved to public/models"
