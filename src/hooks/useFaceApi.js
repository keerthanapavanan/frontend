import { useEffect, useState } from 'react';

// Loads the two face libraries once per page, only when a face screen opens:
//   MediaPipe Face Landmarker: face count, face size and blink score (liveness)
//   @vladmandic/face-api: the 128-number descriptor sent to the server (matches the stored templates)
const BASE = `${import.meta.env.BASE_URL}models`;
let loading = null;

async function loadLandmarker() {
  const { FaceLandmarker, FilesetResolver } = await import('@mediapipe/tasks-vision');
  const fileset = await FilesetResolver.forVisionTasks(`${BASE}/mediapipe/wasm`);
  const options = delegate => ({
    baseOptions: { modelAssetPath: `${BASE}/mediapipe/face_landmarker.task`, delegate },
    runningMode: 'VIDEO',
    numFaces: 2,                    // 2 so that "more than one face" can be detected
    outputFaceBlendshapes: true,
  });
  try {
    return await FaceLandmarker.createFromOptions(fileset, options('GPU'));
  } catch {
    return FaceLandmarker.createFromOptions(fileset, options('CPU'));
  }
}

async function loadFaceApi() {
  const faceapi = await import('@vladmandic/face-api');
  await faceapi.tf?.ready?.();
  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri(BASE),
    faceapi.nets.faceLandmark68Net.loadFromUri(BASE),
    faceapi.nets.faceRecognitionNet.loadFromUri(BASE),
  ]);
  return faceapi;
}

function loadAll() {
  if (!loading) {
    loading = Promise.all([loadFaceApi(), loadLandmarker()])
      .then(([faceapi, landmarker]) => ({ faceapi, landmarker }))
      .catch(e => { loading = null; throw e; }); // allow a retry after a network error
  }
  return loading;
}

// Returns { libs: { faceapi, landmarker } | null, error }.
export function useFaceApi() {
  const [state, setState] = useState({ libs: null, error: null });
  useEffect(() => {
    let live = true;
    loadAll().then(
      libs => live && setState({ libs, error: null }),
      error => live && setState({ libs: null, error }),
    );
    return () => { live = false; };
  }, []);
  return state;
}
