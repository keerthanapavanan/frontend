import { request } from './client';

// Face login is shown only when this build flag is "true" (set VITE_FACE_LOGIN_ENABLED in .env).
export const FACE_LOGIN_ENABLED = import.meta.env.VITE_FACE_LOGIN_ENABLED === 'true';

// Only numeric descriptors (128 numbers per sample) are sent, never images.
export const faceStatus = () => request('/face/enroll');                       // { enrolled, samples }
export const enrollFace = descriptors => request('/face/enroll', { method: 'POST', body: { descriptors } });
export const removeFace = () => request('/face/enroll', { method: 'DELETE' });
export const identifyFace = descriptor => request('/face/identify', { method: 'POST', body: { descriptor } }); // { preAuthToken }
export const verifyFacePassphrase = (preAuthToken, passphrase) =>
  request('/face/verify-passphrase', { method: 'POST', body: { preAuthToken, passphrase } });  // same shape as /auth/login
