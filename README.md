# frontend
frontend

## Face Login (optional)

Face match nominates a user, then the account password (used as the passphrase) is still required.
Only 128-number face descriptors are sent to the server, never images.

Two libraries, both loaded only when a face window opens:
- **MediaPipe Face Landmarker** (`@mediapipe/tasks-vision`): face count, face size and the blink
  check (its `eyeBlinkLeft/Right` scores).
- **@vladmandic/face-api**: the 128-number descriptor that the server compares.

1. Download the models (not committed): `sh scripts/download-face-models.sh` (run after `npm install`).
2. Set `VITE_FACE_LOGIN_ENABLED=true` in `.env` and restart `npm run dev`.
   `VITE_FACE_DEBUG=true` shows the live blink score under the camera preview.
3. The camera needs HTTPS in production. `localhost` works for development.

Test it: sign in with a password, open the profile menu, choose **Face Login settings**, tick the
consent box and choose **Set up Face Login**. Blink once, then hold still while 5 samples are taken.
Sign out, click the small face icon on the login screen, blink, then enter the password.
