/**
 * Persistent sound settings — stored in localStorage.
 */
const KEY = "melius_sound_enabled";

export const SoundSettings = {
  isEnabled() {
    const v = localStorage.getItem(KEY);
    return v === null ? true : v === "true";
  },
  setEnabled(val) {
    localStorage.setItem(KEY, String(val));
  },
};