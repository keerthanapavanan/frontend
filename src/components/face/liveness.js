// Liveness and frame checks for Face Login. Pure functions, no browser APIs.
// Liveness is a single blink, read from MediaPipe's "eyeBlinkLeft/Right" blendshape scores (0 = open, 1 = closed).
// It only raises the bar against a photo held up to the camera; the server still requires the passphrase.

export const BLINK_CLOSED = 0.5;    // average blink score above this = eyes closed
export const BLINK_OPEN = 0.3;      // below this = eyes open
export const MIN_SCORE = 0.8;       // face-api detector confidence for the descriptor frame
export const MIN_FACE_WIDTH = 0.3;  // face width as a share of the frame width

// Average of the two eye blink scores from one face's blendshapes ({ categories: [{ categoryName, score }] }).
export function blinkScore(blendshapes) {
  const get = name => blendshapes?.categories?.find(c => c.categoryName === name)?.score ?? 0;
  return (get('eyeBlinkLeft') + get('eyeBlinkRight')) / 2;
}

// Open -> closed -> open. update(score) returns true once a full blink has been seen; stage() is 0, 1 or 2.
export function createBlinkDetector() {
  let stage = 0;
  return {
    stage: () => stage,
    update(score) {
      if (stage === 0 && score < BLINK_OPEN) stage = 1;          // eyes seen open first
      else if (stage === 1 && score > BLINK_CLOSED) stage = 2;   // closed
      else if (stage === 2 && score < BLINK_OPEN) stage = 3;     // open again
      return stage === 3;
    },
  };
}

// Why a MediaPipe result cannot be used, or null. `faces` is result.faceLandmarks (normalised 0..1 points).
export function landmarkProblem(faces) {
  if (!faces?.length) return 'Face the camera';
  if (faces.length > 1) return 'Only one person in view, please';
  const xs = faces[0].map(p => p.x);
  if (Math.max(...xs) - Math.min(...xs) < MIN_FACE_WIDTH) return 'Move a little closer';
  return null;
}

// Why a face-api detection list cannot be used for the descriptor, or null. `frameWidth` is in pixels.
export function frameProblem(dets, frameWidth) {
  if (dets.length === 0) return 'Face the camera';
  if (dets.length > 1) return 'Only one person in view, please';
  const { score, box } = dets[0].detection;
  if (score < MIN_SCORE) return 'Hold still and check the lighting';
  if (box.width / frameWidth < MIN_FACE_WIDTH) return 'Move a little closer';
  return null;
}
