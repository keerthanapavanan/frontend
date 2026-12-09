// The app has no login yet, so the note author comes from here. Set VITE_USER_NAME and
// VITE_USER_DESIGNATION in .env to change it. Replace with the signed-in user once auth exists.
export const CURRENT_USER = {
  name: import.meta.env.VITE_USER_NAME || 'Anitha Nair',
  designation: import.meta.env.VITE_USER_DESIGNATION || 'Print Section Assistant',
};
