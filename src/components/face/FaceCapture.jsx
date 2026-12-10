import { useEffect, useRef, useState } from 'react';
import { useFaceApi } from '../../hooks/useFaceApi';
import { blinkScore, createBlinkDetector, frameProblem, landmarkProblem, BLINK_OPEN } from './liveness';

const BLINK_MS = 8000;      // time limit for the blink, counted from the first usable face frame
const CAPTURE_MS = 10000;   // time limit to get each descriptor
const SAMPLE_GAP_MS = 800;  // pause between enrollment samples
const SAMPLES = { login: 1, enroll: 5 };
// Set VITE_FACE_DEBUG=true to show the live measurements under the preview.
const DEBUG = import.meta.env.VITE_FACE_DEBUG === 'true';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
const BLINK_HINTS = ['Look at the camera', 'Now blink', 'Now open your eyes'];

// Camera preview: one blink (liveness), then the descriptor(s).
//   mode "login":  onComplete([descriptor])
//   mode "enroll": onComplete([d1..d5]), taken a moment apart while the person moves their head a little
// onFail(reason): `reason` is for the enrollment screen; the login screen must show its generic message.
// The camera stops when this component unmounts.
export default function FaceCapture({ mode, onComplete, onFail }) {
  const { libs, error } = useFaceApi();
  const videoRef = useRef(null);
  const [prompt, setPrompt] = useState('Loading…');
  const [hint, setHint] = useState('');
  const [done, setDone] = useState(0);
  const [debug, setDebug] = useState('');
  const callbacks = useRef({});
  callbacks.current = { onComplete, onFail };
  const total = SAMPLES[mode];

  useEffect(() => { if (error) callbacks.current.onFail('The face models could not be loaded (check public/models).'); }, [error]);

  useEffect(() => {
    if (!libs) return undefined;
    const { faceapi, landmarker } = libs;
    let cancelled = false;
    let stream = null;
    const video = videoRef.current;
    const opts = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.5 });
    const stop = () => { stream?.getTracks().forEach(t => t.stop()); if (video) video.srcObject = null; };
    const say = (p, h = '') => { setPrompt(p); setHint(h); };

    // One MediaPipe frame -> { problem } or { blink }.
    let lastTs = 0;
    const look = () => {
      const ts = Math.max(performance.now(), lastTs + 1); // timestamps must increase
      lastTs = ts;
      const r = landmarker.detectForVideo(video, ts);
      const problem = landmarkProblem(r.faceLandmarks);
      return problem ? { problem } : { blink: blinkScore(r.faceBlendshapes?.[0]) };
    };

    const waitForBlink = async () => {
      const detector = createBlinkDetector();
      const cap = Date.now() + BLINK_MS * 2;
      let start = 0;
      while (!cancelled && Date.now() < cap && (!start || Date.now() - start < BLINK_MS)) {
        const f = look();
        if (f.problem) say('Blink once', f.problem);
        else {
          start ||= Date.now();
          if (detector.update(f.blink)) return true;
          say('Blink once', BLINK_HINTS[detector.stage()]);
          if (DEBUG) setDebug(`blink score ${f.blink.toFixed(2)} · stage ${detector.stage()}`);
        }
        await nextFrame();
      }
      return start ? 'The blink was not detected. Close your eyes fully for a moment, then open them.'
        : 'No clear face was found. Sit closer to the camera in good, even light.';
    };

    // A face-api descriptor from a frame with one large, clear face and open eyes.
    const captureOne = async () => {
      const until = Date.now() + CAPTURE_MS;
      while (!cancelled && Date.now() < until) {
        const f = look();
        if (!f.problem && f.blink < BLINK_OPEN) {
          const dets = await faceapi.detectAllFaces(video, opts).withFaceLandmarks().withFaceDescriptors();
          const problem = frameProblem(dets, video.videoWidth);
          if (DEBUG) setDebug(`faces ${dets.length}${dets[0] ? ` · score ${dets[0].detection.score.toFixed(2)}` : ''}`);
          if (!problem) return Array.from(dets[0].descriptor);
          setHint(problem);
        } else setHint(f.problem || 'Keep your eyes open');
        await nextFrame();
      }
      return null;
    };

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('The camera needs HTTPS or localhost.');
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false,
          });
        } catch {
          throw new Error('Camera access was blocked or no camera was found.');
        }
        if (cancelled) return stop();
        video.srcObject = stream;
        await video.play();

        const blinked = await waitForBlink();
        if (cancelled) return;
        if (blinked !== true) throw new Error(blinked);

        const descriptors = [];
        for (let i = 0; i < total && !cancelled; i += 1) {
          say(total > 1 ? `Hold still… (${i + 1} of ${total})` : 'Hold still…',
            total > 1 ? 'Between photos, move your head very slightly' : '');
          const d = await captureOne();
          if (cancelled) return;
          if (!d) throw new Error('Could not get a clear picture of your face. Check the lighting and try again.');
          descriptors.push(d);
          setDone(i + 1);
          if (i < total - 1) await sleep(SAMPLE_GAP_MS);
        }
        say('✓ Done');
        callbacks.current.onComplete(descriptors);
      } catch (e) {
        if (!cancelled) callbacks.current.onFail(e.message);
      } finally {
        stop();
      }
    })();

    return () => { cancelled = true; stop(); };
  }, [libs, total]);

  return (
    <div className="fc">
      <video ref={videoRef} muted playsInline aria-label="Camera preview" />
      {total > 1 && (
        <div className="fc-dots" aria-hidden="true">
          {Array.from({ length: total }, (_, i) => <i key={i} className={i < done ? 'on' : ''} />)}
        </div>
      )}
      <p className="fc-status" role="status" aria-live="polite"><b>{prompt}</b></p>
      <p className="fc-hint">{hint || '\u00a0'}</p>
      {DEBUG && <p className="fc-debug">{debug}</p>}
    </div>
  );
}
